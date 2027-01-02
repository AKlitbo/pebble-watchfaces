/**
 * The Layout section of the settings page: the layout library, the builder, and when the night layout takes
 * over.
 *
 * Every face in the family keeps its layouts under the same keys, so the section is built once here, and a face
 * hands in its panels and the layout it starts on.
 */

import { LIBRARY_KEY, PIN_KEY } from '../phone-only-keys';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import { heading } from '../../../paf/ts/pkjs/config-rows';
import { pluginPanelRows } from '../../../paf/ts/readings/plugin-panels';
import { nightScheduleItems } from './night-schedule';

/** A hidden row the builder keeps a value in, since the config webview has no storage of its own. */
function store(messageKey: string, defaultValue: string): ClayConfigItem {
  return { type: 'hiddenStore', messageKey: messageKey, defaultValue: defaultValue };
}

/**
 * The whole section, ready to drop into the page.
 *
 * @param options.startLayout The layout a new watch starts on.
 * @param options.panels The face's panels, from moduleOptions.
 * @param options.styleKeys The keys of the day, night, and Quiet Time layouts' styles, for a face that comes in styles.
 * @return The Layout section.
 */
export function layoutSection(options: { startLayout: string; panels: object[]; styleKeys?: { day: string; night: string; quiet: string } }): ClayConfigItem {
  const styleKeys = options.styleKeys;

  return {
    type: 'section',
    items: [
      heading('Layout'),
      ...pluginPanelRows(),
      // the library holds every layout and which one has each job. the watch never reads it
      store(LIBRARY_KEY, ''),
      // whether the builder keeps the watch in view, which the save keeps off the watch. off until the wearer
      // turns it on, since a pinned watch covers the palette on a short screen
      store(PIN_KEY, '0'),
      // the night and Quiet Time layouts, which the builder writes from whichever library entry is assigned and
      // the watch reads
      store('LAYOUT_NIGHT', '0'),
      store('LAYOUT_QUIET', '0'),
      // the theme of each of the three, written the same way. the night and Quiet Time ones start on the
      // day's, which layout-library.ts sends as THEME_DAY
      store('APPEARANCE_THEME', '0'),
      store('LAYOUT_NIGHT_THEME', '31'),
      store('LAYOUT_QUIET_THEME', '31'),
      // and the style of each, where 31 is the day's as well, which layout-library.ts sends as STYLE_DAY
      ...(styleKeys ? [store(styleKeys.day, '0'), store(styleKeys.night, '31'), store(styleKeys.quiet, '31')] : []),
      {
        type: 'layoutBuilder',
        messageKey: 'LAYOUT',
        defaultValue: options.startLayout,
        moduleOptions: options.panels,
      },
      // the readings notes, where the phone's plugins stand and how to get one, land under this marked row. the
      // page shows the notes and leaves this row's own text out
      { type: 'text', defaultValue: 'Plugin panels show any reading from a plugin on your phone, and the readings you picked in the Pebble app under Settings, Plugins, Complications.', pluginSourceRows: 'readings' },
      ...nightScheduleItems(),
    ],
  };
}
