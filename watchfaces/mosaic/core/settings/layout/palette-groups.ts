/**
 * The palette's group tabs, the order they show in and the icon on each. Each one takes the shape of the
 * framework's palette group, and this list is the mosaic family's own.
 *
 * Each icon is drawn on blocks, the way the watch draws its own, in the colour its group's panels wear.
 */

import type { PaletteGroup } from '../../../paf/ts/clay/builder/ts/shared/palette';
import type { ModuleGroup } from '../types';

/** One tab's icon: the drawing, its colour while the tab is not picked, and the emoji behind it. */
type GroupIcon = Omit<PaletteGroup, 'name'>;

// keyed by every ModuleGroup, so a group added to the type without a tab here fails to compile
// rather than quietly dropping its panels into Other. the key order is the tab order
const GROUP_ICONS: Record<ModuleGroup, GroupIcon> = {
  'Clock': {
    icon: '⏰',
    iconColor: '#4cb4db',
    iconSvg: '<path fill="currentColor" fill-rule="evenodd" d="M2 2h20v20H2zM5 5v14h14V5z"/><path fill="currentColor" d="M10.6 7h2.8v4h3.6v2.8h-6.4z"/>',
  },
  'Date': {
    icon: '📅',
    iconColor: '#6cb2ea',
    iconSvg: '<path fill="currentColor" d="M6 1h3v3h6V1h3v3h4v6H2V4h4z"/><path fill="currentColor" fill-rule="evenodd" d="M2 11.4h20V22H2zM4.8 14v5.4h14.4V14z"/><path fill="currentColor" d="M13.6 15.2h3.6v3h-3.6z"/>',
  },
  'Progress': {
    icon: '📊',
    iconColor: '#4fc39a',
    iconSvg: '<path fill="currentColor" fill-rule="evenodd" d="M2 3h20v5H2zM15 4.6v1.8h5.4V4.6z"/><path fill="currentColor" fill-rule="evenodd" d="M2 9.5h20v5H2zM9 11.1v1.8h11.4v-1.8z"/><path fill="currentColor" fill-rule="evenodd" d="M2 16h20v5H2zM18.4 17.6v1.8h2v-1.8z"/>',
  },
  'Weather': {
    icon: '🌤',
    iconColor: '#97ecc0',
    iconSvg: '<path fill="currentColor" opacity=".65" d="M13 2h5v1.6h2V8.6h-2v1.6h-5V8.6h-2V3.6h2z"/><path fill="currentColor" stroke="var(--pf-icon-cut)" stroke-width="1.6" d="M7 8.2h6.6v2h2v2.2H20v2.2h2.4V20H20v2.2H4V20H1.6v-5.4H4v-2.2h1.2v-2.2H7z"/>',
  },
  'Sky': {
    icon: '🌗',
    iconColor: '#ffeeab',
    iconSvg: '<path fill="currentColor" d="M14.5 2.2A10 10 0 1 0 21.8 14.6A8.4 8.4 0 0 1 14.5 2.2z"/><path fill="currentColor" d="M18 3h2.2v2.2H18zM20.5 8.2H22v1.5h-1.5z"/>',
  },
  'Health': {
    icon: '❤️',
    iconColor: '#ef7b85',
    iconSvg: '<path fill="currentColor" d="M4 3h5v2.2h6V3h5v2.2h2.2V12H20v2.4h-2.4v2.4h-2.4v2.4H13V21.6h-2v-2.4H8.8v-2.4H6.4v-2.4H4V12H1.8V5.2H4z"/><path fill="none" stroke="var(--pf-icon-cut)" stroke-width="2" d="M1.6 10.6h5.8l1.8-3.2 2.8 6.4 1.8-3.2h8.6"/>',
  },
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
  'Status': {
    icon: '🔋',
    iconColor: '#8ee391',
    iconSvg: '<path fill="currentColor" fill-rule="evenodd" d="M1 6h19v12H1zM3.6 8.6v6.8h13.8V8.6z"/><path fill="currentColor" d="M21.2 9.6H23v4.8h-1.8zM5 10h2.8v4H5zM8.9 10h2.8v4H8.9zM12.8 10h1.4v4h-1.4z"/>',
  },
};

/** The groups in the order their tabs show. */
export const PALETTE_GROUPS: PaletteGroup[] = (Object.keys(GROUP_ICONS) as ModuleGroup[]).map(function (name) {
  return Object.assign({ name: name }, GROUP_ICONS[name]);
});

/** The All tab's icon, a layout with every size of panel in it. */
export const ALL_ICON: GroupIcon = {
  icon: '▦',
  iconColor: '#c3c9d3',
  iconSvg: '<path fill="currentColor" d="M2 2h9.2v9.2H2zM12.8 2H22v3.8h-9.2zM12.8 7.4H22v3.8h-9.2zM2 12.8h20v3.8H2zM2 18.2h9.2V22H2zM12.8 18.2H22V22h-9.2z"/>',
};

/** The Plugins & Complications tab's icon, a plug. */
export const PLUGIN_ICON: GroupIcon = {
  icon: '🔌',
  iconColor: '#7fd4ff',
  iconSvg: '<path fill="currentColor" d="M7 2h2.6v5H7zM14.4 2H17v5h-2.4z"/><path fill="currentColor" d="M4 7.6h16v4.2c0 3.6-2.6 6.2-6 6.6V22h-4v-3.6c-3.4-.4-6-3-6-6.6z"/>',
};
