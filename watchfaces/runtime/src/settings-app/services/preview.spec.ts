/**
 * Specs for what the watch shows while the wearer edits a setup.
 *
 * The page sends a preview with every edit, the same values a save writes, and nothing in it says which setup
 * is open. The watch picks the job by its own clock and Quiet Time, as Gridlock's does. So at noon an edit to
 * the Day setup redraws the wrist, an edit to the Night setup changes only the Night code, which the watch keeps
 * for tonight, and an edit to a setup with no job reaches nothing the watch reads. What is worth pinning is
 * that the open setup never reaches the values, and which keys each edit moves.
 */

import { describe, expect, test } from 'vitest';
import { openAfter, reduceOpen, startOpen } from '../../../paf/plugins/settings/app/library/open-setup';
import type { OpenAction, OpenState } from '../../../paf/plugins/settings/app/library/open-setup';
import { writeDoc } from '../../../paf/plugins/settings/app/store/doc';
import { makeShellReducer, startShell } from '../../../paf/plugins/settings/app/store/shell';
import type { ShellState, Toast } from '../../../paf/plugins/settings/app/store/shell';
import { applyChange } from './apply';
import { SETUP_COUNT } from './codec';
import type { RuntimeChange, RuntimeFace } from '../models/doc.models';
import { runtimeModel } from './runtime-model';
import { loadOpening, openFace } from '../testing/fixtures';

type State = ShellState<RuntimeFace, RuntimeChange> & OpenState;

/** The app's own save: Day on Setup 1, Night on Setup 2, Quiet Time on Setup 3, and two setups with no job. */
function everyday(): RuntimeFace {
  return openFace(loadOpening('app-five-full'));
}

/** The keys whose values differ between two parts' saves, in alphabetical order. */
function keysMoved(before: RuntimeFace, change: RuntimeChange): string[] {
  const model = runtimeModel();
  const one = writeDoc(model, { settings: {}, face: before }).values;
  const other = writeDoc(model, { settings: {}, face: applyChange(before, change).face }).values;

  return Object.keys(other)
    .filter((key) => one[key] !== other[key])
    .sort();
}

describe('opening a setup', () => {
  /** The page sends a preview only for a new Doc, so opening the Night setup must leave the Doc as it was. */
  test('leaves the Doc as it was, so nothing is sent', () => {
    const reduce = makeShellReducer<RuntimeFace, RuntimeChange, Toast<RuntimeChange>, State, OpenAction>(runtimeModel(), {
      reduce: (state, action) => reduceOpen(state, action, SETUP_COUNT),
      after: openAfter,
    });
    const face = everyday();
    const state: State = { ...startShell<RuntimeFace, RuntimeChange, Toast<RuntimeChange>>({ settings: {}, face }), ...startOpen(face) };

    const result = reduce(state, { type: 'openSetup', setup: 1 });

    expect([result.open, result.history.now]).toEqual([1, state.history.now]);
  });
});

describe('an edit', () => {
  /** An edit to the Day setup is what the wrist shows at noon, so it has to reach the ordinary keys. */
  test('to the Day setup moves the ordinary keys and the library', () => {
    const result = keysMoved(everyday(), { type: 'slot', setup: 0, slot: 1, pick: 4 });

    expect(result).toEqual(['APPEARANCE_SETUPS', 'APPEARANCE_SLOT_2']);
  });

  /** Editing the Night setup at noon must leave the day look alone, or the wrist swaps to tonight's look at lunch. */
  test('to the Night setup moves only the Night code and the library', () => {
    const result = keysMoved(everyday(), { type: 'desktop', setup: 1, desktop: 0 });

    expect(result).toEqual(['APPEARANCE_NIGHT_SETUP', 'APPEARANCE_SETUPS']);
  });

  /** The Quiet Time setup shows only while Quiet Time is on, so an edit to it must not reach any other job. */
  test('to the Quiet Time setup moves only the Quiet Time code and the library', () => {
    const result = keysMoved(everyday(), { type: 'theme', setup: 2, theme: 1 });

    expect(result).toEqual(['APPEARANCE_QUIET_SETUP', 'APPEARANCE_SETUPS']);
  });

  /** A setup with no job never reaches the watch, so an edit to it moves only the library the phone keeps. */
  test('to a setup with no job moves only the library', () => {
    const result = keysMoved(everyday(), { type: 'slot', setup: 3, slot: 0, pick: 9 });

    expect(result).toEqual(['APPEARANCE_SETUPS']);
  });

  /** A setup doing Day and Night is worn at both, so an edit to it has to reach both. */
  test('to a setup doing Day and Night moves the ordinary keys and the Night code', () => {
    const face = applyChange(everyday(), { type: 'role', role: 'night', setup: 0 }).face;

    const result = keysMoved(face, { type: 'desktopTheme', setup: 0, desktopTheme: 3 });

    expect(result).toEqual(['APPEARANCE_DESKTOP_THEME', 'APPEARANCE_NIGHT_SETUP', 'APPEARANCE_SETUPS']);
  });
});
