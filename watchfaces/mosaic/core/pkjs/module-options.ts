/**
 * Picks a face's panels out of the family's list and fills in what both builders on its settings page show: each
 * panel's icon, block colour, Vibrant colour, and palette group.
 *
 * Clay serializes the builders and runs them in a webview of their own, where a module import does not exist,
 * so everything they read has to be on their config row.
 */

import moduleGroups from './module-groups';
import modulePanels from './module-panels';
import type { ModuleMeta } from './types';

/**
 * Takes the panels a face has and lays each one's presentation over it.
 *
 * A panel the face's module-meta.ts does not name is left out, and so are its rows under another panel's
 * colours. Empty has no look of its own, so it always stays.
 *
 * @param meta The face's panels, with their icons and block colours, by label.
 * @param sizes The sizes the face has room for.
 * @param vibrant Their Vibrant colours by panel id, from vibrant.g.js, which the firmware's come from as well.
 * @return The list both builders take as `moduleOptions`.
 */
export function moduleOptions(meta: Record<string, ModuleMeta>, sizes: string[], vibrant: object): Array<Record<string, unknown>> {
  const colours = vibrant as Record<string, unknown>;

  return modulePanels
    .filter((panel) => panel.value === 0 || meta[panel.label])
    .map((panel) => ({
      ...panel,
      sizes: (panel.sizes || []).filter((size) => sizes.includes(size)),
      ...(panel.themeRows ? { themeRows: panel.themeRows.filter((row) => sizes.includes(row.size) && meta[row.thumb || panel.label]) } : {}),
      ...meta[panel.label],
      ...(colours[panel.value] ? { vibrant: colours[panel.value] } : {}),
      ...(moduleGroups[panel.label] ? { group: moduleGroups[panel.label] } : {}),
    }));
}
