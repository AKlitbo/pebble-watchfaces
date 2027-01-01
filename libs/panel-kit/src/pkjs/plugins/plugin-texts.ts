/**
 * The plugin wording both faces start with.
 *
 * Plugin panels read any plugin on the phone, so the list of the plugins the faces were made for would
 * only repeat what the Plugins tab offers, and it stays off. The readings section says where its data
 * comes from, so the framework's box saying the same is left off. The weather keeps the framework's line,
 * since picking the Pebble app hides the units and the location, and the line points at the Pebble app's
 * weather settings in their place. Each kind with a plugin of ours to suggest gets a button to its store page,
 * named for the plugin.
 */

import type { PluginTextOverrides } from '../../../paf/ts/plugin-sources/page';

/** The wording every face in the family passes, before its own kinds go on top. */
export const FAMILY_PLUGIN_TEXTS: PluginTextOverrides = {
  readings: { source: '' },
  weather: { suggested: 'weather-enhanced' },
  panel: false,
  pluginLink: 'Get Our {plugin} Plugin',
};
