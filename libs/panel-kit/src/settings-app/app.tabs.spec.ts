/**
 * Specs for panel-kit's tab taps.
 *
 * The plugin pages' own closing and opening are the framework's. Panel-kit adds a placed panel's sheet, which has
 * to close before a tab opens, or it stays up over the page the wearer asked for.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../../watchfaces/gridlock/src/settings-app/face';
import { applyChange } from './services/store/doc';
import { makeReducer, startState } from './services/store/store';
import type { PageName, State } from './services/store/store';
import { tabActions } from './app.tabs';
import { docOf, emptyDoc } from './testing/fixtures';

const reduce = makeReducer(face);

/** What a tab tap leaves, run through the store as the app does. */
function tapTab(state: State, to: PageName): State {
  return tabActions(state, to).reduce(reduce, state);
}

describe('tabActions', () => {
  /** A sheet left open under a tab tap sat over the Settings page with the panel it belonged to out of sight. */
  test('closes a selected panel before opening the tab', () => {
    const doc = applyChange(face, emptyDoc(), { type: 'start', layout: 0, starter: face.starters[0].id }).doc;
    const state = reduce(startState(docOf(doc)), { type: 'select', id: doc.layouts[0].blocks[0].id });

    const result = tapTab(state, 'settings');

    expect(result.selected).toBeNull();
    expect(result.page).toBe('settings');
  });
});
