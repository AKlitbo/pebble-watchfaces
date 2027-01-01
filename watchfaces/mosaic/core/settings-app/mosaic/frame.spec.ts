/**
 * Specs for mosaic's tab taps.
 *
 * The phone's back has to mean "where I just was". Each page on the bottom bar is one step over the builder,
 * so a tab tap from one page to another adds no step, and one back from any of them lands on the builder. The
 * plugin editor opened from the builder stands in its page's place, so one back returns to the builder.
 * Opened from the Plugins & Complications page it is a page over that one, so one back returns to the list.
 *
 * The bar opens every page past Build, so a tab for a page the face has nothing for opens an empty page.
 * Undo and Redo have to rest while the plugin editor is open, since its draft is not in the history.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../gridlock/src/settings-app/main';
import { pageDepth } from '../../../paf/plugins/settings/app/components/page/page.ts';
import { makeReducer, startState } from '../store/store';
import type { PageName, State } from '../store/store';
import { newEditId } from '../../../paf/plugins/settings/app/plugins/editor/plugin-editor.ts';
import { historyButtons, tabActions, tabsFor } from './frame';
import { docOf, emptyDoc } from '../testing/fixtures';

const reduce = makeReducer(face);

/** Where the wearer is after a run of actions from a fresh builder. */
function after(...actions: Parameters<typeof reduce>[1][]): State {
  return actions.reduce(reduce, startState(docOf(emptyDoc())));
}

/** What a tab tap leaves, run through the store as the app does. */
function tapTab(state: State, to: PageName): State {
  return tabActions(state, to).reduce(reduce, state);
}

/** The history depth the app keeps for a state. */
function depthOf(state: State): number {
  return pageDepth(state.page !== null, state.editing !== null, state.editFrom === 'area');
}

describe('tabActions', () => {
  /** A tab switch that stacked an entry would take the phone's back through every tab the wearer looked at. */
  test('switches from one page to another at the same depth', () => {
    const state = after({ type: 'page', page: 'appearance' });

    const result = tapTab(state, 'settings');

    expect(result.page).toBe('settings');
    expect(depthOf(result)).toBe(1);
  });

  /** Build has to close every page, or the wearer taps it and stays on a page. */
  test('goes back to the builder from a page', () => {
    const state = after({ type: 'page', page: 'settings' });

    const result = tapTab(state, null);

    expect(result.page).toBeNull();
    expect(depthOf(result)).toBe(0);
  });

  /** Plugins over its own editor has to land on the list, not leave the editor up. */
  test('closes the editor opened from its page back to the list', () => {
    const state = after({ type: 'page', page: 'plugins' }, { type: 'edit', id: 'new:big' });

    const result = tapTab(state, 'plugins');

    expect(result.editing).toBeNull();
    expect(result.page).toBe('plugins');
    expect(depthOf(result)).toBe(1);
  });

  /** The editor from the builder closes back to the builder, so Plugins has to open its list after it. */
  test('opens the list when Plugins is tapped over the editor opened from the builder', () => {
    const state = after({ type: 'edit', id: 'new:big' });

    const result = tapTab(state, 'plugins');

    expect(result.editing).toBeNull();
    expect(result.page).toBe('plugins');
    expect(depthOf(result)).toBe(1);
  });

  /** Another tab over the editor from its page drops a step, so the next back lands on the builder. */
  test('closes the editor when another tab is tapped over it', () => {
    const state = after({ type: 'page', page: 'plugins' }, { type: 'edit', id: 'new:big' });

    const result = tapTab(state, 'appearance');

    expect(result.editing).toBeNull();
    expect(result.page).toBe('appearance');
    expect(depthOf(result)).toBe(1);
  });

  /** A tap on the tab showing that sent an action would push nothing, but it would still redraw the page under the wearer. */
  test('does nothing for the tab already showing', () => {
    const state = after({ type: 'page', page: 'settings' });

    const result = tabActions(state, 'settings');

    expect(result).toEqual([]);
  });
});

describe('tabsFor', () => {
  /** A Plugins tab on a face with no plugin panels would open an empty page. */
  test('leaves out Plugins on a face without plugin panels', () => {
    const result = tabsFor(false).map((tab) => tab.label);

    expect(result).toEqual(['Build', 'Look', 'Settings']);
  });
});

describe('historyButtons', () => {
  /** An undo under an open editor changed the Doc behind the draft, which Done then saved over without a word. */
  test('rests Undo and Redo while the plugin editor is open', () => {
    const changed = reduce(startState(docOf(emptyDoc())), { type: 'change', change: { type: 'rename', layout: 0, name: 'Work' } });
    const undone = reduce(reduce(changed, { type: 'change', change: { type: 'rename', layout: 0, name: 'Home' } }), { type: 'undo' });
    const editing = reduce(undone, { type: 'edit', id: newEditId('1x2') });

    const result = [historyButtons(undone), historyButtons(editing)];

    expect(result).toEqual([
      { canUndo: true, canRedo: true },
      { canUndo: false, canRedo: false },
    ]);
  });
});
