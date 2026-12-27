/**
 * The plugin wording both faces start with.
 *
 * Plugin panels read any plugin on the phone, so the list of the plugins the faces were made for would
 * only repeat what the Plugins tab offers, and it stays off. Each section's own text says where its data
 * comes from, so the framework's boxes saying the same are left off as well.
 */

import type { PluginTextOverrides } from '../../paf/ts/plugin-sources/page';

/** The wording every face in the family passes, before its own kinds go on top. */
export const FAMILY_PLUGIN_TEXTS: PluginTextOverrides = {
  weather: { source: '' },
  readings: { source: '' },
  panel: false,
};
