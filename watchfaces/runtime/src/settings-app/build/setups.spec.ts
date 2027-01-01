/**
 * Specs for the Setups sheet and pill: each control in the library sheet's view, run through the store.
 *
 * The sheet is the framework's, so what is Runtime's own is the view: which change each control makes on the
 * open setup, the starters, and the setup code it shares. Each control that changes the part has to be one
 * undo step.
 */

import { describe, expect, test } from 'vitest';
import { ROLE_NONE } from '../../../paf/plugins/settings/app/library/role-library';
import type { RuntimeChange } from '../model/doc';
import { NOT_A_CODE, SETUP_EXPORT_SHEET, copyName, pillLabel, readImport, setupsView } from './setups';
import { faceOf, recorder, run, startStore } from './testing/store';
import type { BuildAction, BuildState } from './testing/store';

/** The sheet's view over the store, and what each of its controls sent. */
function viewOf(state: BuildState) {
  const heard = recorder();

  return { heard: heard.heard, view: setupsView({ face: faceOf(state), open: state.open, change: heard.change, dispatch: heard.dispatch }) };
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
});

describe('Clear', () => {
  /** The watch always wears a Day setup, so a Clear that reached the Day setup anyway must take no step. */
  test('on the Day setup changes nothing', () => {
    const state = startStore('app-five-full');
    const { heard, view } = viewOf(state);

    view.clear();
    const result = after(state, heard);

    expect([faceOf(result), result.history.past.length]).toEqual([faceOf(state), 0]);
  });

  /** Clearing the Night setup has to take the job with it, or the watch would wear an empty setup tonight. */
  test('empties the Night setup and takes the Night job off it', () => {
    const state = run(startStore('app-five-full'), { type: 'openSetup', setup: 1 });
    const { heard, view } = viewOf(state);

    view.clear();
    const face = faceOf(after(state, heard));

    expect([face.setups[1], face.night]).toEqual([null, ROLE_NONE]);
  });
});

describe('Use For', () => {
  /** Giving Night to the open setup is what makes the watch wear it at night, so it has to land as one step. */
  test('gives the Night job to the open setup as one undo step', () => {
    const state = run(startStore('app-five-full'), { type: 'openSetup', setup: 4 });
    const { heard, view } = viewOf(state);

    view.setRole('night', 4);
    const result = after(state, heard);

    expect([faceOf(result).night, result.history.past.length]).toEqual([4, 1]);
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
    const read = readImport(faceOf(state), state.open, ' 4,0,3,1,1,1,1 ');

    const result = faceOf(run(state, { type: 'change', change: read.change as RuntimeChange })).setups[3]?.look;

    expect(result).toEqual({ desktop: 4, theme: 0, desktopTheme: 3, slots: [1, 1, 1, 1] });
  });

  /** A paste that is not a code has to say so rather than leave the wearer guessing. */
  test('says a text that is not a code is not one', () => {
    const state = startStore('app-five-full');

    const result = readImport(faceOf(state), state.open, '4,0,9,1,1,1,1');

    expect(result).toEqual({ change: null, words: NOT_A_CODE });
  });
});

describe('copyName', () => {
  /** The pill's short name would leave two unnamed setups on one desktop reading the same on the Copy button. */
  test('names an unnamed setup by its desktop and look, and a named one by its name', () => {
    const face = faceOf(startStore('app-five-full'));

    const result = [copyName(face, 0), copyName(face, 1)];

    expect(result).toEqual(['Desktop 2000 Dark', 'Bedside']);
  });
});

describe('the pill and the name box', () => {
  /**
   * A setup with no name goes by its desktop's short name, which fits the pill on a 360 px phone, and the look
   * it wears follows its jobs on the line under it, so the pill still says which of the desktop's looks it is.
   */
  test('names an unnamed setup by its desktop, with its jobs and then its look', () => {
    const result = pillLabel(faceOf(startStore('app-five-full')), 0);

    expect(result).toEqual({ name: 'Desktop 2000', roles: 'Day, Dark' });
  });

  /** A spare setup has no jobs, so its line shows the look alone rather than nothing. */
  test('shows a spare setup’s look on its own', () => {
    const result = pillLabel(faceOf(startStore('app-five-full')), 3);

    expect(result).toEqual({ name: 'Desktop 95', roles: 'Classic' });
  });

  /** The Name box shows the desktop's name while the wearer has given none, so it never reads Setup 1 over a real look. */
  test('shows the desktop name in the empty name box', () => {
    const result = viewOf(startStore('app-five-full')).view;

    expect([result.name, result.placeholder]).toEqual(['', 'Desktop 2000']);
  });
});
