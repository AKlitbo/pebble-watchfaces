/**
 * Specs for the readout sheet's Complications and Plugins tiles.
 *
 * The tiles come from the picker's shared builder, so what is Runtime's own is how a slot is offered to it: a slot
 * already holding a plugin readout is a swap, where the panel in it is about to go. A tile held back wrongly
 * leaves a wearer unable to trade one readout for another, and one let through puts the same reading on a
 * setup twice.
 */

import { describe, expect, test } from 'vitest';
import { IN_SPOT } from '../../../../paf/plugins/settings/app/plugins/pick-sheet/pick-sheet.ts';
import { ASSIGN_IT } from '../../../../paf/plugins/settings/app/plugins/plugin-view';
import { READOUT_NOTHING } from '../../models/readouts';
import type { RuntimeFace } from '../../models/doc.models';
import { loadOpening, openFace } from '../../testing/fixtures';
import { CATALOGUE, PICK_1, PICK_2, plugin, withSlots } from '../../testing/plugin-fixtures';
import { ON_SETUP, pickList } from './pick-list';

/** Setup 1 with the Garage readout in slot 1 and Complication 1's panel in slot 3. */
function placed(): RuntimeFace {
  const library = [plugin('p1', 'Garage', 1), { ...plugin('c1', 'Complication 1', 2), from: undefined, complication: 1, header: 'field' as const }, plugin('p2', 'Kettle')];

  return withSlots(openFace(loadOpening('clay-3.0.0')), library, 0, [PICK_1, 3, PICK_2, READOUT_NOTHING]);
}

/** The tiles for one slot, each as its title and the reason it is held back. */
function tilesAt(face: RuntimeFace, slot: number): { title: string; reason: string | undefined }[] {
  const list = pickList({ face, catalogue: CATALOGUE, written: { values: {}, refused: null, readings: 2, assignment: null }, readingsOf: () => 1 }, 0, { slot });

  return list.sections.flatMap((section) => section.rows).map((row) => ({ title: row.title, reason: row.reason }));
}

describe('pickList', () => {
  /** A slot showing a plugin readout trades it away, so its own tile says it is here now and the others stay open. */
  test('treats a slot holding a plugin readout as a swap', () => {
    const result = tilesAt(placed(), 0);

    expect(result).toEqual([
      { title: 'Complication 1', reason: ON_SETUP },
      { title: 'Complication 2', reason: undefined },
      { title: 'Complication 3', reason: ASSIGN_IT },
      { title: 'Complication 4', reason: ASSIGN_IT },
      { title: 'Complication 5', reason: ASSIGN_IT },
      { title: 'Garage', reason: IN_SPOT },
      { title: 'Kettle', reason: undefined },
    ]);
  });

  /** Into a slot showing one of Runtime's own readouts, a panel already on the setup would show twice. */
  test('holds back a panel already on the setup', () => {
    const result = tilesAt(placed(), 3).find((tile) => tile.title === 'Garage');

    expect(result).toEqual({ title: 'Garage', reason: ON_SETUP });
  });

  /**
   * An unassigned complication would put an empty readout in the slot, so its tile is greyed with where to assign
   * it. Leaving the tile out would have the sheet count four complications where the Pebble app shows five.
   */
  test('greys a complication with nothing picked and places nothing from it', () => {
    const result = pickList({ face: placed(), catalogue: CATALOGUE, written: { values: {}, refused: null, readings: 2, assignment: null }, readingsOf: () => 1 }, 0, { slot: 3 }).sections[0].rows[2];

    expect(result).toMatchObject({ title: 'Complication 3', line: 'Unassigned', tile: null, reason: ASSIGN_IT });
  });
});
