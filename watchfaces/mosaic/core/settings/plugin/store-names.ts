/**
 * The names the site gives a source's instances, and whether a source offers more than one. They sit apart from
 * the store catalogue so the editor, which the phone's page bundles too, never pulls in the store's list or its
 * address.
 */

import { readableKey } from '../../../paf/ts/readings/plugin-panels';
import type { PanelCatalogue } from '../../../paf/ts/readings/plugin-panels';

/** The positions Which One offers, saved as `#0` to `#4`. */
export const POSITIONS = ['First', 'Second', 'Third', 'Fourth', 'Fifth'];

/**
 * The name of the instance at a position, such as Second Sensor, or just the item for a source with one.
 *
 * @param item The source's item, such as `sensor`.
 * @param position Where the instance sits, from 0, or null for a source with one instance.
 * @return The name.
 */
export function positionName(item: string, position: number | null): string {
  const words = readableKey(item, true);

  return position === null ? words : (POSITIONS[position] || '#' + position) + ' ' + words;
}

/**
 * Whether a source declares more than one instance, read from the plugin's own declaration, since the pick list
 * leaves the flag out.
 *
 * @param catalogue The catalogue.
 * @param uuid The plugin.
 * @param source The source, `category/item`.
 * @return True for one that can answer with several.
 */
export function isMultiple(catalogue: PanelCatalogue, uuid: string, source: string): boolean {
  const [category, item] = source.split('/');
  const plugin = catalogue.plugins.find((each) => each.uuid.toLowerCase() === uuid);

  return Boolean(plugin && plugin.sources.some((each) => each.category === category && (each.items || []).includes(item) && each.supportsMultiple === true));
}
