/**
 * Appearance rows both faces in the family put in their own Appearance sections.
 *
 * Each face lays out its Appearance section itself, since some rows are its own. A row both of them
 * carry under the same key is built once here rather than written out twice and drifting.
 */

import type { ClayConfigItem } from '../../paf/ts/clay/types';

/**
 * The theme picker. The values line up with the watch's own theme list.
 *
 * @param description What the themes do on this face.
 * @return The Theme select, white on black by default.
 */
export function themeItem(description: string): ClayConfigItem {
  return {
    type: 'select',
    messageKey: 'APPEARANCE_THEME',
    label: 'Theme',
    description: description,
    defaultValue: 0,
    options: [
      { label: 'Mono (White on Black)', value: 0 },
      { label: 'Mono (Black on White)', value: 3 },
      { label: 'Vibrant', value: 1 },
      { label: 'Custom', value: 2 },
    ],
  };
}

/**
 * The button that opens the colour editor.
 *
 * @param panels The face's panels, from moduleOptions.
 * @param thumbnails Their screenshots, by label and size.
 * @return The colour editor's row.
 */
export function panelColoursItem(panels: object[], thumbnails: object): ClayConfigItem {
  return {
    type: 'themeBuilder',
    messageKey: 'APPEARANCE_CUSTOM_COLORS',
    moduleOptions: panels,
    moduleThumbnails: thumbnails,
  };
}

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
    description: 'The font for the header at the top of each panel.',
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
 * The panel corner picker.
 *
 * @return The Panel Style select, square corners by default.
 */
export function panelStyleItem(): ClayConfigItem {
  return {
    type: 'select',
    messageKey: 'APPEARANCE_PANEL_STYLE',
    label: 'Panel Style',
    description: 'Square or rounded corners on every panel.',
    defaultValue: 0,
    options: [
      { label: 'Classic (Default)', value: 0 },
      { label: 'Rounded', value: 1 },
    ],
  };
}
