/**
 * Panel-kit's side of the frame: its tabs and what a tap on one does.
 */

import { waitingPicks } from './pages/plugins/plugin-budget';
import type { Tab } from '../../paf/plugins/settings/app/components/tab-bar/tab-bar.models.ts';
import { pluginTabActions, withPluginsBadge } from '../../paf/plugins/settings/app/plugins/tabs';
import type { Store } from './services/store/store.context';
import type { Action, PageName, State } from './services/store/store';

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

  return [...own, ...pluginTabActions(state, to)];
}
