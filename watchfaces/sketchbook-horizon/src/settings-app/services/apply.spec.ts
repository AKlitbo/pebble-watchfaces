/**
 * Specs for the changes to Sketchbook Horizon's part.
 *
 * Each change lands in the setup it names and leaves every other setup as the same object, which is how an undo
 * finds the setup it changed. A change that changes nothing gives the same part back, so it takes no undo step. The
 * Shuffle card is the one worth pinning hardest, since a setup on Shuffle keeps its palette and picking a palette
 * takes it off again.
 */

import { describe, expect, test } from 'vitest';
import { applyChange } from './apply';
import type { HorizonChange, HorizonFace } from '../models/doc.models';
import { DEFAULT_LOOK } from '../models/horizon-look';
import { SpotPick } from '../models/spots';

/** Ridgeline in Blueprint on Setup 1 and Giza on Setup 2. */
const FACE: HorizonFace = {
  setups: [{ name: '', look: { ...DEFAULT_LOOK, palette: 3 } }, { name: 'Calm', look: { ...DEFAULT_LOOK, scene: 5 } }, null, null, null],
  day: 0,
  night: 1,
  quiet: -1,
};

/** The look of one setup after a change. */
function lookAfter(change: HorizonChange, setup: number = 0) {
  return applyChange(FACE, change).face.setups[setup]?.look;
}

describe('applyChange', () => {
  /** A change lands in the setup it names, keeps its name, and leaves the other setup as the same object. */
  test('changes only the setup it names', () => {
    const result = applyChange(FACE, { type: 'scene', setup: 1, scene: 9 }).face;

    expect([result.setups[1], result.setups[0] === FACE.setups[0]]).toEqual([{ name: 'Calm', look: { ...DEFAULT_LOOK, scene: 9 } }, true]);
  });

  /** Shuffle keeps the palette it had, so a Night setup that shuffles still knows its calm palette. */
  test('puts a setup on Shuffle with its palette kept', () => {
    const result = lookAfter({ type: 'shuffle', setup: 0 });

    expect([result?.shuffle, result?.palette]).toEqual([true, 3]);
  });

  /** A tap on the palette a shuffling setup keeps has to take it off Shuffle, or the card would do nothing. */
  test('takes a setup off Shuffle when its own palette is picked again', () => {
    const shuffled = applyChange(FACE, { type: 'shuffle', setup: 0 }).face;

    const result = applyChange(shuffled, { type: 'palette', setup: 0, palette: 3 }).face.setups[0]?.look;

    expect([result?.shuffle, result?.palette]).toEqual([false, 3]);
  });

  /** A pick lands on its own spot and leaves the other two alone. */
  test('sets one spot', () => {
    const result = lookAfter({ type: 'spot', setup: 0, spot: 1, pick: SpotPick.Complication3 })?.spots;

    expect(result).toEqual([SpotPick.Temperature, SpotPick.Complication3, SpotPick.Steps]);
  });

  /** The same part back means no undo step for a pick the setup already holds. */
  test.each<HorizonChange>([
    { type: 'scene', setup: 0, scene: 0 },
    { type: 'palette', setup: 0, palette: 3 },
    { type: 'layout', setup: 0, layout: 0 },
    { type: 'quickView', setup: 0, quickView: 0 },
    { type: 'spot', setup: 0, spot: 2, pick: SpotPick.Steps },
  ])('gives the same part back for $type the setup already holds', (change) => {
    const result = applyChange(FACE, change).face;

    expect(result).toBe(FACE);
  });

  /** A value past the watch's lists would save a code the watch refuses whole, and an empty setup has no look to change. */
  test.each<HorizonChange>([
    { type: 'scene', setup: 0, scene: 11 },
    { type: 'palette', setup: 0, palette: 8 },
    { type: 'layout', setup: 0, layout: 3 },
    { type: 'quickView', setup: 0, quickView: 2 },
    { type: 'spot', setup: 0, spot: 3, pick: SpotPick.Steps },
    { type: 'scene', setup: 2, scene: 4 },
  ])('turns away $type past the list or on an empty setup', (change) => {
    const result = applyChange(FACE, change).face;

    expect(result).toBe(FACE);
  });
});
