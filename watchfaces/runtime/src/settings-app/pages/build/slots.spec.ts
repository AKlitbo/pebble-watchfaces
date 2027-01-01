/**
 * Specs for the Build page's slots: a tap on a readout, Put Back, Swap With, a swap from a tile already in
 * another slot, and what each slot's button says.
 *
 * Every tap goes through the model on the open setup, so what is worth pinning is that each lands as one undo
 * step in the open setup alone, that a tap changing nothing takes no step, and that a slot on Default names the
 * reading the desktop really shows there. The file closes on the page's own watch, which shows the setup that
 * is open while the save holds the Day look.
 */

import { describe, expect, test } from 'vitest';
import { DEFAULT_LOOK } from '../../models/runtime-look';
import type { RuntimeLook } from '../../models/runtime-look';
import { READOUT_NOTHING } from '../../models/readouts';
import { defaultLine, openLook, pickChange, slotCard, slotShowing, slotViews, swapChange, swapLine } from './slots';
import { watchPicture } from '../../models/pictures';
import { CATALOGUE, PICK_1, PICK_2, plugin } from '../../testing/plugin-fixtures';
import { faceOf, run, savedOf, startStore } from '../../testing/store';

/** Desktop 95 in Classic with every slot on Default. */
const DESKTOP_95: RuntimeLook = { ...DEFAULT_LOOK, desktop: 1, slots: [0, 0, 0, 0] };

describe('a tap on a readout', () => {
  /** A pick that took no undo step could not be taken back, and one that took two would need two Undos. */
  test('puts it in the slot as one undo step', () => {
    const state = startStore('fresh');

    const result = run(state, { type: 'change', change: pickChange(0, 1, 7) });

    expect([faceOf(result).setups[0]?.look.slots, result.history.past.length]).toEqual([[0, 7, 0, 0], 1]);
  });

  /** Tapping what the slot already shows must not leave an Undo that does nothing. */
  test('on what the slot already shows takes no undo step', () => {
    const state = startStore('app-five-full');

    const result = run(state, { type: 'change', change: pickChange(0, 0, 8) });

    expect(result.history.past.length).toBe(0);
  });

  /** An edit lands in the setup open in the page, so the Day setup must not change while Setup 4 is open. */
  test('lands in the open setup and leaves the others as they were', () => {
    const state = run(startStore('app-five-full'), { type: 'openSetup', setup: 3 });
    const day = faceOf(state).setups[0];

    const result = run(state, { type: 'change', change: pickChange(state.open, 2, 16) });

    expect([faceOf(result).setups[3]?.look.slots, faceOf(result).setups[0] === day]).toEqual([[1, 2, 16, 4], true]);
  });
});

describe('Put Back', () => {
  /** Default has to go back to 0, the pick the watch reads as the desktop's own readout, not to that readout's id. */
  test('puts a slot back on Default', () => {
    const state = startStore('app-five-full');

    const result = run(state, { type: 'change', change: pickChange(0, 0, 0) });

    expect([faceOf(result).setups[0]?.look.slots, result.history.past.length]).toEqual([[0, 3, 22, 21], 1]);
  });

  /** Nothing takes a readout off the watch, so the page has to say what went and offer it back. */
  test('on Nothing names the readout it took out, with Undo', () => {
    const state = startStore('app-five-full');

    const result = run(state, { type: 'change', change: pickChange(0, 0, READOUT_NOTHING, 8) });

    expect(result.toast).toEqual({ text: 'Removed Wind', undo: true });
  });
});

describe('a pick over what a slot shows', () => {
  /** A reading that takes another's place loses the old one, so the page has to say so and offer it back, as Swap Panel does on every face. */
  test('names the reading that came in, with Undo', () => {
    const state = startStore('app-five-full');

    const result = run(state, { type: 'change', change: pickChange(0, 0, 9, 8) });

    expect(result.toast).toEqual({ text: 'Swapped in UV Index', undo: true });
  });

  /** A slot on Nothing loses nothing, so a line would only repeat what the page's own watch shows. */
  test('stays silent into a slot on Nothing', () => {
    const state = startStore('app-five-full');

    const result = run(state, { type: 'change', change: pickChange(0, 3, 9, READOUT_NOTHING) });

    expect(result.toast).toBeNull();
  });

  /** Picking the reading a slot on Default already shows draws the same slot, so a line would name a change the wearer cannot see. */
  test('stays silent for the reading a slot on Default already shows', () => {
    const state = startStore('fresh');

    const result = run(state, { type: 'change', change: pickChange(0, 0, 1, 1) });

    expect([faceOf(result).setups[0]?.look.slots[0], result.toast]).toEqual([1, null]);
  });

  /** Default puts the desktop's own readout back, and stays silent as Swap With does. */
  test('stays silent for Default', () => {
    const state = startStore('app-five-full');

    const result = run(state, { type: 'change', change: pickChange(0, 0, 0, 8) });

    expect(result.toast).toBeNull();
  });
});

describe('Swap With', () => {
  /** A swap is the only way to move a pick, so both slots have to trade in one step. */
  test('trades two picked slots as one undo step', () => {
    const state = startStore('app-five-full');
    const views = slotViews(faceOf(state).setups[0]?.look as RuntimeLook, []);

    const result = run(state, { type: 'change', change: swapChange(0, views[0], views[1]) });

    expect([faceOf(result).setups[0]?.look.slots, result.history.past.length]).toEqual([[3, 8, 22, 21], 1]);
  });

  /**
   * Two slots on Default show different readouts, so a swap has to trade those. Trading the two Defaults would
   * change nothing, and the button promised Heart Rate in slot 1.
   */
  test('trades what two slots on Default show', () => {
    const state = startStore('fresh');
    const views = slotViews(faceOf(state).setups[0]?.look as RuntimeLook, []);

    const result = run(state, { type: 'change', change: swapChange(0, views[0], views[1]) });

    expect(faceOf(result).setups[0]?.look.slots).toEqual([3, 1, 0, 0]);
  });

  /** A slot on Default hands over the desktop's own readout, or the other slot would show its own Default instead. */
  test('hands over what a slot on Default shows to a picked slot', () => {
    const state = run(startStore('fresh'), { type: 'change', change: pickChange(0, 2, 4) });
    const views = slotViews(faceOf(state).setups[0]?.look as RuntimeLook, []);

    const result = run(state, { type: 'change', change: swapChange(0, views[0], views[2]) });

    expect(faceOf(result).setups[0]?.look.slots).toEqual([4, 0, 1, 0]);
  });

  /**
   * Steps is slot 4's Default on every desktop, and a watch saved before the slots shows a distance there in
   * place of the steps. Swapping it away and back has to leave slot 4 on Default, or the distance is gone.
   */
  test('puts Steps back on Default when it lands where every desktop shows it', () => {
    const state = startStore('fresh');
    const first = slotViews(faceOf(state).setups[0]?.look as RuntimeLook, []);
    const swapped = run(state, { type: 'change', change: swapChange(0, first[0], first[3]) });
    const again = slotViews(faceOf(swapped).setups[0]?.look as RuntimeLook, []);

    const result = run(swapped, { type: 'change', change: swapChange(0, again[0], again[3]) });

    expect([faceOf(swapped).setups[0]?.look.slots, faceOf(result).setups[0]?.look.slots]).toEqual([
      [4, 0, 0, 1],
      [1, 0, 0, 0],
    ]);
  });

  /** Two slots showing the same readout swap to the same look, so the swap must not leave an Undo that does nothing. */
  test('of two slots showing the same readout takes no undo step', () => {
    const state = run(startStore('fresh'), { type: 'change', change: pickChange(0, 2, 1) });
    const views = slotViews(faceOf(state).setups[0]?.look as RuntimeLook, []);

    const result = run(state, { type: 'change', change: swapChange(0, views[0], views[2]) });

    expect(result.history.past.length).toBe(1);
  });
});

describe('a swap from a tile', () => {
  /** A tile only shows ✓ On, so the toast is the one place the wearer learns where each readout went. */
  test('names both slots, with Undo', () => {
    const state = startStore('app-five-full');
    const views = slotViews(faceOf(state).setups[0]?.look as RuntimeLook, []);

    const result = run(state, { type: 'change', change: swapChange(0, views[1], views[0], swapLine(views[1], views[0])) });

    expect(result.toast).toEqual({ text: 'Moved Wind from Slot 1 to Slot 2, and Heart Rate to Slot 1', undo: true });
  });

  /** A slot on Nothing hands over nothing, so the line would only name an empty slot. */
  test('leaves out what a slot on Nothing hands over', () => {
    const views = slotViews(faceOf(startStore('app-five-full')).setups[0]?.look as RuntimeLook, []);

    const result = swapLine(views[3], views[0]);

    expect(result).toBe('Moved Wind from Slot 1 to Slot 4');
  });
});

describe('slotShowing', () => {
  /** Complication 2 in slot 2, and a panel reading the made up plugin in slot 3. */
  const library = [plugin('c2', 'Complication 2', 2, { complication: 2 }), plugin('p1', 'Garage', 1)];
  const views = slotViews({ ...DESKTOP_95, slots: [0, PICK_2, PICK_1, 0] }, library);

  /** The sheet's tile draws a complication's stand in, which need not be the panel in the slot, so the number has to match. */
  test('finds a complication by its number', () => {
    const result = slotShowing(views, plugin('other', 'Complication 2', undefined, { complication: 2 }), 0);

    expect(result).toBe(1);
  });

  /** A tile for a panel in no other slot must not swap anything. */
  test('finds no slot for a panel only in this one', () => {
    const result = slotShowing(views, library[1], 2);

    expect(result).toBe(-1);
  });
});

describe('slotViews', () => {
  /** A slot on Default shows the desktop's own readout, and the button has to name that reading, tagged Default. */
  test('names the desktop own readout for a slot on Default', () => {
    const result = slotViews(DESKTOP_95, [])[3];

    expect(result).toEqual({ slot: 3, pick: 0, shown: 4, name: 'Steps', short: 'Steps', isDefault: true });
  });

  /** Every complication's name starts the same, so a cut name would leave Swap With's buttons all reading alike. */
  test('calls a complication by its number on a narrow button', () => {
    const result = slotViews({ ...DESKTOP_95, slots: [PICK_2, 0, 0, 0] }, [plugin('c2', 'Complication 2', 2, { complication: 2 })])[0].short;

    expect(result).toBe('Comp 2');
  });
});

describe('slotCard', () => {
  /** Complication 1 in slot 1 and Complication 2 in slot 2. */
  const library = [plugin('c1', 'Complication 1', 1, { complication: 1 }), plugin('c2', 'Complication 2', 2, { complication: 2 })];
  const views = slotViews({ ...DESKTOP_95, slots: [PICK_1, PICK_2, 0, 0] }, library);

  /** Two complications cut to Complicatio... at 360 px read alike, so each goes by its number with its reading under it. */
  test('calls a complication by its number over its reading', () => {
    const result = [slotCard(views[0], CATALOGUE), slotCard(views[1], CATALOGUE)];

    expect(result).toEqual([
      { name: 'Comp 1', line: '21 C' },
      { name: 'Comp 2', line: '74%' },
    ]);
  });

  /** A complication with nothing assigned would show a blank line, so it says Unassigned as the Plugins page does. */
  test('says Unassigned under a complication with nothing assigned', () => {
    const unassigned = slotViews({ ...DESKTOP_95, slots: [PICK_1, 0, 0, 0] }, [plugin('c3', 'Complication 3', 1, { complication: 3 })]);

    const result = slotCard(unassigned[0], CATALOGUE);

    expect(result).toEqual({ name: 'Comp 3', line: 'Unassigned' });
  });

  /** Only a slot on Default is tagged, so a built in readout picked on purpose has no line. */
  test('tags a slot on Default and leaves a picked readout bare', () => {
    const picked = slotViews({ ...DESKTOP_95, slots: [0, 0, 0, 7] }, []);

    const result = [slotCard(picked[0], CATALOGUE).line, slotCard(picked[3], CATALOGUE).line];

    expect(result).toEqual(['Default', null]);
  });
});

describe('defaultLine', () => {
  /** The line under Put Back says what Default brings back here, which differs by desktop and slot. */
  test('says what Default shows in the slot on the desktop', () => {
    const result = defaultLine(DESKTOP_95, 0);

    expect(result).toBe('Default shows Temperature here, as Desktop 95 does.');
  });
});

describe('the preview rule', () => {
  /** The page's watch shows the open setup, never the Day look the save writes, so the wearer sees what they edit. */
  test('the page watch shows the open setup while the save holds the Day look', () => {
    const state = run(startStore('app-five-full'), { type: 'openSetup', setup: 1 });

    const result = [watchPicture(openLook(faceOf(state), state.open) as RuntimeLook), savedOf(state).APPEARANCE_DESKTOP];

    expect(result).toEqual(['watch/dos-terminal.png', '2']);
  });
});
