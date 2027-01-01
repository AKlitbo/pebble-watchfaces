/**
 * Mosaic's side of the frame: its tabs, what a tap on one does, and when Undo and Redo rest.
 */

import { waitingPicks } from './plugin-budget';
import { historyButtons as shellHistoryButtons } from '../../../paf/plugins/settings/app/components/status-bar/status-bar.ts';
import type { Tab } from '../../../paf/plugins/settings/app/components/tab-bar/tab-bar.ts';
import type { Store } from '../store/context';
import type { Action, PageName, State } from '../store/store';

/**
 * The bar's tabs. Plugins only shows on a face with plugin panels.
 *
 * @param plugins Whether the face has plugin panels.
 * @return Build, then each page the bar opens.
 */
export function tabsFor(plugins: boolean): Tab[] {
  const tabs: Tab[] = [{ page: null, label: 'Build', icon: 'build' }];

  if (plugins) {
    tabs.push({ page: 'plugins', label: 'Plugins', icon: 'plugins' });
  }

  tabs.push({ page: 'appearance', label: 'Look', icon: 'look' }, { page: 'settings', label: 'Settings', icon: 'settings' });

  return tabs;
}

/**
 * The bar's tabs as they stand, with the count on Plugins of the complications picked in the Pebble app that
 * have nothing following them on the open layout yet, while it has room for one.
 *
 * @param store The store.
 * @return The tabs.
 */
export function tabsNow(store: Store): Tab[] {
  const unplaced = waitingPicks(store, store.state.open).length;

  return tabsFor(store.face.data.pluginFirstId !== null).map((tab) => (tab.page === 'plugins' ? { ...tab, badge: { count: unplaced, words: unplaced + (unplaced === 1 ? ' complication' : ' complications') + ' to place' } } : tab));
}

/**
 * What a tap on a tab of the bottom bar does. A sheet or a placed panel's sheet closes first. The plugin
 * editor closes, so Plugins lands on its list, and any other tab opens its page in the editor's place. A tap
 * on the tab already showing does nothing. The editor's leave check runs before any of this, in the app.
 *
 * @param state Where the wearer is.
 * @param to The tab's page, or null for Build.
 * @return The actions to send, in order.
 */
export function tabActions(state: Pick<State, 'page' | 'editing' | 'editFrom' | 'sheet' | 'selected'>, to: PageName): Action[] {
  const actions: Action[] = [];

  if (state.sheet) {
    actions.push({ type: 'sheet', sheet: null });
  }

  if (state.selected) {
    actions.push({ type: 'select', id: null });
  }

  if (state.editing !== null && to === 'plugins') {
    actions.push({ type: 'edit', id: null });

    // the editor from the builder closes back to it, so the Plugins page has to open after it
    if (state.editFrom === 'builder') {
      actions.push({ type: 'page', page: 'plugins' });
    }
  } else if (state.editing !== null || state.page !== to) {
    actions.push({ type: 'page', page: to });
  }

  return actions;
}

/**
 * Whether the bar's Undo and Redo have anything to take back or put back. Both rest while the plugin editor
 * is open, since its draft is not in the history and Cancel is the way out of it.
 *
 * @param state The store's state.
 * @return Whether each button can be tapped.
 */
export function historyButtons(state: Pick<State, 'history' | 'editing'>): { canUndo: boolean; canRedo: boolean } {
  return shellHistoryButtons(state, state.editing !== null);
}
