/**
 * The phone: the face's phone code answering the settings app over the settings page bridge.
 *
 * The framework's loader page pulls the app out of the phone code and leaves its `ask` on the window.
 * Every call here goes through it. The plugin reads use the framework's own readers, which send the
 * readings feature the same messages a Clay page sends.
 *
 * The phone keeps each save on the phone and previews it on the watch by itself. The watch writes the settings a few seconds after the last save, when the
 * page closes, or once the app stops pinging.
 */

import type { ClayConfigItem } from '../../paf/ts/clay/types';
import { PANEL_CATALOGUE_TYPE, readPicks, readPlugin } from '../../paf/ts/readings/plugin-panels';
import type { PanelCatalogue } from '../../paf/ts/readings/plugin-panels';
import type { Host, Opened } from './host';

/** Asks the phone one thing. Resolves with the answer, or rejects with what went wrong. */
export type Ask = (method: string, params?: unknown) => Promise<unknown>;

/** How often the app tells the phone it is still open. The phone commits once these stop for 15 seconds. */
export const ALIVE_MS = 5000;

/** The longest the app waits on any answer, a little past the bridge's own 30 seconds, so a dead phone cannot leave a save waiting for good. */
export const ASK_WAIT_MS = 35000;

/** The picture types the app shows, by file ending. */
const PICTURE_TYPES: Record<string, string> = { png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif' };

/**
 * An ask that gives up after ASK_WAIT_MS.
 *
 * @param ask The loader's ask.
 * @return The same ask with the wait capped.
 */
export function guarded(ask: Ask): Ask {
  return (method, params) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('the phone did not answer')), ASK_WAIT_MS);

      ask(method, params).then(
        (answer) => {
          clearTimeout(timer);
          resolve(answer);
        },
        (error: unknown) => {
          clearTimeout(timer);
          reject(error);
        }
      );
    });
}

/**
 * The plugin catalogue the phone folded into the page, read out of its row, or an empty one for a page
 * without it.
 *
 * @param page The page as open handed it over.
 * @return The catalogue.
 */
export function catalogueIn(page: ClayConfigItem[]): PanelCatalogue {
  const empty: PanelCatalogue = { plugins: [], copy: {}, complications: [] };
  const find = (items: ClayConfigItem[]): ClayConfigItem | undefined => {
    for (const item of items) {
      if (item.type === PANEL_CATALOGUE_TYPE) {
        return item;
      }

      const inner = Array.isArray(item.items) ? find(item.items) : undefined;

      if (inner) {
        return inner;
      }
    }

    return undefined;
  };
  const row = find(page);

  if (!row || typeof row.defaultValue !== 'string' || !row.defaultValue) {
    return empty;
  }

  try {
    const read = JSON.parse(row.defaultValue) as Partial<PanelCatalogue>;

    return { plugins: Array.isArray(read.plugins) ? read.plugins : [], copy: read.copy && typeof read.copy === 'object' ? read.copy : {}, complications: Array.isArray(read.complications) ? read.complications : [] };
  } catch {
    return empty;
  }
}

/** The text of whatever was thrown. */
function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Makes the phone host.
 *
 * @param ask The loader's ask.
 * @return The host, with a picture reader beside the calls every host has.
 */
export function phoneHost(ask: Ask): Host & Required<Pick<Host, 'picture'>> {
  const safe = guarded(ask);
  let catalogue: PanelCatalogue = { plugins: [], copy: {}, complications: [] };

  return {
    async getSettings(): Promise<Opened> {
      const opened = (await safe('open', {})) as Opened;

      catalogue = catalogueIn(opened.page);

      return opened;
    },
    saveSettings(values) {
      return safe('saveSettings', { values }).then(
        () => ({}),
        (error: unknown) => ({ error: errorText(error) })
      );
    },
    async readCatalogue() {
      // the page opens with the picks the phone last read, which can be none, so they are asked for afresh
      await readPicks(catalogue);

      return { ...catalogue };
    },
    async readPlugin(uuid) {
      await readPlugin(uuid, catalogue);

      return { ...catalogue };
    },
    async searchPlaces(text, timeZone = false) {
      try {
        const places = await safe('searchPlace', { text, timeZone });

        return Array.isArray(places) ? (places as { label: string; value: string }[]) : [];
      } catch {
        return [];
      }
    },
    async picture(name) {
      const first = (await safe('asset', { name, chunk: 0 })) as { data: string; count: number };
      const parts = [first.data];

      for (let index = 1; index < first.count; index++) {
        parts.push(((await safe('asset', { name, chunk: index })) as { data: string }).data);
      }

      const type = PICTURE_TYPES[(name.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';

      return 'data:' + type + ';base64,' + parts.join('');
    },
    openLink(url) {
      // the Pebble app has given the page Pebble.openUrl since 2.0.0, and a store link opens the
      // plugin's page in the app. a plain link would load it in place of the settings
      const pebble = (window as unknown as { Pebble?: { openUrl?: (url: string) => unknown } }).Pebble;

      if (!pebble || typeof pebble.openUrl !== 'function') {
        return;
      }

      // a refusal or a closed bridge leaves the wearer on the page, which is all a link can do
      try {
        Promise.resolve(pebble.openUrl(url)).catch(() => undefined);
      } catch {
        // the call itself threw, which leaves the wearer on the page the same way
      }
    },
  };
}
