/**
 * Specs for plugin readouts in Runtime's part: putting one in a slot, taking it out, and sharing a setup that
 * shows one.
 *
 * A slot names its plugin readout by watch number, so what is worth pinning is that a panel gets a number no
 * other panel holds, that a deleted panel leaves no slot naming its number, and that a setup code leaving the
 * phone carries no number at all, since on another phone it would name someone else's panel.
 */

import { describe, expect, test } from 'vitest';
import { READOUT_NOTHING } from '../models/readouts';
import { ALREADY_ON, applyChange } from './apply';
import type { RuntimeChange, RuntimeFace } from '../models/doc.models';
import { loadOpening, openFace } from '../testing/fixtures';
import { PICK_1, PICK_2, PICK_3, plugin, withSlots } from '../testing/plugin-fixtures';
import { SETUP_RULES } from './setups';

/** The app's own save with all five setups full, with Garage on number 1 in Setup 1 and Kettle unplaced. */
function placed(): RuntimeFace {
  return withSlots(openFace(loadOpening('app-five-full')), [plugin('p1', 'Garage', 1), plugin('p2', 'Kettle')], 0, [PICK_1, 3, 22, 21]);
}

/** The part after one change. */
function after(face: RuntimeFace, change: RuntimeChange): RuntimeFace {
  return applyChange(face, change).face;
}

describe('placing a plugin readout', () => {
  /** Two panels on one number would show the same reading in both slots on the watch. */
  test('gives the panel the lowest number no other panel holds', () => {
    const face = after(placed(), { type: 'placePanel', setup: 1, slot: 0, tile: { kind: 'plugin', panel: 'p2' } });

    const result = [face.setups[1]?.look.slots[0], face.library.find((panel) => panel.id === 'p2')?.number];

    expect(result).toEqual([PICK_2, 2]);
  });

  /** A complication picked from the sheet with no panel yet has to make one, or the tap would do nothing. */
  test('makes a panel for a complication the library has none for', () => {
    const face = after(placed(), { type: 'placePanel', setup: 0, slot: 3, tile: { kind: 'complication', complication: 2, size: '1x2' } });

    const result = [face.setups[0]?.look.slots[3], face.library.find((panel) => panel.complication === 2)?.number];

    expect(result).toEqual([PICK_2, 2]);
  });

  /** A panel placed over a reading loses that reading, so the page names what came in and offers the old one back. */
  test('over a slot showing something names the panel that came in', () => {
    const result = applyChange(placed(), { type: 'placePanel', setup: 0, slot: 1, tile: { kind: 'plugin', panel: 'p2' } }).note;

    expect(result).toBe('Swapped in Kettle');
  });

  /** A slot on Nothing loses nothing, so a line would only repeat what the page's own watch shows. */
  test('into a slot on Nothing stays silent', () => {
    const result = applyChange(placed(), { type: 'placePanel', setup: 0, slot: 3, tile: { kind: 'plugin', panel: 'p2' } }).note;

    expect(result).toBeUndefined();
  });

  /** The same reading twice on one setup only wastes a slot, so the page turns it away and says why. */
  test('turns away a panel the setup already shows', () => {
    const face = placed();

    const result = applyChange(face, { type: 'placePanel', setup: 0, slot: 3, tile: { kind: 'plugin', panel: 'p1' } });

    expect([result.face === face, result.note]).toEqual([true, ALREADY_ON]);
  });

  /** Place on the Plugins tab picks the slot itself, so the line is the only place the wearer learns which one. */
  test('from the Plugins tab names the slot it landed in', () => {
    const result = applyChange(placed(), { type: 'addPanel', setup: 0, tile: { kind: 'plugin', panel: 'p2' }, note: 'Placed Kettle' }).note;

    expect(result).toBe('Placed Kettle in Slot 4 on Desktop 2000 Dark');
  });

  /** Trading a panel for itself in its own slot changes nothing, so it must take no undo step. */
  test('changes nothing for the panel already in that slot', () => {
    const face = placed();

    const result = applyChange(face, { type: 'placePanel', setup: 0, slot: 0, tile: { kind: 'plugin', panel: 'p1' } }).face;

    expect(result).toBe(face);
  });
});

describe('taking a plugin readout off', () => {
  /** A Remove on the Plugins tab leaves the slot free for the next panel placed from there. */
  test('puts its slot on Nothing', () => {
    const result = after(placed(), { type: 'takeOff', setup: 0, panel: 'p1' }).setups[0]?.look.slots;

    expect(result).toEqual([READOUT_NOTHING, 3, 22, 21]);
  });

  /** A slot still naming a deleted panel's number would show whichever panel takes that number next. */
  test('clears every slot of a deleted panel', () => {
    const both = withSlots(placed(), placed().library, 3, [0, PICK_1, 0, 0]);

    const face = after(both, { type: 'deletePanel', id: 'p1' });

    expect([face.setups[0]?.look.slots, face.setups[3]?.look.slots, face.library.map((panel) => panel.id)]).toEqual([
      [READOUT_NOTHING, 3, 22, 21],
      [0, READOUT_NOTHING, 0, 0],
      ['p2'],
    ]);
  });
});

describe('a shared setup code', () => {
  /** A number on another phone names that phone's panel, so a shared code puts the slot back to Default. */
  test('leaves its plugin readouts out', () => {
    const look = { desktop: 1, theme: 0, desktopTheme: 0, slots: [PICK_1, 3, PICK_3, 21] };

    const result = SETUP_RULES.exportCode?.(look);

    expect(result).toBe('1,0,0,0,3,0,21');
  });

  /** A pasted code from a phone that sends plugin readouts reads with those slots on Default. */
  test('reads a pasted code with its plugin readouts on Default', () => {
    const result = SETUP_RULES.readPasted('1,0,0,24,3,26,21');

    expect(result).toEqual({ desktop: 1, theme: 0, desktopTheme: 0, slots: [0, 3, 0, 21] });
  });
});
