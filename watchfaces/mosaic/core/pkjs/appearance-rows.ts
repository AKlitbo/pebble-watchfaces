/**
 * Appearance rows both faces in the family put in their own Appearance sections.
 *
 * Each face lays out its Appearance section itself, since some rows are its own. A row both of them
 * carry under the same key is built once here rather than written out twice and drifting.
 */

import type { ClayConfigItem } from '../../paf/ts/clay/types';

/** MOD_PLUGIN_1 in the watch's catalogue, the first of the sixteen Plugin panel ids. */
export const PLUGIN_FIRST_ID = 80;

/**
 * The button that opens the colour editor.
 *
 * @param pluginFirstId The id of the face's first Plugin panel, whose sixteen ids the editor leaves out.
 * @return The colour editor's row.
 */
export function panelColoursItem(pluginFirstId: number): ClayConfigItem {
  // the settings-data generator reads pluginFirstId off this row
  return {
    type: 'themeBuilder',
    messageKey: 'APPEARANCE_CUSTOM_COLORS',
    pluginFirstId: pluginFirstId,
  } as ClayConfigItem;
}

/**
 * The font each Header Font value draws with, as the face's resource name. The order is the select's, and
 * header_fonts.c on the watch keeps the same one. The settings data generator reads the letters for the Look
 * page's sample line out of these.
 */
export const HEADER_FONT_RESOURCES = ['FONT_STM_12', 'FONT_LECO_12', 'FONT_PRESS_8', 'FONT_PIXELIFY_12', 'FONT_ALDRICH_11', 'FONT_KODEMONO_12', 'FONT_ELECTRO_12', 'FONT_QUANTICO_11'];

/**
 * The header font picker. The values line up with the watch's own font list.
 *
 * @return The Header Font select, Share Tech Mono by default.
 */
export function headerFontItem(): ClayConfigItem {
  return {
    type: 'select',
    messageKey: 'APPEARANCE_HEADER_FONT',
    label: 'Header Font',
    description: 'The font on the panel headers.',
    defaultValue: 0,
    options: [
      { label: 'Share Tech Mono (Default)', value: 0 },
      { label: 'LECO', value: 1 },
      { label: 'Press Start 2P', value: 2 },
      { label: 'Pixelify Sans', value: 3 },
      { label: 'Aldrich', value: 4 },
      { label: 'Kode Mono', value: 5 },
      { label: 'Electrolize', value: 6 },
      { label: 'Quantico', value: 7 },
    ],
  };
}

/**
 * The panel corner picker. A round watch's panels follow the ring and have no corners to round, so the row stays off
 * its page.
 *
 * @return The Panel Style select, square corners by default.
 */
export function panelStyleItem(): ClayConfigItem {
  return {
    type: 'select',
    messageKey: 'APPEARANCE_PANEL_STYLE',
    label: 'Panel Style',
    description: 'The corners on every panel.',
    defaultValue: 0,
    options: [
      { label: 'Square (Default)', value: 0 },
      { label: 'Rounded', value: 1 },
    ],
    capabilities: ['NOT_PLATFORM_GABBRO'],
  };
}
