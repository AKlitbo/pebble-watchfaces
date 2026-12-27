/**
 * The plugin editor's catalogue on a host with no phone behind it, made from the Pebble app store's plugin list,
 * and the lookup of one more plugin from a store link the wearer pastes.
 *
 * With no phone there is no read, so each source is seeded with one instance at position `#0`, named after its
 * item, such as First Sensor. The pick list names an unread source after its permission, and a pick saves that
 * name, so the seed keeps the panel's name and its watch header plain. The editor shows the permission as a hint
 * of its own.
 */

import type { PluginCopy } from '../../../paf/ts/plugin-sources/plugin-copy';
import type { PanelCatalogue } from '../../../paf/ts/readings/plugin-panels';
import { cataloguePlugin, isStoreId, STORE_API, STORE_PAGE } from './catalogue';
import type { CataloguePlugin } from './catalogue';
import { positionName } from './store-names';

/**
 * The catalogue the editor lists from: each plugin, the ones the wearer looked up first, and a copy seeding one
 * instance for each source so the pick list names it plainly.
 *
 * @param plugins The plugins, the looked up ones first.
 * @param complications The stand in complications.
 * @return The catalogue.
 */
export function storeCatalogue(plugins: readonly CataloguePlugin[], complications: PanelCatalogue['complications']): PanelCatalogue {
  const copy: PluginCopy = {};
  const listed: PanelCatalogue['plugins'] = [];

  for (const plugin of plugins) {
    if (listed.some((each) => each.uuid === plugin.uuid)) {
      continue;
    }

    const sources: PluginCopy[string]['sources'] = {};

    for (const source of plugin.sources) {
      for (const item of source.items) {
        sources[source.category + '/' + item] = [{ id: '#0', name: positionName(item, source.supportsMultiple ? 0 : null), values: {} }];
      }
    }

    listed.push({ uuid: plugin.uuid, name: plugin.name, sources: plugin.sources });
    copy[plugin.uuid] = { name: plugin.name, sources };
  }

  return { plugins: listed, copy, complications };
}

/**
 * The store id a pasted link names: `apps.repebble.com/<name>_<id>`, `apps.repebble.com/<id>`, or the bare id.
 * Anything else names none, so the page never asks the store about an address a paste made up.
 *
 * @param text What the wearer pasted.
 * @return The id, or null.
 */
export function storeIdFrom(text: string): string | null {
  const trimmed = text.trim();

  if (isStoreId(trimmed)) {
    return trimmed;
  }

  let address: URL;

  try {
    address = new URL(/^[a-z]+:\/\//i.test(trimmed) ? trimmed : 'https://' + trimmed);
  } catch {
    return null;
  }

  if ((address.protocol !== 'https:' && address.protocol !== 'http:') || address.hostname !== new URL(STORE_PAGE).hostname) {
    return null;
  }

  const last = address.pathname.split('/').filter(Boolean).pop() || '';
  const match = /(?:^|_)([0-9a-f]{24})$/i.exec(last);

  return match ? match[1].toLowerCase() : null;
}

/** What the page says when a lookup goes wrong. */
export const LOOK_UP_WORDS = {
  notLink: "That is not a Pebble app store link. Copy the address of the plugin's page on apps.repebble.com.",
  notFound: 'The store has no listing at that link.',
  notPlugin: 'That listing is not a plugin.',
  nothingShown: 'That plugin serves nothing a panel can show.',
  noAnswer: 'The store did not answer. Try again in a moment.',
};

/** The GET a lookup goes through. It hands back the JSON, null for a 404, and throws for any other failure. */
export type GetJson = (url: string) => Promise<unknown>;

/**
 * Looks up the plugin a pasted store link names, with one GET to the store for that listing alone.
 *
 * @param text What the wearer pasted.
 * @param get The GET.
 * @return The plugin, or what to tell the wearer.
 */
export async function lookUpPlugin(text: string, get: GetJson): Promise<CataloguePlugin | { error: string }> {
  const id = storeIdFrom(text);

  if (!id) {
    return { error: LOOK_UP_WORDS.notLink };
  }

  let answer: unknown;

  try {
    answer = await get(STORE_API + 'apps/id/' + id);
  } catch {
    return { error: LOOK_UP_WORDS.noAnswer };
  }

  // the store answers an id it has no listing for with a 404
  const data = answer && typeof answer === 'object' ? (answer as { data?: unknown }).data : undefined;
  const app: unknown = Array.isArray(data) ? data[0] : undefined;

  if (!app || typeof app !== 'object') {
    return { error: LOOK_UP_WORDS.notFound };
  }

  if (!(app as { plugin?: unknown }).plugin || typeof (app as { plugin?: unknown }).plugin !== 'object') {
    return { error: LOOK_UP_WORDS.notPlugin };
  }

  return cataloguePlugin(app) || { error: LOOK_UP_WORDS.nothingShown };
}
