/**
 * The Layout section of the settings page: the layout library, the builder, and when the night layout takes
 * over.
 *
 * Every face in the family keeps its layouts under the same keys, so the section is built once here, and a face
 * hands in its panels and the layout it starts on.
 */

import { LIBRARY_KEY, PIN_KEY } from './phone-only-keys';
import type { ClayConfigItem } from '../../paf/ts/clay/types';
import { heading } from '../../paf/ts/pkjs/config-rows';
import { pluginPanelRows } from '../../paf/ts/readings/plugin-panels';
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
 * @param options.pluginPanels Whether the builder offers Plugin panels, which brings their stores and the catalogue.
 * @return The Layout section.
 */
export function layoutSection(options: { startLayout: string; panels: object[]; pluginPanels?: boolean }): ClayConfigItem {
  // the Plugin panel stores, for a face that offers Plugin panels
  const panelRows = options.pluginPanels ? pluginPanelRows() : [];
  // the readings notes, where the phone's plugins stand and how to get one, land under this marked row
  const panelNotes: ClayConfigItem[] = options.pluginPanels
    ? [{ type: 'text', defaultValue: 'Plugin panels show any reading from a plugin on your phone, and the readings you picked in the Pebble app under Watch Settings, Complications.', pluginSourceRows: 'readings' }]
    : [];

  return {
    type: 'section',
    items: [
      heading('Layout'),
      {
        type: 'text',
        defaultValue: 'Create up to five layouts, each with its own theme, and assign them to Day, Night, or Quiet Time.',
      },
      ...panelRows,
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
      // day's, which library.ts sends as THEME_DAY
      store('APPEARANCE_THEME', '0'),
      store('LAYOUT_NIGHT_THEME', '31'),
      store('LAYOUT_QUIET_THEME', '31'),
      {
        type: 'layoutBuilder',
        messageKey: 'LAYOUT',
        defaultValue: options.startLayout,
        moduleOptions: options.panels,
      },
      ...panelNotes,
      ...nightScheduleItems(),
    ],
  };
}
