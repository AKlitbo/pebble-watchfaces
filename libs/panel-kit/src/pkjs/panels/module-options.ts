/**
 * Picks a face's panels out of the family's list and fills in what its settings page shows: each panel's picture
 * name, Vibrant colour, and palette group.
 *
 * The settings-data generator reads the panels off the layout builder's row in a face's config.ts, so everything
 * the settings app shows for a panel goes on that row.
 */

import moduleGroups from './module-groups';
import modulePanels from './module-panels';
import type { ModuleMeta } from '../types';

/**
 * Takes the panels a face has and lays each one's presentation over it.
 *
 * A panel the face's module-meta.ts does not name is left out, and so are its rows under another panel's
 * colours. Empty has no look of its own, so it always stays.
 *
 * @param meta The face's panels, with their picture names, by label.
 * @param sizes The sizes the face has room for.
 * @param vibrant Their Vibrant colours by panel id, from vibrant.g.js, which the firmware's come from as well. A
 * panel's row is its one colour's name, or the fields to merge for a panel whose value or icon differs.
 * @return The list the layout section takes as its panels.
 */
export function moduleOptions(meta: Record<string, ModuleMeta>, sizes: string[], vibrant: object): Array<Record<string, unknown>> {
  const colours = vibrant as Record<string, string | Record<string, string> | undefined>;
  const vibrantOf = (value: number) => {
    const row = colours[value];

    return typeof row === 'string' ? { vibrant: row } : row;
  };

  return modulePanels
    .filter((panel) => panel.value === 0 || meta[panel.label])
    .map((panel) => ({
      ...panel,
      sizes: (panel.sizes || []).filter((size) => sizes.includes(size)),
      ...(panel.themeRows ? { themeRows: panel.themeRows.filter((row) => sizes.includes(row.size) && meta[row.thumb || panel.label]) } : {}),
      ...meta[panel.label],
      ...vibrantOf(panel.value),
      ...(moduleGroups[panel.label] ? { group: moduleGroups[panel.label] } : {}),
    }));
}
