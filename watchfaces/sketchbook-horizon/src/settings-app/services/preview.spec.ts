/**
 * Specs for what the watch shows while the wearer edits a setup.
 *
 * The page sends a preview with every edit, the same values a save writes, and nothing in it says which setup is
 * open. The watch picks the job by its own clock and Quiet Time. So at noon an edit to the Day setup redraws the
 * wrist, an edit to the Night setup changes only the Night code, which the watch keeps for tonight, and an edit to a
 * setup with no job reaches nothing the watch reads. What is worth pinning is that the open setup never reaches the
 * values, and which keys each edit moves.
 */

import { describe, expect, test } from 'vitest';
import { writeDoc } from '../../../paf/plugins/settings/app/store/doc';
import { MODEL, reduce, startState } from '../face';
import type { HorizonAction } from '../face';
import type { HorizonChange, HorizonFace } from '../models/doc.models';
import { DEFAULT_LOOK } from '../models/horizon-look';
import { SpotPick } from '../models/spots';
import { applyChange } from './apply';

/** Day on Setup 1, Night on Setup 2, Quiet Time on Setup 3, and two setups with no job. */
function everyday(): HorizonFace {
  return {
    setups: [
      { name: '', look: { ...DEFAULT_LOOK } },
      { name: '', look: { ...DEFAULT_LOOK, palette: 3, layout: 2 } },
      { name: '', look: { ...DEFAULT_LOOK, palette: 5 } },
      { name: '', look: { ...DEFAULT_LOOK, scene: 4 } },
      null,
    ],
    day: 0,
    night: 1,
    quiet: 2,
  };
}

/** The keys whose values differ between two parts' saves, in alphabetical order. */
function keysMoved(before: HorizonFace, change: HorizonChange): string[] {
  const one = writeDoc(MODEL, { settings: {}, face: before }).values;
  const other = writeDoc(MODEL, { settings: {}, face: applyChange(before, change).face }).values;

  return Object.keys(other)
    .filter((key) => one[key] !== other[key])
    .sort();
}

describe('opening a setup', () => {
  /** The page sends a preview only for a new Doc, so opening the Night setup must leave the Doc as it was. */
  test('leaves the Doc as it was, so nothing is sent', () => {
    const state = startState({ settings: {}, face: everyday() }, null);

    const result = reduce(state, { type: 'openSetup', setup: 1 } as HorizonAction);

    expect([result.open, result.history.now]).toEqual([1, state.history.now]);
  });
});

describe('an edit', () => {
  /** An edit to the Day setup is what the wrist shows at noon, so it has to reach the ordinary keys. */
  test('to the Day setup moves the ordinary keys and the library', () => {
    const result = keysMoved(everyday(), { type: 'spot', setup: 0, spot: 1, pick: SpotPick.Complication1 });

    expect(result).toEqual(['APPEARANCE_SETUPS', 'STATS_SPOT_2']);
  });

  /** Shuffle on the Day setup is Palette Mode to the watch, so it has to go out there. */
  test('putting the Day setup on Shuffle moves Palette Mode', () => {
    const result = keysMoved(everyday(), { type: 'shuffle', setup: 0 });

    expect(result).toEqual(['APPEARANCE_PALETTE_MODE', 'APPEARANCE_SETUPS']);
  });

  /** Editing the Night setup at noon must leave the day look alone, or the wrist swaps to tonight's look at lunch. */
  test('to the Night setup moves only the Night code and the library', () => {
    const result = keysMoved(everyday(), { type: 'scene', setup: 1, scene: 8 });

    expect(result).toEqual(['APPEARANCE_NIGHT_SETUP', 'APPEARANCE_SETUPS']);
  });

  /** The Quiet Time setup shows only while Quiet Time is on, so an edit to it must not reach any other job. */
  test('to the Quiet Time setup moves only the Quiet Time code and the library', () => {
    const result = keysMoved(everyday(), { type: 'quickView', setup: 2, quickView: 1 });

    expect(result).toEqual(['APPEARANCE_QUIET_SETUP', 'APPEARANCE_SETUPS']);
  });

  /** A setup with no job never reaches the watch, so an edit to it moves only the library the phone keeps. */
  test('to a setup with no job moves only the library', () => {
    const result = keysMoved(everyday(), { type: 'palette', setup: 3, palette: 7 });

    expect(result).toEqual(['APPEARANCE_SETUPS']);
  });
});
