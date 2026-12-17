/**
 * Specs for the config page's message keys and layout panels.
 *
 * A key the page sends but the appinfo never declared is the quietest failure in the whole
 * settings path: Clay maps an unknown key to the literal dict key "undefined0", the watch ignores
 * it, and the setting simply never works. Nothing warns, nothing throws, and it looks like a bug
 * in whatever feature the key belonged to. Comparing the two lists catches it here instead.
 *
 * The layout palette sorts panels by group, and a panel nobody grouped falls to Other at the end
 * where nobody looks for it. Checking every placeable panel against the group list catches a new
 * panel added without one.
 *
 * Picking the Pebble app as the weather or calendar source has to take every row that only feeds the
 * phone's own fetch off the page, and fold the Weather Location card away whole. The marks that do
 * it sit in the face and the family core, and one unmarked row added to the card leaves it on screen
 * doing nothing. Running the framework's page hook over the real page catches that here.
 *
 * The HRV Skip at Start row sends an index, and the watch looks the gap count up in its own table in
 * settings_schema.c. Both compile on their own, so a count added to one list and not the other would
 * have the watch skip a different number of gaps from the one the wearer picked. Reading the C table
 * beside the page row catches that.
 *
 * The page saves each panel by its id and offers it at the sizes it lists, and the watch draws that
 * id from its own catalogue at the sizes its C allows. Both compile on their own, so a panel added to
 * one and not the other, or at different sizes, leaves a blank tile where the wearer placed it.
 * Reading the C catalogue beside the page's panel list catches that. The heart panels a round watch
 * leaves out are listed on both sides too, and are checked the same way.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, test, expect } from 'vitest';
import config from './config';
import { pageKeys, layoutModules, sectionHolding } from '../../../core/pkjs/testing/page-keys';
import type { PageModule } from '../../../core/pkjs/testing/page-keys';
import { PALETTE_GROUPS } from '../../../core/pkjs/clay/builder/ts/layout/palette-groups';
import { HEART_PANELS } from '../../../core/pkjs/clay/builder/ts/layout/watch';
import { pluginSourcePage } from '../../../paf/ts/plugin-sources/page';
import { CALENDAR_SOURCE_SELECT } from '../../../paf/ts/plugin-sources/calendar';
import { CALENDAR_STANDARD, STOCK_STANDARD, WEATHER_STANDARD } from '../../../paf/ts/plugin-sources/standard';
import { allItems, conditionsOf, ruleNames } from '../../../paf/ts/clay/rows';
import { messageKeysFrom } from '../../../paf/tools/pkjs/settings-page.ts';
import type { ClayConfigItem, VisibilityCondition, VisibilityRule } from '../../../paf/ts/clay/types';

const appinfoPath = path.resolve(import.meta.dirname, '../../pebble.appinfo.json');

const appinfo = JSON.parse(fs.readFileSync(appinfoPath, 'utf8')) as { messageKeys: string[] };

// the face's own keys plus the ones its plugin defines bring, such as WEATHER_PROVIDER, which the
// build adds to the manifest the way the page sees them
const messageKeys = messageKeysFrom(appinfoPath);

/** The values the date format select offers, wherever on the page it sits. */
function dateFormatValues(items: unknown): string[] {
  const found: string[] = [];

  function walk(node: unknown): void {
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }

    if (!node || typeof node !== 'object') {
      return;
    }

    const item = node as { messageKey?: unknown; options?: unknown; items?: unknown };

    if (item.messageKey === 'CLOCK_DATE_FORMAT' && Array.isArray(item.options)) {
      for (const option of item.options as Array<{ value?: unknown }>) {
        found.push(String(option.value));
      }
    }

    if (item.items) {
      walk(item.items);
    }
  }

  walk(items);
  return found;
}

describe('config page message keys', () => {
  /** The page has to actually carry some, or the walk above is silently finding nothing. */
  test('the page declares message keys', () => {
    const result = pageKeys(config);

    expect(result.length).toBeGreaterThan(20);
  });

  /** Every key the page sends must be one the watch was built to receive. */
  test('every key on the page is one the build gives the watch', () => {
    const declared = new Set(Object.keys(messageKeys));

    const result = pageKeys(config).filter((key) => !declared.has(key));

    expect(result).toEqual([]);
  });

  /**
   * The rows the family builds from one shared source. A count alone would pass just as happily
   * with a whole section gone, and a missing section is a settings page quietly short of Health,
   * Location or Weather.
   */
  test('the shared family sections are on the page', () => {
    const onPage = new Set(pageKeys(config));

    for (const key of ['HEALTH_GOAL_STEPS', 'HEALTH_GOAL_VIBE_CUSTOM', 'LOCATION_USE_GPS', 'CLOCK_TIMEZONE_1', 'WEATHER_WIND_UNIT', 'WEATHER_WIND_DIRECTION', 'WEATHER_PROVIDER']) {
      expect(onPage.has(key), `${key} missing from the config page`).toBe(true);
    }
  });

  /** The night layout keys in particular, since they span the page, the appinfo and the C schema. */
  test('the night layout keys are wired end to end', () => {
    const onPage = new Set(pageKeys(config));

    for (const key of ['LAYOUT', 'LAYOUT_NIGHT', 'LAYOUT_NIGHT_MODE', 'LAYOUT_NIGHT_START', 'LAYOUT_NIGHT_END']) {
      expect(onPage.has(key), `${key} missing from the config page`).toBe(true);
      expect(appinfo.messageKeys, `${key} missing from the appinfo`).toContain(key);
    }
  });
});

describe('layout palette groups', () => {
  /** A panel with no group drops into Other at the end of the palette, where nobody looks for it. */
  test('every placeable panel sits in one of the palette groups', () => {
    const known = new Set<string>(PALETTE_GROUPS.map((group) => group.name));

    const result = layoutModules(config)
      .filter((module) => module.value !== 0 && (module.sizes || []).length > 0 && !known.has(module.group || ''))
      .map((module) => module.label);

    expect(result).toEqual([]);
  });

  /** The filter above passes just as happily on an empty list, which would prove nothing. */
  test('the layout builder carries its panels', () => {
    const result = layoutModules(config);

    expect(result.length).toBeGreaterThan(20);
  });
});

describe('config page date formats', () => {
  /** This face draws its date with plain strftime, so a {B} token would reach the watch as text. */
  test('offers no date format carrying the .beats token', () => {
    const result = dateFormatValues(config).filter((value) => value.includes('{B}'));

    expect(result).toEqual([]);
  });

  /** The filter above passes just as happily on an empty list, which would prove nothing. */
  test('offers date formats at all', () => {
    const result = dateFormatValues(config);

    expect(result.length).toBeGreaterThan(10);
  });
});

/** A phone with the Pebble app's built-in weather and calendar plugins, and a stock plugin from the app store. */
const BUILT_IN_PLUGINS = [
  { uuid: '00000000-0000-0000-0001-000000000002', name: 'Weather', sources: [{ category: 'weather', items: ['location'], properties: {} }] },
  { uuid: '00000000-0000-0000-0001-000000000004', name: 'Calendar', sources: [{ category: 'calendar', items: ['event'], properties: {} }] },
  { uuid: '77e6eeb3-340a-46f8-ba39-5e2000b6fce3', name: 'Stocks + Crypto', sources: [{ category: 'finance', items: ['stock'], properties: {} }] },
];

/** The page as the phone opens it on a plugin build, with every page hook run over a copy. */
function pluginPage(): ClayConfigItem[] {
  const page = JSON.parse(JSON.stringify(config)) as ClayConfigItem[];
  const state = { pluginUuid: null, lastError: null, lastEmpty: false };

  pluginSourcePage(page, {
    selectKey: 'WEATHER_PROVIDER',
    category: 'weather',
    item: 'location',
    plugins: BUILT_IN_PLUGINS,
    messageKeys,
    state,
    standard: WEATHER_STANDARD,
    texts: {},
    movesBelow: 'LOCATION_USE_GPS',
  });
  pluginSourcePage(page, {
    selectKey: 'CALENDAR_SOURCE',
    category: 'calendar',
    item: 'event',
    plugins: BUILT_IN_PLUGINS,
    messageKeys,
    state,
    standard: CALENDAR_STANDARD,
    texts: {},
    insert: { select: CALENDAR_SOURCE_SELECT, anchorKey: 'CALENDAR_ICS_URL' },
  });
  pluginSourcePage(page, {
    selectKey: 'STOCK_PROVIDER',
    category: 'finance',
    item: 'stock',
    plugins: BUILT_IN_PLUGINS,
    messageKeys,
    state,
    standard: STOCK_STANDARD,
    texts: {},
    panel: true,
  });
  return page;
}

/**
 * The message keys of the rows hidden under the given picks, read the way the page's
 * dependentVisibility reads them. A control not picked holds its default.
 */
function hiddenKeys(page: ClayConfigItem[], picks: Record<string, unknown>): string[] {
  const rows = allItems(page);
  const values: Record<string, unknown> = {};

  rows.forEach((row) => {
    if (row.messageKey) {
      values[row.messageKey] = row.defaultValue;
    }
  });
  Object.assign(values, picks);

  return rows
    .filter((row) => row.messageKey && !conditionsOf(row).every((rule) => ruleHolds(rule, values)))
    .map((row) => row.messageKey as string);
}

/** Whether a visibleWhen entry lets its row show, a plain condition holding or any one inside its anyOf. */
function ruleHolds(rule: VisibilityRule, values: Record<string, unknown>): boolean {
  if ('anyOf' in rule) {
    return rule.anyOf.some((condition) => conditionHolds(condition, values[condition.key]));
  }

  return conditionHolds(rule, values[rule.key]);
}

/** Whether a row's condition lets it show for a value, an in list naming it or a notIn list leaving it out. */
function conditionHolds(condition: VisibilityCondition, value: unknown): boolean {
  const named = (list: Array<string | number | boolean>) => list.some((listed) => String(listed) === String(value));

  return 'notIn' in condition ? !named(condition.notIn) : named(condition.in);
}

describe('config page with the Pebble app plugins', () => {
  /** A row left showing under the plugin does nothing, and reads as a setting the watch still uses. */
  test('picking Preferred Source hides the key, the location rows, and the iCal rows', () => {
    const page = pluginPage();

    const result = hiddenKeys(page, { WEATHER_PROVIDER: 'plugin', CALENDAR_SOURCE: 'plugin' });

    expect(result).toEqual(expect.arrayContaining(['WEATHER_API_KEY', 'LOCATION_USE_GPS', 'LOCATION_GPS_FALLBACK', 'LOCATION_NAME', 'CALENDAR_ICS_URL', 'CALENDAR_POLL']));
  });

  /** The clock reads the time zone whatever the weather source, so the plugin must never take it off the page. */
  test('picking Preferred Source keeps the alternate time zone', () => {
    const page = pluginPage();

    const result = hiddenKeys(page, { WEATHER_PROVIDER: 'plugin', CALENDAR_SOURCE: 'plugin' });

    expect(result).not.toContain('CLOCK_TIMEZONE_1');
  });

  /** Switching back has to bring every row the plugin hid, or an Open-Meteo wearer loses their city. */
  test('switching back to Open-Meteo and the iCal link shows the rows again', () => {
    const page = pluginPage();

    const result = hiddenKeys(page, { WEATHER_PROVIDER: 'openmeteo', CALENDAR_SOURCE: 'ical' });

    expect(result).not.toContain('LOCATION_USE_GPS');
    expect(result).not.toContain('LOCATION_NAME');
    expect(result).not.toContain('CALENDAR_ICS_URL');
    expect(result).not.toContain('CALENDAR_POLL');
  });

  /** The plugin keeps its own tickers and timing and spends no key, so any of these rows left showing does nothing. */
  test('picking Preferred Source for stocks hides the key, Paid Plan, the symbols, and the refresh interval', () => {
    const page = pluginPage();

    const result = hiddenKeys(page, { STOCK_PROVIDER: 'plugin' });

    expect(result).toEqual(expect.arrayContaining(['STOCK_API_KEY', 'STOCK_PAID_PLAN', 'STOCK_SYMBOLS', 'STOCK_POLL']));
  });

  /** A Finnhub wearer has to see the key and Paid Plan, or they cannot set the key the quotes need. */
  test('switching stocks back to Finnhub shows the key, Paid Plan, and the symbols again', () => {
    const page = pluginPage();

    const result = hiddenKeys(page, { STOCK_PROVIDER: 'finnhub' });

    expect(result).not.toContain('STOCK_API_KEY');
    expect(result).not.toContain('STOCK_PAID_PLAN');
    expect(result).not.toContain('STOCK_SYMBOLS');
  });

  /** Yahoo takes no key, so a Paid Plan switch beside it would read as a setting that changes something. */
  test('Yahoo hides the key and Paid Plan but keeps the symbols', () => {
    const page = pluginPage();

    const result = hiddenKeys(page, { STOCK_PROVIDER: 'yahoo' });

    expect(result).toEqual(expect.arrayContaining(['STOCK_API_KEY', 'STOCK_PAID_PLAN']));
    expect(result).not.toContain('STOCK_SYMBOLS');
  });

  /**
   * Clay draws a section as a card and only the hook's hideWhenEmpty folds one away. A heading or a
   * row in the card without the mark leaves an empty card behind once the plugin is picked.
   */
  test('the Weather Location card folds away whole', () => {
    const page = pluginPage();

    const result = sectionHolding(page, 'LOCATION_USE_GPS');

    expect(result?.hideWhenEmpty).toBe(true);
    expect((result?.items || []).every((row) => conditionsOf(row).some((rule) => ruleNames(rule, 'WEATHER_PROVIDER')))).toBe(true);
  });
});

describe('config page order', () => {
  /**
   * Every location row only feeds the weather, so a wearer picks the source before the place. On a
   * build without the plugin nothing moves the card, so the face's own order is the one they see.
   */
  test('the Weather card comes before the Weather Location card', () => {
    const page = config as ClayConfigItem[];
    const weather = sectionHolding(page, 'WEATHER_PROVIDER');
    const location = sectionHolding(page, 'LOCATION_USE_GPS');

    const result = page.indexOf(weather as ClayConfigItem);

    expect(weather).toBeDefined();
    expect(location).toBeDefined();
    expect(result).toBeGreaterThanOrEqual(0);
    expect(result).toBeLessThan(page.indexOf(location as ClayConfigItem));
  });

  /** The clock reads the time zone whatever the weather source, so the row belongs with the other clock settings. */
  test('the Clock card holds the Alternate Time Zone', () => {
    const page = config as ClayConfigItem[];

    const result = sectionHolding(page, 'CLOCK_TIMEZONE_1');

    expect(result).toBeDefined();
    expect(result).toBe(sectionHolding(page, 'CLOCK_TIME_FORMAT'));
  });
});

describe('config page weather key', () => {
  /** Open-Meteo needs no key, so a key row showing for it asks the wearer for something that does nothing. */
  test.each([
    ['openmeteo', true],
    ['owm', false],
    ['weatherapi', false],
  ])('the API Key row for %s is hidden: %s', (provider, hidden) => {
    const result = hiddenKeys(config as ClayConfigItem[], { WEATHER_PROVIDER: provider }).includes('WEATHER_API_KEY');

    expect(result).toBe(hidden);
  });
});

describe('config page HRV settle choice', () => {
  const schema = fs.readFileSync(path.resolve(import.meta.dirname, '../c/settings_schema.c'), 'utf8');

  /** The gap counts the watch looks the saved index up in, read out of the C table. */
  function watchSettleGaps(): number[] {
    const table = /s_hrv_settle_gaps\[\]\s*=\s*\{([^}]*)\}/.exec(schema);

    expect(table).not.toBeNull();

    return (table as RegExpExecArray)[1].split(',').map((entry) => Number(entry.trim()));
  }

  /** The index the watch starts on before any save, read out of the field's FACE_ENUM. */
  function watchSettleDefault(): number {
    const field = /FACE_ENUM\(GridlockHealth,\s*hrv_settle,\s*HEALTH_HRV_SETTLE,[^,]*,\s*(\d+)\)/.exec(schema);

    expect(field).not.toBeNull();

    return Number((field as RegExpExecArray)[1]);
  }

  /** The settle row on the page. */
  function settleRow(): ClayConfigItem {
    const row = allItems(config as ClayConfigItem[]).find((item) => item.messageKey === 'HEALTH_HRV_SETTLE');

    expect(row).toBeDefined();

    return row as ClayConfigItem;
  }

  /** A page offering a count the watch table does not hold, or in another order, skips the wrong number of gaps. */
  test('each choice on the page names the count the watch keeps at its index', () => {
    const expected = watchSettleGaps().map((gaps, index) => [index, gaps]);

    const result = (settleRow().options || []).map((option) => [option.value, parseInt(option.label, 10)]);

    expect(result).toEqual(expected);
  });

  /** A page and a watch starting on different counts would send back a choice the wearer never made after a reset. */
  test('the page and the watch both start on 10 gaps', () => {
    const watchDefault = watchSettleDefault();

    const result = settleRow().defaultValue;

    expect(result).toBe(watchDefault);
    expect(watchSettleGaps()[watchDefault]).toBe(10);
  });
});

/** One panel as the watch's C defines it. */
interface WatchPanel {
  sizes: string[];
  alias: boolean;
}

/** The ModuleType names in declared order, so a name's index is the id the page saves. */
function watchModuleIds(): string[] {
  const header = fs.readFileSync(path.resolve(import.meta.dirname, '../../../core/c/engine/catalog.h'), 'utf8');
  const block = /typedef enum\s*\{([\s\S]*?)\}\s*ModuleType\s*;/.exec(header);

  expect(block).not.toBeNull();

  return (block as RegExpExecArray)[1]
    .split('\n')
    .map((line) => /\bMOD_[A-Z0-9_]+\b/.exec(line.replace(/\/\/.*$/, '')))
    .filter((match): match is RegExpExecArray => match !== null && match[0] !== 'MOD_TYPE_COUNT')
    .map((match) => match[0]);
}

/** Which def each ModuleType resolves to in Gridlock's catalog switch. */
function catalogDefs(): Map<string, string> {
  const source = fs.readFileSync(path.resolve(import.meta.dirname, '../c/engine/catalog.c'), 'utf8');
  const defs = new Map<string, string>();

  for (const match of source.matchAll(/case\s+(MOD_[A-Z0-9_]+):\s*return\s*&(\w+);/g)) {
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

/** Whether a theme_alias value names another panel rather than 0 for its own colours. */
function borrows(alias: string | undefined): boolean {
  return alias !== undefined && alias.trim() !== '0';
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

/** The STAT_PANEL_ macros as stat_panel.h defines them, so the spec reads their sizes and aliases from there. */
function defMacros(): Map<string, DefMacro> {
  const header = fs.readFileSync(path.resolve(import.meta.dirname, '../../../core/c/draw/stat_panel.h'), 'utf8');
  const macros = new Map<string, DefMacro>();

  // a macro runs on across lines that end in a backslash
  for (const match of header.matchAll(/#define (STAT_PANEL_\w+)\(([^)]*)\)((?:[^\n]*\\\n)*[^\n]*)/g)) {
    macros.set(match[1], { params: match[2].split(',').map((param) => param.trim()), body: match[3] });
  }

  return macros;
}

/**
 * A macro field resolved against one use of the macro. A field written as a parameter, such as
 * `(SIZES)`, takes that argument, and one written out in the macro, such as the goal bar's sizes,
 * is taken as it stands.
 */
function macroField(macro: DefMacro, args: string[], field: string): string | undefined {
  const raw = fieldOf(macro.body, field);
  const param = raw ? /^\(?(\w+)\)?$/.exec(raw) : null;
  const index = param ? macro.params.indexOf(param[1]) : -1;

  return index >= 0 ? args[index] : raw;
}

/**
 * The sizes and whether it borrows colours, for each panel def the face builds, read out of the C.
 * A def written out in full and one built by the stat panel macros both count.
 */
function watchPanels(): Map<string, WatchPanel> {
  const roots = [path.resolve(import.meta.dirname, '../c'), path.resolve(import.meta.dirname, '../../../core/c')];
  const macros = defMacros();
  const panels = new Map<string, WatchPanel>();

  expect(macros.size).toBeGreaterThan(0);

  for (const file of roots.flatMap(cFiles)) {
    const source = fs.readFileSync(file, 'utf8');

    for (const match of source.matchAll(/const ModuleDef (\w+) = \{([\s\S]*?)\n\};/g)) {
      const sizes = fieldOf(match[2], 'sizes');

      if (sizes) {
        panels.set(match[1], { sizes: sizesOf(sizes), alias: borrows(fieldOf(match[2], 'theme_alias')) });
      }
    }

    for (const match of source.matchAll(/^(STAT_PANEL_\w+)\(([^;]*)\);/gm)) {
      const macro = macros.get(match[1]);

      if (macro) {
        const args = match[2].split(',').map((arg) => arg.trim());
        const sizes = macroField(macro, args, 'sizes') || '';

        panels.set(`mod_${args[0]}_def`, { sizes: sizesOf(sizes), alias: borrows(macroField(macro, args, 'theme_alias')) });
      }
    }
  }

  return panels;
}

describe('layout panels against the watch catalogue', () => {
  const ids = watchModuleIds();
  const defs = catalogDefs();
  const panels = watchPanels();
  const modules = layoutModules(config) as Array<PageModule & { themeHidden?: boolean }>;
  const placeable = modules.filter((module) => module.value !== 0 && (module.sizes || []).length > 0);

  /** The page saves a panel's id, so an id the watch draws nothing for leaves a blank tile where the wearer placed it. */
  test('every panel on the page is one the watch draws', () => {
    const result = placeable.filter((module) => !defs.has(ids[module.value])).map((module) => `${module.label} (${module.value})`);

    expect(result).toEqual([]);
  });

  /**
   * The watch drops a cell whose panel does not allow its size, so a size the page offers and the C
   * leaves out lets the wearer place a panel that never shows.
   */
  test('every panel offers the sizes the watch draws it at', () => {
    const result = placeable
      .filter((module) => panels.has(defs.get(ids[module.value]) || ''))
      .filter((module) => {
        const watch = panels.get(defs.get(ids[module.value]) as string) as WatchPanel;

        return [...(module.sizes || [])].sort().join(',') !== watch.sizes.join(',');
      })
      .map((module) => module.label);

    expect(result).toEqual([]);
  });

  /**
   * A panel the appearance editor hides gets no colours of its own from the page, so on the watch it
   * has to borrow another panel's. One that did not would stay plain whatever colour its group took.
   */
  test('every panel hidden in the appearance editor borrows colours on the watch', () => {
    const result = placeable
      .filter((module) => module.themeHidden && panels.has(defs.get(ids[module.value]) || ''))
      .filter((module) => !(panels.get(defs.get(ids[module.value]) as string) as WatchPanel).alias)
      .map((module) => module.label);

    expect(result).toEqual([]);
  });

  /** The size and colour checks pass just as happily on panels they could not read, which would prove nothing. */
  test('the C reading finds every panel on the page', () => {
    const result = placeable.filter((module) => !panels.has(defs.get(ids[module.value]) || '')).map((module) => module.label);

    expect(result).toEqual([]);
  });

  /**
   * The page and the round watch each leave the heart panels out on their own, so a panel on one list
   * and not the other is either a blank tile on a Round 2 or one its palette never offers.
   */
  test('the round watch skips the same heart panels the palette leaves out', () => {
    const layouts = fs.readFileSync(path.resolve(import.meta.dirname, '../c/engine/layouts.c'), 'utf8');
    const check = /reads_heart_sensor\(uint8_t module\)\s*\{([\s\S]*?)return true;/.exec(layouts);
    const skipped = [...(check ? check[1] : '').matchAll(/case (MOD_\w+):/g)].map((match) => match[1]);

    const result = placeable.filter((module) => skipped.includes(ids[module.value])).map((module) => module.label);

    expect(skipped).toHaveLength(HEART_PANELS.length);
    expect(result.sort()).toEqual([...HEART_PANELS].sort());
  });
});
