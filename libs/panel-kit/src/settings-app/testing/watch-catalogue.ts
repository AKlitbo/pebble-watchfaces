/**
 * Spec helper that reads a face's panel catalogue out of its C: each panel's id, the sizes it is drawn at, the
 * panel whose colours it borrows, and the panels it draws inside it in their own colours.
 *
 * The page and the watch each keep their own list of panels and both compile on their own, so the specs read the
 * C beside the page's list to catch the two drifting. Only specs import this, so it never reaches the watch.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { layoutModules } from '../../pkjs/testing/page-keys';
import type { PageModule } from '../../pkjs/testing/page-keys';
import { HEART_PANELS } from '../models/watch-panels';
import { serializeAppearance } from '../services/codec/look-codec';
import type { ColorMap } from '../models/panel.models';
import { parseModuleOrder } from '../../tools/vibrant/generate-vibrant';

/** panel-kit's own C, which every face's catalogue builds on. */
const LIB_C = path.resolve(import.meta.dirname, '..', '..', 'c');

/** One panel as the watch's C defines it. */
export interface WatchPanel {
  sizes: string[];
  /** The id of the panel whose colours it wears, its theme_alias, or 0 for its own. */
  alias: number;
  /** The ids it draws inside it in their own colours, sorted, from its grid_ctx_use_colors_of calls. */
  inner: number[];
  /** What it reads, as its FEATURE_ names, such as TIME and SYSTEM. */
  features: string[];
}

/** A face's C as the helpers read it. */
export interface WatchCatalogue {
  /** The ModuleType names in declared order, so a name's index is the id the page saves. */
  ids: string[];
  /** Which def each ModuleType resolves to in the face's catalogue table. */
  defs: Map<string, string>;
  /** Each def the face builds, by its name. */
  panels: Map<string, WatchPanel>;
}

/** Which def each ModuleType resolves to in the face's catalogue table. */
function catalogDefs(faceC: string): Map<string, string> {
  const source = fs.readFileSync(path.join(faceC, 'contract', 'catalog.c'), 'utf8');
  const defs = new Map<string, string>();

  for (const match of source.matchAll(/\[(MOD_[A-Z0-9_]+)\]\s*=\s*&(\w+),/g)) {
    defs.set(match[1], match[2]);
  }

  return defs;
}

/** Every .c file under a folder. */
function cFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      return cFiles(full);
    }

    return entry.name.endsWith('.c') && !entry.name.endsWith('.spec.c') ? [full] : [];
  });
}

/** An SZ_ mask as the page's size names, such as SZ_1x2 | SZ_2x2 as 1x2 and 2x2. */
function sizesOf(mask: string): string[] {
  return [...mask.matchAll(/SZ_(\dx\d)/g)].map((match) => match[1]).sort();
}

/** A features expression as the names in it, such as FEATURE_TIME | FEATURE_SYSTEM as TIME and SYSTEM. */
function featuresOf(expression: string | undefined): string[] {
  return [...(expression || '').matchAll(/FEATURE_(\w+)/g)].map((match) => match[1]);
}

/** A theme_alias value as the id it names, or 0 for a panel wearing its own colours. */
function aliasId(alias: string | undefined, ids: string[]): number {
  const name = alias === undefined ? '0' : alias.trim();

  return name === '0' ? 0 : ids.indexOf(name);
}

/** A field of a ModuleDef initializer, such as `.sizes = SZ_1x2 | SZ_2x2`, as its raw expression. */
function fieldOf(body: string, field: string): string | undefined {
  const match = new RegExp(`\\.${field}\\s*=\\s*([^,\\n}]+)`).exec(body);

  return match ? match[1].trim() : undefined;
}

/** One of the stat panel macros: its parameter names and the def it writes. */
interface DefMacro {
  params: string[];
  body: string;
}

/** The STAT_PANEL_ macros as stat_panel.h defines them, so their sizes and aliases come from there. */
function defMacros(libC: string): Map<string, DefMacro> {
  const header = fs.readFileSync(path.join(libC, 'draw', 'stat_panel.h'), 'utf8');
  const macros = new Map<string, DefMacro>();

  // a macro runs on across lines that end in a backslash
  for (const match of header.matchAll(/#define (STAT_PANEL_\w+)\(([^)]*)\)((?:[^\n]*\\\n)*[^\n]*)/g)) {
    macros.set(match[1], { params: match[2].split(',').map((param) => param.trim()), body: match[3] });
  }

  return macros;
}

/**
 * A macro field resolved against one use of the macro. A field written as a parameter, such as `(SIZES)`, takes
 * that argument, and one written out in the macro, such as the goal bar's sizes, is taken as it stands.
 */
function macroField(macro: DefMacro, args: string[], field: string): string | undefined {
  const raw = fieldOf(macro.body, field);
  const param = raw ? /^\(?(\w+)\)?$/.exec(raw) : null;
  const index = param ? macro.params.indexOf(param[1]) : -1;

  return index >= 0 ? args[index] : raw;
}

/**
 * The ids a file hands to grid_ctx_use_colors_of to paint a part in its own colours. A call naming the id
 * outright gives it, and one reading it out of a table, such as Daily Goals' `sources[index].module`, gives every
 * id in that table. The engine's own call with `slot->module` paints each cell in its own colours, so it names no
 * part inside another panel.
 */
function innerIds(source: string, ids: string[]): number[] {
  const found = new Set<number>();

  for (const call of source.matchAll(/grid_ctx_use_colors_of\(\s*&[^,]+,\s*([^)]+?)\s*\)/g)) {
    const argument = call[1];

    if (argument === 'slot->module') {
      continue;
    }

    if (/^MOD_\w+$/.test(argument)) {
      found.add(ids.indexOf(argument));
      continue;
    }

    const table = /^(\w+)\[/.exec(argument);
    const body = table ? new RegExp(`\\b${table[1]}\\[[^\\]]*\\]\\s*=\\s*\\{([\\s\\S]*?)\\};`).exec(source) : null;

    expect(body, `the table behind ${argument}`).not.toBeNull();

    for (const name of (body as RegExpExecArray)[1].matchAll(/\bMOD_[A-Z0-9_]+\b/g)) {
      found.add(ids.indexOf(name[0]));
    }
  }

  return [...found].sort((first, second) => first - second);
}

/**
 * Reads a face's panel catalogue out of its C and panel-kit's.
 *
 * @param faceDir The face's folder, which holds src/c.
 * @return The ids, the catalogue table, and each def the face builds.
 */
export function readWatchCatalogue(faceDir: string): WatchCatalogue {
  const faceC = path.join(faceDir, 'src', 'c');
  const ids = parseModuleOrder(fs.readFileSync(path.join(LIB_C, 'engine', 'catalog.h'), 'utf8'));
  const macros = defMacros(LIB_C);
  const panels = new Map<string, WatchPanel>();

  expect(macros.size).toBeGreaterThan(0);

  for (const file of [faceC, LIB_C].flatMap(cFiles)) {
    const source = fs.readFileSync(file, 'utf8');
    const inner = innerIds(source, ids);

    for (const match of source.matchAll(/const ModuleDef (\w+) = \{([\s\S]*?)\n\};/g)) {
      const sizes = fieldOf(match[2], 'sizes');

      if (sizes) {
        panels.set(match[1], { sizes: sizesOf(sizes), alias: aliasId(fieldOf(match[2], 'theme_alias'), ids), inner, features: featuresOf(fieldOf(match[2], 'features')) });
      }
    }

    for (const match of source.matchAll(/^(STAT_PANEL_\w+)\(([^;]*)\);/gm)) {
      const macro = macros.get(match[1]);

      if (macro) {
        const args = match[2].split(',').map((arg) => arg.trim());
        const sizes = macroField(macro, args, 'sizes') || '';

        panels.set(`mod_${args[0]}_def`, { sizes: sizesOf(sizes), alias: aliasId(macroField(macro, args, 'theme_alias'), ids), inner, features: featuresOf(macroField(macro, args, 'features')) });
      }
    }
  }

  return { ids, defs: catalogDefs(faceC), panels };
}

/**
 * The def the watch draws for a page panel, or undefined when the C reading found none.
 *
 * @param catalogue The face's C, as read.
 * @param module The page's panel.
 * @return The panel as the C defines it.
 */
export function watchPanelOf(catalogue: WatchCatalogue, module: PageModule): WatchPanel | undefined {
  return catalogue.panels.get(catalogue.defs.get(catalogue.ids[module.value]) || '');
}

/** A page panel with the colour fields module-panels.ts gives it. */
type ColouredModule = PageModule & { colourOf?: number; inner?: number[] };

/**
 * Adds the checks that a face's page and its C agree on which colours each panel wears.
 *
 * The migration off the Custom theme and the page's swatches both work out a panel's colours from colourOf and
 * inner. A grouped panel added to the C and not the page would move the wrong colours, or paint a swatch the
 * watch never shows. The watch also keeps the Look colours in two persist keys and cuts what runs past them, so
 * the colours for every panel at once have to fit both.
 *
 * @param config The face's config array.
 * @param faceDir The face's folder.
 */
export function checkPanelColours(config: unknown, faceDir: string): void {
  describe('panel colours against the watch catalogue', () => {
    const catalogue = readWatchCatalogue(faceDir);
    const placeable = (layoutModules(config) as ColouredModule[]).filter((module) => module.value !== 0 && (module.sizes || []).length > 0);
    const read = placeable.filter((module) => watchPanelOf(catalogue, module));

    /** A colourOf that names another panel than the C's theme_alias would move a wearer's colours onto the wrong group. */
    test('every panel borrows the colours of the panel its theme_alias names', () => {
      const result = read
        .filter((module) => (module.colourOf || 0) !== (watchPanelOf(catalogue, module) as WatchPanel).alias)
        .map((module) => `${module.label} (${module.colourOf || 0})`);

      expect(result).toEqual([]);
    });

    /** An inner list the C does not match leaves an inside part on the wrong panel's colours after the migration. */
    test('every panel lists the parts it paints in their own colours', () => {
      const result = read
        .filter((module) => [...(module.inner || [])].sort((first, second) => first - second).join(',') !== (watchPanelOf(catalogue, module) as WatchPanel).inner.join(','))
        .map((module) => module.label);

      expect(result).toEqual([]);
    });

    /** The checks above pass just as happily on panels the C reading missed, or on a face with no inside parts read. */
    test('the C reading finds every panel and some inside parts', () => {
      const result = placeable.length - read.length;

      expect(result).toBe(0);
      expect(read.some((module) => (watchPanelOf(catalogue, module) as WatchPanel).inner.length > 0)).toBe(true);
    });

    /**
     * The watch keeps the colour half in key 2's piece and the overflow key, and cuts what runs past both. A cut
     * string never matches on the way back, so every save would write flash and the last panels would lose their
     * colours for a wearer who coloured them all, background included.
     */
    test('the colours for every panel at once fit the watch', () => {
      const keys = fs.readFileSync(path.join(faceDir, 'src', 'c', 'persist_keys.h'), 'utf8');
      const custom = fs.readFileSync(path.join(LIB_C, 'look', 'custom_colors.h'), 'utf8');
      const more = Number((/#define PANEL_KIT_CUSTOM_MORE_LEN\s+(\d+)/.exec(keys) || [])[1]);
      const first = Number((/#define PANEL_KIT_CUSTOM_COLORS_LEN\s+(\d+)/.exec(custom) || [])[1]);
      const colors: ColorMap = {};

      placeable.forEach((module) => {
        colors[module.value] = { accent: 0xf0, value: 0xf0, icon: 0xf0, subtitle: 0xf0, background: 0xf0 };
      });

      const result = serializeAppearance(colors, {}, {}).split('|')[0];

      expect(result.length).toBeGreaterThan(placeable.length * 6);
      expect(result.length).toBeLessThanOrEqual(first - 1 + more - 1);
    });
  });
}

/**
 * Adds the check that a face's page and its C leave out the same heart panels on the round watch.
 *
 * The page and the round watch each leave the heart panels out on their own. The Pebble Round 2 has no heart
 * rate sensor, so a panel on one list and not the other is either a blank tile there or one its palette never
 * offers.
 *
 * @param config The face's config array.
 * @param faceDir The face's folder.
 */
export function checkHeartPanels(config: unknown, faceDir: string): void {
  describe('heart panels on the round watch', () => {
    /** A heart panel only one side leaves out is a blank tile on a Round 2, or one its palette never offers. */
    test('the watch skips the same heart panels the palette leaves out', () => {
      const { ids } = readWatchCatalogue(faceDir);
      const catalog = fs.readFileSync(path.join(faceDir, 'src', 'c', 'contract', 'catalog.c'), 'utf8');
      const check = /#if !defined\(PBL_PLATFORM_GABBRO\)([\s\S]*?)#endif/.exec(catalog);
      const skipped = [...(check ? check[1] : '').matchAll(/\[(MOD_\w+)\]/g)].map((match) => match[1]);
      const placeable = layoutModules(config).filter((module) => module.value !== 0 && (module.sizes || []).length > 0);
      const hearts = placeable.filter((module) => HEART_PANELS.includes(module.label)).map((module) => module.label);

      const result = placeable.filter((module) => skipped.includes(ids[module.value])).map((module) => module.label);

      expect(hearts.length).toBeGreaterThan(0);
      expect(skipped).toHaveLength(result.length);
      expect(result.sort()).toEqual(hearts.sort());
    });
  });
}
