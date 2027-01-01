/**
 * The looks a panel-kit panel's reference shots were taken in, so a mask can be painted in them and checked
 * against the shots: Mono (White on Black), Vibrant, and Mono (Black on White), all with no Look colours.
 *
 * Under Vibrant each slot takes the table colours of its module's colour group, the way grid_ctx_use_colors_of
 * does on the watch. Slot 0 is the panel and slots 1 to 3 the parts it draws inside it, in the order
 * module-panels.ts lists them.
 */
import fs from 'node:fs';
import modulePanels from '../../pkjs/panels/module-panels.ts';
import type { RawModule } from '../../settings-app/models/panel.models';
import { PEBBLE_COLORS_CSV, buildPalette } from '../../../paf/plugins/settings/app/colour/pebble64.ts';
import { devPanels } from '../../../paf/tools/manifest/dev-switches.ts';
import { WORKSPACE } from '../../../paf/tools/shared/paths.ts';
import { CATALOG_H, SOURCE_JSON, parseModuleOrder, resolveColors } from '../vibrant/generate-vibrant.ts';
import { SLOT_COUNT, THEME_VIBRANT, baseLook, type Look, type Pick } from './roles.ts';

/** The vibrant table's channel names, against a slot's pick names. */
const CHANNELS: Record<Pick, 'accent' | 'value' | 'icon' | 'subtitle'> = { accent: 'accent', value: 'value', icon: 'icon', sub: 'subtitle' };

/**
 * Each panel's module id by its thumbnail name, from the face's panels block in its paf.dev.config.json, read the
 * way a dev build reads it.
 *
 * @param face The face.
 * @return The ids, such as `battery` to 2.
 */
export function panelIds(face: string): Record<string, number> {
  const names = devPanels(WORKSPACE, face)?.ids;

  if (!names) {
    throw new Error(`${face} has no panels block in its paf.dev.config.json, so its panels have no modules`);
  }

  const order = parseModuleOrder(fs.readFileSync(CATALOG_H, 'utf8'));

  return Object.fromEntries(
    Object.entries(names).map(([slug, name]) => {
      if (!order.includes(name)) {
        throw new Error(`${face}'s panels block gives ${slug} the module ${name}, which catalog.h does not list`);
      }

      return [slug, order.indexOf(name)];
    })
  );
}

/** The module whose Vibrant colours a module takes, which is its colour group's head. */
function colourGroup(id: number): number {
  return (modulePanels as RawModule[]).find((entry) => entry.value === id)?.colourOf ?? id;
}

/**
 * The module each slot of a panel paints as: the panel itself, then each inside part. A slot the panel does not
 * have is null.
 *
 * @param panel The panel's module id.
 * @return One module a slot.
 */
export function slotGroups(panel: number): Array<number | null> {
  const inner = (modulePanels as RawModule[]).find((entry) => entry.value === panel)?.inner ?? [];

  return Array.from({ length: SLOT_COUNT }, (_unused, slot) => (slot === 0 ? panel : slot <= inner.length ? inner[slot - 1] : null));
}

let vibrantRows: Array<Record<string, string | null>> | null = null;

/** Each module's Vibrant colours by its id, as palette names, null for a channel that keeps the base. */
function vibrant(): Array<Record<string, string | null>> {
  if (!vibrantRows) {
    const source = JSON.parse(fs.readFileSync(SOURCE_JSON, 'utf8'));

    vibrantRows = parseModuleOrder(fs.readFileSync(CATALOG_H, 'utf8')).map((name) => (source[name] ? resolveColors(source, name) : {}));
  }

  return vibrantRows;
}

/**
 * The look a panel's reference shot was taken in.
 *
 * @param theme 0 for Mono (White on Black), 1 for Vibrant, or 3 for Mono (Black on White).
 * @param panel The panel's module id.
 * @return The background and each slot's colours.
 */
export function referenceLook(theme: number, panel: number): Look {
  const look = baseLook(theme);

  if (theme !== THEME_VIBRANT) {
    return look;
  }

  const palette = buildPalette(PEBBLE_COLORS_CSV);
  const groups = slotGroups(panel);

  return {
    background: look.background,
    slots: look.slots.map((base, slot) => {
      const row = groups[slot] === null ? {} : vibrant()[colourGroup(groups[slot] as number)];
      const colours = { ...base };

      for (const pick of Object.keys(CHANNELS) as Pick[]) {
        const name = row[CHANNELS[pick]];
        const entry = name ? palette.find((each) => each.name === name) : undefined;

        if (entry) {
          colours[pick] = entry.argb & 63;
        }
      }

      return colours;
    }),
  };
}
