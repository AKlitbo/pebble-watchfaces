/**
 * Specs for the readout sheet's Complications and Plugins tiles.
 *
 * The tiles come from the picker's shared builder, so what is Runtime's own is how a slot is offered to it: a slot
 * already holding a plugin readout is a swap, where the panel in it is about to go. A tile held back wrongly
 * leaves a wearer unable to trade one readout for another, and one let through puts the same reading on a
 * setup twice.
 */

import { describe, expect, test } from 'vitest';
import { IN_SPOT } from '../../../paf/plugins/settings/app/plugins/pick-sheet/pick-sheet.ts';
import { READOUT_NOTHING } from '../build/readouts';
import type { RuntimeFace } from '../model/doc';
import { loadOpening, openFace } from '../model/testing/fixtures';
import { CATALOGUE, PICK_1, PICK_2, plugin, withSlots } from '../model/testing/plugins';
import { ON_SETUP, pickChange, pickList } from './pick-list';
import type { SlotRow } from './pick-list';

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
      { title: 'Garage', reason: IN_SPOT },
      { title: 'Kettle', reason: undefined },
    ]);
  });

  /** Into a slot showing one of Runtime's own readouts, a panel already on the setup would show twice. */
  test('holds back a panel already on the setup', () => {
    const result = tilesAt(placed(), 3).find((tile) => tile.title === 'Garage');

    expect(result).toEqual({ title: 'Garage', reason: ON_SETUP });
  });

  /** An unassigned complication would put an empty readout in the slot, so it gets no tile. */
  test('offers no tile for a complication with nothing picked', () => {
    const result = tilesAt(placed(), 3).some((tile) => tile.title === 'Complication 3');

    expect(result).toBe(false);
  });
});

describe('pickChange', () => {
  /** A held back tile has no tile to place, so a tap on it must change nothing. */
  test('sends nothing for a tile held back', () => {
    const row = { key: 'p1', title: 'Garage', line: '', size: '1x2', tile: null, slot: 0 } as unknown as SlotRow;

    const result = pickChange({ slot: 0 }, 0, row);

    expect(result).toBeNull();
  });
});
