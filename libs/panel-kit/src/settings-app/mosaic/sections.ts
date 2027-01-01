/**
 * Where panel-kit's own rows sit on the folded page, and the row types it draws in its own way.
 */

/**
 * The ids of the page's own Layout and Appearance sections, made from their headings. The Layouts sheet and
 * the Look page draw their rows, and a backup files their keys under Layouts and Look.
 */
export const LAYOUT_SECTION = 'layout';
export const LOOK_SECTION = 'appearance';

/** The builders the app draws in its own way, so neither gets a row on the Settings page. */
export const KEPT_TYPES = ['layoutBuilder', 'themeBuilder'];
