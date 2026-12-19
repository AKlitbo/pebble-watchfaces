/**
 * The starter layouts behind the preset buttons, one LAYOUT wire string each.
 * config.ts takes the page's default layout from the same table.
 *
 * This is a Clay builder piece. esbuild bundles it (and inlines the JSON) into
 * the component's initialize, which runs in the config webview.
 */

import layoutPresets from '../../../../../data/layout-presets.json';

export const LAYOUT_PRESETS: Record<string, string> = layoutPresets;

/** The starter buttons, in the order they show. */
export const STARTERS = [
  { id: 'default', name: 'Default' },
  { id: '1', name: 'Health' },
  { id: '2', name: 'Weather' },
  { id: '3', name: 'Solar' },
  { id: '4', name: 'Activity' },
];
