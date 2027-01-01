/**
 * The readout sheet's Complications and Plugins tiles for one slot of the open setup, and the change a tap
 * sends. The rows come from the picker's own builder, so a tile is held back for the same reasons on Runtime as
 * on every other face: already on the setup, no readings or watch numbers left, or a full library.
 *
 * A slot already holding a plugin readout or a complication is a swap. The panel in it is about to go, so the
 * budget and the setup's panels are counted with it gone, and the same panel is held back as in this slot now.
 */

import { budgetOf } from '../../../paf/plugins/settings/app/plugins/budget';
import { showsComplication } from '../../../paf/plugins/settings/app/plugins/library-edits';
import { COMPLICATIONS_SECTION, PLUGINS_SECTION, panelPickRows } from '../../../paf/plugins/settings/app/plugins/pick-sheet/pick-sheet.ts';
import type { PanelPickRow } from '../../../paf/plugins/settings/app/plugins/pick-sheet/pick-sheet.ts';
import { onThisLook } from '../../../paf/plugins/settings/app/plugins/ports';
import type { PickList, PickRow } from '../../../paf/plugins/settings/app/plugins/ports';
import { SETUP_NOUN } from '../../../paf/plugins/settings/app/library/setups';
import type { Written } from '../../../paf/plugins/settings/app/types';
import type { PanelCatalogue, PanelDef } from '../../../paf/ts/readings/plugin-panels';
import type { PickAt } from '../face';
import { READOUT_NOTHING } from '../build/readouts';
import type { RuntimeChange, RuntimeFace } from '../model/doc';
import { SLOT_COUNT } from '../model/look';
import { SLOT_SIZE, layoutIds, panelOfPick, placedIn } from '../model/plugins';

/** One tile: a complication or a library panel, for the slot the sheet is open on. */
export type SlotRow = PanelPickRow<{ slot: number }, PanelDef>;

/** What the rows read. */
export interface PickInput {
  face: RuntimeFace;
  catalogue: PanelCatalogue;
  written: Written;
  /** How many readings a part would take from the watch, for the part with the slot's panel gone. */
  readingsOf: (face: RuntimeFace) => number;
}

/** The words a tile held back as on the setup says. */
export const ON_SETUP = onThisLook({ noun: SETUP_NOUN });

/**
 * The tiles for one slot: each assigned complication, then each library panel, each one held back with its
 * reason where it cannot go on.
 *
 * @param input The part, the phone's readings, and what the part writes.
 * @param layout The open setup.
 * @param at The slot the sheet is open on.
 * @return The Complications and Plugins groups, with the one size there is.
 */
export function pickList(input: PickInput, layout: number, at: PickAt): PickList<SlotRow> {
  const { face, catalogue, written } = input;
  const setup = face.setups[layout];

  if (!setup || at.slot < 0 || at.slot >= SLOT_COUNT) {
    return { sections: [], sizes: [] };
  }

  const old = panelOfPick(face.library, setup.look.slots[at.slot]);
  const swapping = old !== undefined;
  // a swap frees what the old panel alone held, a reading or a watch number, so the budget is the one the setup
  // has with it gone
  const slots = setup.look.slots.map((pick, slot) => (slot === at.slot ? READOUT_NOTHING : pick));
  const freed = swapping ? { ...face, setups: face.setups.map((each, index) => (index === layout && each ? { name: each.name, look: { ...each.look, slots } } : each)) } : face;
  const placed = placedIn(face.library, slots);
  const rows = panelPickRows<{ slot: number }, PanelDef>({
    library: face.library,
    catalogue,
    budget: budgetOf(face.library, layoutIds(freed), swapping ? input.readingsOf(freed) : written.readings),
    sizes: [SLOT_SIZE],
    spotFor: () => ({ slot: at.slot }),
    swapped: swapping ? { plugin: old.id } : undefined,
    showsComplication: (number) => showsComplication(face.library, placed, number),
    places: (id) => placed.includes(id),
    // a tile paints the panel as this slot would show it, a complication's stand in included
    draw: (panel) => panel,
    onLook: ON_SETUP,
  });

  return {
    sections: [
      { name: COMPLICATIONS_SECTION, rows: rows.complications },
      { name: PLUGINS_SECTION, rows: rows.plugins },
    ],
    sizes: [SLOT_SIZE],
  };
}

/**
 * The change a tap on a tile sends: its complication or its library panel put in the slot.
 *
 * @param at The slot the sheet is open on.
 * @param layout The open setup.
 * @param row The tile tapped.
 * @return The change, or null for a tile held back.
 */
export function pickChange(at: PickAt, layout: number, row: PickRow): RuntimeChange | null {
  const tile = (row as SlotRow).tile;

  return tile ? { type: 'placePanel', setup: layout, tile, slot: at.slot } : null;
}
