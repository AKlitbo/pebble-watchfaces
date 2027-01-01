/**
 * Specs for Sketchbook Horizon's setups as the settings plugin's Setups sheet and pill draw them.
 *
 * The sheet and its rules are the framework's, so what is the face's own is the rules it hands over: the starters,
 * the names a setup goes by, and the code it shares. A change the sheet makes has to reach the model as one undo step.
 */

import { describe, expect, test } from 'vitest';
import { SETUP_EXPORT_SHEET, pillWords, readSetupImport, setupsView } from '../../../paf/plugins/settings/app/library/setups';
import { reduce, startState } from '../face';
import type { HorizonAction, HorizonState } from '../face';
import type { HorizonChange, HorizonFace } from '../models/doc.models';
import { DEFAULT_LOOK } from '../models/horizon-look';
import { SpotPick } from '../models/spots';
import { SETUP_RULES } from './setups';

type Action = Parameters<typeof reduce>[1];

/** A part with Ridgeline in Blueprint on Day, Giza on Shuffle on Night, and three empty setups. */
function twoSetups(): HorizonFace {
  return {
    setups: [
      { name: '', look: { ...DEFAULT_LOOK, palette: 3 } },
      { name: '', look: { ...DEFAULT_LOOK, scene: 5, shuffle: true, spots: [SpotPick.Complication2, SpotPick.Nothing, SpotPick.Steps] } },
      null,
      null,
      null,
    ],
    day: 0,
    night: 1,
    quiet: -1,
  };
}

/** The store as the page opens on a part, with the setup given open. */
function storeOn(face: HorizonFace, open: number): HorizonState {
  return reduce(startState({ settings: {}, face }, null), { type: 'openSetup', setup: open } as HorizonAction);
}

/** The sheet's view over the store, and what each of its controls sent. */
function viewOf(state: HorizonState) {
  const heard: Action[] = [];
  const view = setupsView(SETUP_RULES, {
    face: state.history.now.face,
    open: state.open,
    change: (change) => heard.push({ type: 'change', change: change as HorizonChange }),
    dispatch: (action) => heard.push(action as Action),
  });

  return { heard, view };
}

describe('Start Fresh', () => {
  /** A starter fills the open setup with its look as one step the toast can undo. */
  test('fills an empty setup with Night Sky as one undo step', () => {
    const state = storeOn(twoSetups(), 2);
    const { heard, view } = viewOf(state);

    view.start('night-sky');
    const result = heard.reduce(reduce, state);

    expect([result.history.now.face.setups[2], result.history.past.length]).toEqual([{ name: '', look: { ...DEFAULT_LOOK, palette: 3, layout: 2 } }, 1]);
  });
});

describe('the names', () => {
  /** A setup with no name goes by its scene, short enough for the pill, with only its jobs under it. */
  test('name an unnamed setup by its scene on the pill', () => {
    const result = pillWords(SETUP_RULES, twoSetups(), 1);

    expect(result).toEqual({ name: 'Giza', roles: 'Night' });
  });

  /** The Copy button spells out the palette, or Shuffle, so two unnamed setups on one scene read apart. */
  test('spell out the palette on the Copy button', () => {
    const result = viewOf(storeOn(twoSetups(), 2)).view.copyName;

    expect(result).toBe('Ridgeline Blueprint');
  });
});

describe('sharing', () => {
  /** The export hands over the open setup's code, complications and all, which a paste on another phone reads back whole. */
  test('exports the open setup as its setup code', () => {
    const { heard, view } = viewOf(storeOn(twoSetups(), 1));

    view.exportEntry();

    expect(heard).toEqual([{ type: 'sheet', sheet: SETUP_EXPORT_SHEET, exportText: '5,0,1,0,7,0,3,0', back: 'setups' }]);
  });

  /** A paste that is not a code has to say so rather than leave the wearer guessing. */
  test('says a text that is not a code is not one', () => {
    const result = readSetupImport(SETUP_RULES, twoSetups(), 2, '5,0,1,0,7,0,3');

    expect(result).toEqual({ change: null, words: 'The text is not a setup code exported from Sketchbook Horizon.' });
  });
});
