/**
 * Fills a face's panel list in with what both builders on its settings page show: each panel's icon, block
 * colour, Vibrant colour, and palette group.
 *
 * Clay serializes the builders and runs them in a webview of their own, where a module import does not exist,
 * so everything they read has to be on their config row.
 */

import moduleGroups from './module-groups';
import type { ModuleMeta } from './types';

/**
 * Lays each panel's presentation over its entry in the face's list.
 *
 * @param panels The face's panels.
 * @param meta Their icons and block colours, by label.
 * @param vibrant Their Vibrant colours by panel id, from vibrant.g.js, which the firmware's come from as well.
 * @return The list both builders take as `moduleOptions`.
 */
export function moduleOptions(
  panels: Array<{ label: string; value: number }>,
  meta: Record<string, ModuleMeta>,
  vibrant: object
): Array<Record<string, unknown>> {
  const colours = vibrant as Record<string, unknown>;

  return panels.map((panel) => ({
    ...panel,
    ...meta[panel.label],
    ...(colours[panel.value] ? { vibrant: colours[panel.value] } : {}),
    ...(moduleGroups[panel.label] ? { group: moduleGroups[panel.label] } : {}),
  }));
}
