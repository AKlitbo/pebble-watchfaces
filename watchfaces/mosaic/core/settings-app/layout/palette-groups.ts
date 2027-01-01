/**
 * The palette's group tabs, the order they show in and the icon on each. Each one takes the shape of the
 * framework's palette group, and this list is the mosaic family's own. A group every face has takes the
 * settings plugin's shared drawing, and the family draws its own groups the same way.
 *
 * Each icon is drawn on blocks, the way the watch draws its own, in the colour its group's panels wear.
 */

import type { PaletteGroup } from '../../../paf/plugins/settings/app/components/tile-palette/group-icons';
import { GROUP_ICONS as SHARED } from '../../../paf/plugins/settings/app/components/tile-palette/group-icons';
import type { ModuleGroup } from '../types';

/** One tab's icon: the drawing, its colour while the tab is not picked, and the emoji behind it. */
type GroupIcon = Omit<PaletteGroup, 'name'>;

// keyed by every ModuleGroup, so a group added to the type without a tab here fails to compile
// rather than quietly dropping its panels into Other. the key order is the tab order
const GROUP_ICONS: Record<ModuleGroup, GroupIcon> = {
  'Clock': SHARED.Clock,
  'Date': SHARED.Date,
  'Progress': {
    icon: '📊',
    iconColor: '#4fc39a',
    iconSvg: '<path fill="currentColor" fill-rule="evenodd" d="M2 3h20v5H2zM15 4.6v1.8h5.4V4.6z"/><path fill="currentColor" fill-rule="evenodd" d="M2 9.5h20v5H2zM9 11.1v1.8h11.4v-1.8z"/><path fill="currentColor" fill-rule="evenodd" d="M2 16h20v5H2zM18.4 17.6v1.8h2v-1.8z"/>',
  },
  'Weather': SHARED.Weather,
  'Sky': SHARED.Sky,
  'Health': SHARED.Health,
  'Goals': {
    icon: '🎯',
    iconColor: '#b9e386',
    iconSvg: '<path fill="currentColor" fill-rule="evenodd" d="M2 2h20v20H2zM5 5v14h14V5z"/><path fill="currentColor" fill-rule="evenodd" d="M7.2 7.2h9.6v9.6H7.2zM10.4 10.4v3.2h3.2v-3.2z"/>',
  },
  'Calendar & Stocks': {
    icon: '📈',
    iconColor: '#cf9ad4',
    iconSvg: '<path fill="currentColor" d="M2 15h4.6v7H2zM9.7 10.5h4.6V22H9.7zM17.4 6H22v16h-4.6z"/><path fill="currentColor" d="M2 9.8 8.6 3.8l3.4 2.8L16.6 2h-2.8V0H20v6.2h-2V3.6l-6 5.8-3.4-2.8L2 12.4z"/>',
  },
  'Status': SHARED.Status,
};

/** The groups in the order their tabs show. */
export const PALETTE_GROUPS: PaletteGroup[] = (Object.keys(GROUP_ICONS) as ModuleGroup[]).map(function (name) {
  return Object.assign({ name: name }, GROUP_ICONS[name]);
});

/** The All tab's icon, a layout with every size of panel in it. */
export const ALL_ICON: GroupIcon = SHARED.All;

/** The Plugins & Complications tab's icon, a plug. */
export const PLUGIN_ICON: GroupIcon = SHARED.Plugins;
