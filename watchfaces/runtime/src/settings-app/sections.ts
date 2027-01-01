/**
 * Where Runtime's rows sit on the folded page, and which of them the Settings page draws.
 *
 * The page's Appearance and Readouts sections hold only rows the model writes itself, which the Build and Look
 * pages draw for the open setup. Style holds Battery, which the Look page draws once for every setup. Saved
 * Setups holds the night schedule, which the Setups sheet draws under Use For with the jobs it decides. Every
 * other section is the Settings page's, in the order the wearer looks for them.
 */

import { ROW_TYPES } from '../../paf/plugins/settings/app/rows/page';
import type { Section } from '../../paf/plugins/settings/app/rows/page';
import { withoutStyleRows } from './look/look.ts';

/** The ids readPage makes from the headings of the sections holding only rows the model writes. */
export const FACE_SECTIONS: readonly string[] = ['appearance', 'readouts'];

/** The id readPage makes from the heading of the section the Setups sheet draws. */
export const SETUPS_SECTION = 'saved-setups';

/** The row types the app draws in its own way or keeps as a record of a key, so none gets a row. */
export const KEPT_TYPES: string[] = [];

/**
 * The Settings page's sections in the order it draws them, Gridlock's order: the clock, the weather with the
 * location under it, then Bluetooth, whose defaults work untouched. A section not named here follows in page
 * order.
 */
const SETTINGS_ORDER = ['clock', 'weather', 'weather-location', 'bluetooth'];

/** A section's place in SETTINGS_ORDER, with the ones it does not name after all of those. */
function placeOf(section: Section): number {
  const place = SETTINGS_ORDER.indexOf(section.id);

  return place < 0 ? SETTINGS_ORDER.length : place;
}

/**
 * The sections the Settings page draws: every section but the ones the Build and Look pages and the Setups sheet
 * draw, with the Style rows taken out wherever they sit, in SETTINGS_ORDER.
 *
 * @param sections The folded page's sections.
 * @return The Settings page's sections.
 */
export function settingsSections(sections: Section[]): Section[] {
  const own = withoutStyleRows(sections.filter((section) => !FACE_SECTIONS.includes(section.id) && section.id !== SETUPS_SECTION));

  // sort keeps the page's order between sections of one place
  return own.sort((one, other) => placeOf(one) - placeOf(other));
}

/**
 * The Saved Setups rows that are settings, the night schedule, which sit in the Setups sheet with the jobs they
 * decide. The section's heading is left out.
 *
 * @param sections The folded page's sections.
 * @return The rows as a section, or undefined when there are none.
 */
export function setupRows(sections: Section[]): Section | undefined {
  const section = sections.find((each) => each.id === SETUPS_SECTION);
  const rows = section ? section.rows.filter((row) => ROW_TYPES.includes(row.type) && row.type !== 'text' && row.type !== 'heading') : [];

  return section && rows.length > 0 ? { ...section, rows } : undefined;
}
