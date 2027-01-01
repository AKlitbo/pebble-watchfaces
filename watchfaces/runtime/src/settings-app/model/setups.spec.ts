/**
 * Specs for Runtime's setups as the settings plugin's Setups sheet and pill draw them, run through the store.
 *
 * The sheet and its rules are the framework's, so what is Runtime's own is the rules it hands over: the
 * starters, the setup code it shares and reads back, and the names a setup goes by. A change the sheet makes
 * has to reach Runtime's model as one undo step.
 */

import { describe, expect, test } from 'vitest';
import { SETUP_EXPORT_SHEET, pillWords, readSetupImport, setupsView } from '../../../paf/plugins/settings/app/library/setups';
import type { RuntimeChange } from './doc';
import { faceOf, recorder, run, startStore } from '../build/testing/store';
import type { BuildAction, BuildState } from '../build/testing/store';
import { SETUP_RULES } from './setups';

/** The sheet's view over the store, and what each of its controls sent. */
function viewOf(state: BuildState) {
  const heard = recorder();

  return { heard: heard.heard, view: setupsView(SETUP_RULES, { face: faceOf(state), open: state.open, change: heard.change, dispatch: heard.dispatch }) };
}

/** Runs what a control sent through the store. */
function after(state: BuildState, heard: BuildAction[]): BuildState {
  return run(state, ...heard);
}

describe('Start Fresh', () => {
  /** A starter fills the open setup with its desktop and every slot on Default, as one step the toast can undo. */
  test('fills an empty setup with its desktop and every slot on Default as one undo step', () => {
    const state = run(startStore('fresh'), { type: 'openSetup', setup: 2 });
    const { heard, view } = viewOf(state);

    view.start('netbeans');
    const result = after(state, heard);

    expect([faceOf(result).setups[2], result.history.past.length]).toEqual([{ name: '', look: { desktop: 5, theme: 0, desktopTheme: 0, slots: [0, 0, 0, 0] } }, 1]);
  });
});

describe('Copy', () => {
  /** Copy from offers the Day setup to an empty one, and has to bring its whole look across. */
  test('copies the Day setup look onto the open setup', () => {
    const state = run(startStore('app-five-full'), { type: 'openSetup', setup: 3 });
    const { heard, view } = viewOf(state);

    view.copy();
    const result = faceOf(after(state, heard)).setups[3]?.look;

    expect(result).toEqual({ desktop: 2, theme: 4, desktopTheme: 2, slots: [8, 3, 22, 21] });
  });

  /** The pill's short name would leave two unnamed setups on one desktop reading the same on the Copy button. */
  test('names an unnamed setup by its desktop and look', () => {
    const result = viewOf(run(startStore('app-five-full'), { type: 'openSetup', setup: 3 })).view.copyName;

    expect(result).toBe('Desktop 2000 Dark');
  });
});

describe('sharing', () => {
  /** The export hands over the open setup's code, which a paste on another phone reads back whole. */
  test('exports the open setup as its setup code', () => {
    const { heard, view } = viewOf(run(startStore('app-five-full'), { type: 'openSetup', setup: 4 }));

    view.exportEntry();

    expect(heard).toEqual([{ type: 'sheet', sheet: SETUP_EXPORT_SHEET, exportText: '5,0,3,13,14,9,18', back: 'setups' }]);
  });

  /** A pasted code replaces the open setup, as one step its toast can undo. */
  test('imports a pasted code onto the open setup', () => {
    const state = run(startStore('app-five-full'), { type: 'openSetup', setup: 3 });
    const read = readSetupImport(SETUP_RULES, faceOf(state), state.open, ' 4,0,3,1,1,1,1 ');

    const result = faceOf(run(state, { type: 'change', change: read.change as RuntimeChange })).setups[3]?.look;

    expect(result).toEqual({ desktop: 4, theme: 0, desktopTheme: 3, slots: [1, 1, 1, 1] });
  });

  /** A paste that is not a code has to say so rather than leave the wearer guessing. */
  test('says a text that is not a code is not one', () => {
    const state = startStore('app-five-full');

    const result = readSetupImport(SETUP_RULES, faceOf(state), state.open, '4,0,9,1,1,1,1');

    expect(result).toEqual({ change: null, words: 'The text is not a setup code exported from Runtime.' });
  });
});

describe('the pill and the name box', () => {
  /**
   * A setup with no name goes by its desktop's short name, which fits the pill on a 360 px phone, and the look
   * it wears follows its jobs on the line under it, so the pill still says which of the desktop's looks it is.
   */
  test('names an unnamed setup by its desktop, with its jobs and then its look', () => {
    const result = pillWords(SETUP_RULES, faceOf(startStore('app-five-full')), 0);

    expect(result).toEqual({ name: 'Desktop 2000', roles: 'Day, Dark' });
  });

  /** A spare setup has no jobs, so its line shows the look alone rather than nothing. */
  test('shows a spare setup’s look on its own', () => {
    const result = pillWords(SETUP_RULES, faceOf(startStore('app-five-full')), 3);

    expect(result).toEqual({ name: 'Desktop 95', roles: 'Classic' });
  });

  /** The Name box shows the desktop's name while the wearer has given none, so it never reads Setup 1 over a real look. */
  test('shows the desktop name in the empty name box', () => {
    const result = viewOf(startStore('app-five-full')).view;

    expect([result.name, result.placeholder]).toEqual(['', 'Desktop 2000']);
  });
});
