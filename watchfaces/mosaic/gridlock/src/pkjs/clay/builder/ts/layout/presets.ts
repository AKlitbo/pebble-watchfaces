/**
 * The starter layouts behind the preset buttons, one LAYOUT wire string each.
 *
 * A round watch has its own set with the same names. It leaves out the heart rate, since the Pebble Round 2
 * has no sensor, and keeps the wide panels in the middle rows, where the ring leaves them whole.
 *
 * This is a Clay builder piece. esbuild bundles it (and inlines the JSON) into
 * the component's initialize, which runs in the config webview.
 */

import layoutPresets from '../../../../../data/layout-presets.json';
import roundPresets from '../../../../../data/layout-presets-round.json';

export const LAYOUT_PRESETS: Record<string, string> = layoutPresets;
export const ROUND_PRESETS: Record<string, string> = roundPresets;

/** The starter buttons, in the order they show. */
export const STARTERS = [
  { id: 'default', name: 'Default' },
  { id: '1', name: 'Activity' },
  { id: '2', name: 'Weather' },
  { id: '3', name: 'Data' },
  { id: '4', name: 'Sleep' },
  { id: '5', name: 'Creator' },
];
