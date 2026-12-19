/**
 * The Layout section of the settings page: the layout library, the builder, and when the night layout takes
 * over.
 *
 * Every face in the family keeps its layouts under the same keys, so the section is built once here, and a face
 * hands in its panels and the layout it starts on.
 */

import type { ClayConfigItem } from '../../paf/ts/clay/types';
import { heading } from '../../paf/ts/pkjs/config-rows';
import { nightScheduleItems } from './night-schedule';

/** A hidden row the builder keeps a value in, since the config webview has no storage of its own. */
function store(messageKey: string, storeClass: string, defaultValue: string): ClayConfigItem {
  return { type: 'hiddenStore', messageKey: messageKey, storeClass: storeClass, defaultValue: defaultValue };
}

/**
 * The whole section, ready to drop into the page.
 *
 * @param options.startLayout The layout a new watch starts on.
 * @param options.panels The face's panels, from moduleOptions.
 * @param options.thumbnails Their screenshots, by label and size.
 * @return The Layout section.
 */
export function layoutSection(options: { startLayout: string; panels: object[]; thumbnails: object }): ClayConfigItem {
  return {
    type: 'section',
    items: [
      heading('Layout'),
      {
        type: 'text',
        defaultValue: 'Build up to five layouts, each with its own theme, then pick which one the watch shows by day, at night, and during Quiet Time. Night follows the schedule below.',
      },
      // the stores come first. Clay builds each item in order and only attaches it after setting its value, so
      // a store declared after the builder does not exist yet when the builder goes looking for it
      //
      // the library holds every layout and which one has each job. the watch never reads it
      store('LAYOUT_SLOTS', 'gl-library', ''),
      // the night and Quiet Time layouts, which the builder writes from whichever library entry is assigned and
      // the watch reads. the second one being here is what tells the builder to offer a Quiet Time row
      store('LAYOUT_NIGHT', 'gl-night', '0'),
      store('LAYOUT_QUIET', 'gl-quiet', '0'),
      // the theme of each of the three, written the same way. the night and Quiet Time ones start on the
      // day's, which library.ts sends as THEME_DAY
      store('APPEARANCE_THEME', 'gl-theme', '0'),
      store('LAYOUT_NIGHT_THEME', 'gl-night-theme', '31'),
      store('LAYOUT_QUIET_THEME', 'gl-quiet-theme', '31'),
      {
        type: 'layoutBuilder',
        messageKey: 'LAYOUT',
        defaultValue: options.startLayout,
        moduleOptions: options.panels,
        moduleThumbnails: options.thumbnails,
      },
      ...nightScheduleItems(),
    ],
  };
}
