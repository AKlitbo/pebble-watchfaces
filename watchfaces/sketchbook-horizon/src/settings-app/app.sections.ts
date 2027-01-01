/**
 * Where Sketchbook Horizon's rows sit on the folded page, and which of them each tab draws.
 *
 * The Look tab draws the Appearance and Stats Spots sections for the setup open in the pill: the scene and the
 * palette as pictures, and the layout, Quick View, and spot picks, all of which the model writes into each setup.
 * The palette's row is a theme picker the Look tab draws as pictures too. Shuffle Every and Show Quiet Time Icon stay
 * ordinary rows, which the Look tab draws under Style once for every setup. Saved Setups holds the night schedule,
 * which the Setups sheet draws under Use For. The Tracks Readout is the model's as well, since the third spot took it
 * over. Every other section is the Settings tab's.
 */

import { SETUPS_SECTION } from '../../paf/plugins/settings/app/library/setups';
import type { Row, Section } from '../../paf/plugins/settings/app/rows/page';
import { LOOK_KEYS } from './services/read';
import { MODEL_KEYS } from './services/model';

/**
 * The row types the app draws in its own way, so none gets a row: the palette picker, which the Look tab draws, and
 * the list of plugins the face supports, which the other faces show on a Plugins tab this face does not have.
 */
export const KEPT_TYPES: string[] = ['themePreview', 'pluginPanel'];

/** The ids readPage makes from the Appearance and Stats Spots headings, the sections the Look tab draws. */
export const LOOK_SECTIONS: readonly string[] = ['appearance', 'stats-spots'];

/** The rows the Look tab draws under Style, in the order they show, which the watch keeps once for every setup. */
export const STYLE_KEYS: readonly string[] = ['APPEARANCE_SHUFFLE_INTERVAL', 'APPEARANCE_QUIET_TIME_ICON'];

/** The rows whose words the Layout section takes for the open setup's own choices, in the order they show. */
export const LAYOUT_KEYS: readonly string[] = [LOOK_KEYS.layout, LOOK_KEYS.quickView];

/** A row the model writes, so no settings row draws it. */
function modelRow(row: Row): boolean {
  return row.key !== undefined && MODEL_KEYS.includes(row.key);
}

/** Every row of the folded page with one of these keys, in the order the keys list them. */
function rowsOf(sections: Section[], keys: readonly string[]): Row[] {
  const rows = sections.flatMap((section) => section.rows);

  return keys.flatMap((key) => rows.filter((row) => row.key === key));
}

/**
 * The sections the Settings tab draws: every section but the Look tab's and the Setups sheet's, with the rows the
 * model writes taken out. That leaves Health with no row, and the Settings page draws no card for a section with
 * nothing showing. The Settings page puts the rest in its own order, so Animations, the face's own, sits after
 * Weather Location and ahead of Bluetooth.
 *
 * @param sections The folded page's sections.
 * @return The Settings tab's sections.
 */
export function settingsSections(sections: Section[]): Section[] {
  return sections
    .filter((section) => !LOOK_SECTIONS.includes(section.id) && section.id !== SETUPS_SECTION)
    .map((section) => ({ ...section, rows: section.rows.filter((row) => !modelRow(row)) }));
}

/**
 * The Style rows the Look tab draws once for every setup, as a section of settings rows.
 *
 * @param sections The folded page's sections.
 * @return The rows as a section, or null when the page has none of them.
 */
export function styleRows(sections: Section[]): Section | null {
  const rows = rowsOf(sections, STYLE_KEYS);

  return rows.length > 0 ? { id: 'look-style-rows', title: 'Style', rows } : null;
}

/**
 * The Layout and Quick View rows, for their names, choices, and help, which the Layout section draws for the open
 * setup. Both are Pebble Time 2 only, so the Pebble Round 2's page has neither.
 *
 * @param sections The folded page's sections.
 * @return The rows in LAYOUT_KEYS order, leaving out any the page does not have.
 */
export function layoutRows(sections: Section[]): Row[] {
  return rowsOf(sections, LAYOUT_KEYS);
}

/**
 * The notes the phone puts under the first spot's pick, such as where to choose what each complication shows, for
 * the Look tab to draw under the picks.
 *
 * @param sections The folded page's sections.
 * @return The notes as a section, or null when the phone added none.
 */
export function spotNotes(sections: Section[]): Section | null {
  const spots = sections.find((section) => section.id === 'stats-spots');
  const notes = spots ? spots.rows.filter((row) => !modelRow(row)) : [];

  return spots && notes.length > 0 ? { ...spots, id: 'look-spot-notes', rows: notes } : null;
}
