/**
 * The bottom bar's logic: its tabs, which one is showing, and how many complications picked in the Pebble
 * app have nothing following them on the open layout yet, while it has room for one.
 */

import { waitingPicks } from '../../model/budget';
import type { PageName } from '../../store/store';
import { useStore } from '../../store/context';

export type TabIcon = 'build' | 'plugins' | 'look' | 'settings';

export interface Tab {
  page: PageName;
  label: string;
  icon: TabIcon;
}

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
 * The bar along the foot: its tabs, the one picked, and the count on Plugins.
 *
 * @return The bar's state.
 */
export function useTabBar() {
  const store = useStore();

  return {
    tabs: tabsFor(store.face.data.pluginFirstId !== null),
    // the editor is a page over Plugins, or in its place, so Plugins stays lit under it
    current: store.state.page,
    unplaced: waitingPicks(store, store.state.open).length,
  };
}
