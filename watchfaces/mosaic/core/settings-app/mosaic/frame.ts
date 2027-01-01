/**
 * Mosaic's side of the frame: its tabs, what a tap on one does, and when Undo and Redo rest.
 */

import { waitingPicks } from './plugin-budget';
import { historyButtons as shellHistoryButtons } from '../../../paf/plugins/settings/app/components/status-bar/status-bar.ts';
import type { Tab } from '../../../paf/plugins/settings/app/components/tab-bar/tab-bar.ts';
import { pluginTabActions, withPluginsBadge } from '../../../paf/plugins/settings/app/plugins/tabs';
import type { Store } from '../store/context';
import type { Action, PageName, State } from '../store/store';

/** The bar's tabs: Build, then each page the bar opens. */
const TABS: Tab[] = [
  { page: null, label: 'Build', icon: 'build' },
  { page: 'plugins', label: 'Plugins', icon: 'plugins' },
  { page: 'appearance', label: 'Look', icon: 'look' },
  { page: 'settings', label: 'Settings', icon: 'settings' },
];

/**
 * The bar's tabs as they stand, with the count on Plugins of the complications picked in the Pebble app that
 * have nothing following them on the open layout yet, while it has room for one.
 *
 * @param store The store.
 * @return The tabs.
 */
export function tabsNow(store: Store): Tab[] {
  return withPluginsBadge(TABS, waitingPicks(store, store.state.open).length);
}

/**
 * What a tap on a tab of the bottom bar does. A placed panel's sheet closes first, then the plugin pages' own
 * closing and opening follow.
 *
 * @param state Where the wearer is.
 * @param to The tab's page, or null for Build.
 * @return The actions to send, in order.
 */
export function tabActions(state: Pick<State, 'page' | 'editing' | 'editFrom' | 'sheet' | 'selected'>, to: PageName): Action[] {
  const own: Action[] = state.selected ? [{ type: 'select', id: null }] : [];

  return [...own, ...(pluginTabActions(state, to) as Action[])];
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
