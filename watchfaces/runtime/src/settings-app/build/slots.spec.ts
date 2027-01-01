/**
 * Specs for the Build page's slots: a tap on a readout, Put Back, Swap With, and what each slot's button says.
 *
 * Every tap goes through the model on the open setup, so what is worth pinning is that each lands as one undo
 * step in the open setup alone, that a tap changing nothing takes no step, and that a slot on Default names the
 * reading the desktop really shows there. The file closes on the page's own watch, which shows the setup that
 * is open while the save holds the Day look.
 */

import { describe, expect, test } from 'vitest';
import { DEFAULT_LOOK } from '../model/look';
import type { RuntimeLook } from '../model/look';
import { READOUT_NOTHING } from './readouts';
import { defaultLine, openLook, pickChange, slotViews, swapChange } from './slots';
import { watchPicture } from '../data/pictures';
import { faceOf, run, savedOf, startStore } from './testing/store';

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

  /** A pick shows on the page's own watch, so a line for it would only repeat what the wearer sees. */
  test('leaves a readout picked into a slot silent', () => {
    const state = startStore('app-five-full');

    const result = run(state, { type: 'change', change: pickChange(0, 0, 9, 8) });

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

describe('slotViews', () => {
  /** A slot on Default shows the desktop's own readout, and the button has to name that reading, tagged Default. */
  test('names the desktop own readout for a slot on Default', () => {
    const result = slotViews(DESKTOP_95, [])[3];

    expect(result).toEqual({ slot: 3, pick: 0, shown: 4, name: 'Steps', short: 'Steps', isDefault: true });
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
