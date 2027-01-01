/**
 * Where Runtime's rows sit on the folded page, and which of them the Settings page draws.
 *
 * The page's Appearance and Readouts sections hold only rows the model writes itself, which the Build and Look
 * pages draw for the open setup. Style holds Battery, which the Look page draws once for every setup. Saved
 * Setups holds the night schedule, which the Setups sheet draws under Use For with the jobs it decides. Plugin
 * Readouts holds the plugin readout stores and the phone's readings notes, which the Plugins tab shows. Every
 * other section is the Settings page's.
 */

import { SETUPS_SECTION } from '../../paf/plugins/settings/app/library/setups';
import type { Section } from '../../paf/plugins/settings/app/rows/page';
import { inSettingsOrder } from '../../paf/plugins/settings/app/rows/settings-page/settings-order.ts';
import { withoutStyleRows } from './look/look.ts';

/**
 * The id readPage makes from the Plugin Readouts heading, the section holding the plugin readout stores and the
 * mark the phone puts its readings notes under.
 */
export const PLUGIN_SECTION = 'plugin-readouts';

/** The ids readPage makes from the headings of the sections holding only rows the model writes. */
export const FACE_SECTIONS: readonly string[] = ['appearance', 'readouts', PLUGIN_SECTION];

/** The row types the app draws in its own way or keeps as a record of a key, so none gets a row. */
export const KEPT_TYPES: string[] = [];

/**
 * The folded page's plugin notes, which the phone puts under the readings line and the Plugins tab shows over
 * its panels, as Gridlock's does.
 *
 * @param sections The folded page's sections.
 * @return The notes as a section, or null when the phone added none.
 */
export function pluginNotes(sections: Section[]): Section | null {
  const holding = sections.find((section) => section.id === PLUGIN_SECTION);
  const notes = holding ? holding.rows.filter((row) => row.type === 'pluginNote') : [];

  return holding && notes.length > 0 ? { ...holding, rows: notes } : null;
}

/**
 * The sections the Settings page draws: every section but the ones the Build and Look pages and the Setups sheet
 * draw, with the Style rows taken out wherever they sit, in the Settings page's order.
 *
 * @param sections The folded page's sections.
 * @return The Settings page's sections.
 */
export function settingsSections(sections: Section[]): Section[] {
  return inSettingsOrder(withoutStyleRows(sections.filter((section) => !FACE_SECTIONS.includes(section.id) && section.id !== SETUPS_SECTION)));
}
