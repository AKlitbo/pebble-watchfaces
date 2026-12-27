/**
 * The browser: a host for the settings app with no phone behind it, which the settings site and the dev
 * page both run on.
 *
 * It keeps the settings in the browser's localStorage, one copy for each face and watch, and sends nothing
 * to a watch. The page comes from the site's folded page for the watch, or from the dev page's own. With no
 * phone there are no installed plugins and no complication picks, so each complication reads as a numbered
 * stand in. The plugin editor lists the Pebble app store's plugins from the catalogue file the site publishes,
 * fetched once as the page opens, and a panel made from one reads from that plugin once it is on a phone. The
 * Plugin panel library is kept as the backup had it, so a backup taken back to the phone finds its panels as
 * they were.
 *
 * The dev page passes a fixture with made up plugins and picks, so it can be clicked through as if on a
 * phone. The site passes none.
 *
 * Place search asks Open-Meteo straight from the page, through the same code the phone runs for it. A store
 * link the wearer looks up asks the store for that one listing. Those two are the only requests that leave
 * the site.
 */

import type { ClayConfigItem } from '../../paf/ts/clay/types';
import { searchPlaces } from '../../paf/ts/pkjs/place-search';
import { request } from '../../paf/ts/pkjs/request';
import type { RequestFn } from '../../paf/ts/pkjs/request';
import type { PanelCatalogue } from '../../paf/ts/readings/plugin-panels';
import type { SettingValue } from './data';
import { readCatalogue as readCatalogueFile, storePage } from './plugin/catalogue';
import type { CataloguePlugin, PluginCatalogueFile } from './plugin/catalogue';
import type { AppStore, AwayWords, Host, Opened } from './host';
import { lookUpPlugin, storeCatalogue } from './plugin/store-catalogue';

/** Where the site keeps each face's settings in localStorage, before the face's uuid and the watch. */
export const STORE_PREFIX = 'pebble-settings';

/** How the top bar words the save in a browser. */
export const BROWSER_WORDS: AwayWords = {
  saved: 'Saved in this browser',
  failed: 'Not Saved',
  failedLine: 'This browser is not keeping your changes, which happens when its storage is full or turned off. Keep editing, and the page keeps trying.',
};

/** What a complication with no phone behind it is set to, as the list names it. Its panel reads the part after the colon. */
export function standInPick(complication: number): string {
  return 'Pebble App: Complication ' + complication;
}

/** How many complications the Pebble app has. */
const COMPLICATIONS = 5;

/**
 * The catalogue a browser has: no plugins, no readings, and each complication a numbered stand in, so a
 * complication can still be placed. The pick is made in the Pebble app.
 *
 * @return The catalogue.
 */
export function standInCatalogue(): PanelCatalogue {
  const complications: PanelCatalogue['complications'] = [];

  for (let number = 1; number <= COMPLICATIONS; number++) {
    complications.push({ number, label: 'Complication ' + number, value: standInPick(number), reading: '' });
  }

  return { plugins: [], copy: {}, complications };
}

/** The part of localStorage the host uses. */
export type KeptStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Made up plugins and picks for the dev page, so it can be clicked through as if on a phone. */
export interface BrowserFixture {
  /** Changes the page before the app reads it, as the phone's fold does with plugins installed. */
  fold?: (page: ClayConfigItem[]) => ClayConfigItem[];
  readCatalogue: () => Promise<PanelCatalogue>;
  readPlugin: (uuid: string) => Promise<PanelCatalogue>;
}

/** What the browser host is made from. */
export interface BrowserHostOptions {
  /** The face's uuid, which keeps each face's settings apart. */
  uuid: string;
  /** The watch the page draws, such as emery or gabbro, which keeps each watch's settings apart. */
  platform: string;
  /** Fetches the folded page for the watch. */
  page: () => Promise<ClayConfigItem[]>;
  /** Where the settings are kept, localStorage in a browser. */
  storage: KeptStorage;
  /** What the storage key starts with. The dev page keeps its own, so its made up panels never reach the site's copy. */
  prefix?: string;
  fixture?: BrowserFixture;
  /** The GET the place search goes through. */
  request?: RequestFn;
  /** Opens a link in a new tab. */
  open?: (url: string) => void;
  /** Where the store's plugin list is, relative to the page, for a host with no fixture. With none the list is empty. */
  catalogue?: string;
  /** The fetch the plugin list and a store lookup go through. */
  fetch?: typeof fetch;
}

/**
 * The localStorage key a face's settings are kept under on one watch.
 *
 * A phone keeps each watch's settings apart, and a square layout does not fit the round watch, so the
 * browser keeps them apart too.
 *
 * @param prefix What the key starts with.
 * @param uuid The face's uuid.
 * @param platform The watch.
 * @return The key.
 */
export function storageKey(prefix: string, uuid: string, platform: string): string {
  return prefix + ':' + uuid.toLowerCase() + ':' + platform;
}

/**
 * The watch the page opens as, from the address's `?platform=`. The app reads it once at start, and the
 * site's home page links each face's square and round watch. Anything that is not a plain name reads as
 * the fallback, since it names a file the page fetches.
 *
 * @param search The address's query, such as `?platform=gabbro`.
 * @param fallback The watch when the query names none.
 * @return The watch.
 */
export function platformFrom(search: string, fallback = 'emery'): string {
  const named = new URLSearchParams(search).get('platform') || '';

  return /^[a-z0-9]+$/.test(named) ? named : fallback;
}

/** The settings kept under a key, or none for nothing there or text that does not read as settings. */
function readKept(storage: KeptStorage, key: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(storage.getItem(key) || '{}');

    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * Whether the storage takes a write, tried with a throwaway key it then removes. A browser with site data turned
 * off can hand over a storage that reads as empty and refuses every write.
 */
function takesWrites(storage: KeptStorage, key: string): boolean {
  const probe = key + ':probe';

  try {
    storage.setItem(probe, '1');
    storage.removeItem(probe);

    return true;
  } catch {
    return false;
  }
}

/** How long the page waits on the plugin list as it opens before it opens with none. */
export const LIST_WAIT_MS = 5000;

/**
 * Fetches the plugin list once, a failure leaving it empty, so the page still opens with the stand ins and
 * the editor says the list did not load. The page waits on it to open, so one that stalls gives up after a few
 * seconds.
 */
async function fetchList(address: string | undefined, get: typeof fetch): Promise<PluginCatalogueFile | null> {
  if (!address) {
    return null;
  }

  const read = async () => {
    const answer = await get(address);

    return answer.ok ? readCatalogueFile(await answer.json()) : null;
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), LIST_WAIT_MS);
  });

  try {
    return await Promise.race([read(), late]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * The store lookup's GET. It sends no cookies and no referrer, so the store learns only the address it was
 * asked from and the one plugin.
 */
function storeGet(get: typeof fetch) {
  return async (url: string): Promise<unknown> => {
    const answer = await get(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });

    if (answer.status === 404) {
      return null;
    }

    if (!answer.ok) {
      throw new Error('the store answered ' + answer.status);
    }

    return answer.json();
  };
}

/**
 * Makes the browser host.
 *
 * @param options The face's uuid, the watch, the page, the storage, and the dev page's fixture.
 * @return The host.
 */
export function browserHost(options: BrowserHostOptions): Host {
  const key = storageKey(options.prefix || STORE_PREFIX, options.uuid, options.platform);
  const fixture = options.fixture;
  const open = options.open || ((url: string) => window.open(url, '_blank', 'noopener'));
  const get = options.fetch || ((...args: Parameters<typeof fetch>) => fetch(...args));
  // the list once it loaded, and the plugins looked up since, newest first
  let file: PluginCatalogueFile | null = null;
  let looked: CataloguePlugin[] = [];
  let loading: Promise<void> | null = null;
  // the list is fetched once, the first time the catalogue is read
  const loaded = () => {
    loading =
      loading ||
      fetchList(options.catalogue, get).then((read) => {
        file = read;
      });

    return loading;
  };
  const everyPlugin = () => [...looked, ...(file ? file.plugins : [])];
  const listed = () => storeCatalogue(everyPlugin(), standInCatalogue().complications);
  const appStore: AppStore = {
    taken: () => (file ? file.taken : null),
    link(uuid: string) {
      const plugin = everyPlugin().find((each) => each.uuid === uuid.toLowerCase());

      return plugin ? storePage(plugin) : null;
    },
    async lookUp(text: string) {
      const found = await lookUpPlugin(text, storeGet(get));

      if ('error' in found) {
        return found;
      }

      // the newest look up goes first, in place of any copy of it the list already had
      looked = [found, ...looked.filter((each) => each.uuid !== found.uuid)];

      return { uuid: found.uuid, name: found.name };
    },
  };

  return {
    // the dev page stands in for a phone, so it keeps the phone's words and lists the fixture's plugins
    away: fixture ? undefined : BROWSER_WORDS,
    appStore: fixture ? undefined : appStore,
    async getSettings(): Promise<Opened> {
      const page = await options.page();

      // a key with nothing kept is left out, so the app reads the page's own default for it. a storage that
      // refuses a write opens saying Not Saved, rather than Saved until the first change fails
      return { page: fixture && fixture.fold ? fixture.fold(page) : page, values: readKept(options.storage, key), platform: options.platform, notKept: !takesWrites(options.storage, key) };
    },
    async saveSettings(values: Record<string, SettingValue>) {
      const before = readKept(options.storage, key);

      // a full or turned off storage throws, and the save answers with the reason, so the top bar says
      // nothing was kept and the saver tries again while the changes stay on the page
      try {
        options.storage.setItem(key, JSON.stringify({ ...before, ...values }));
      } catch (error) {
        return { error: error instanceof Error ? error.message : String(error) };
      }

      return {};
    },
    async readCatalogue() {
      if (fixture) {
        return fixture.readCatalogue();
      }

      await loaded();

      return listed();
    },
    // with no phone there is nothing to read, so a read hands back the list with any plugin looked up since
    async readPlugin(uuid: string) {
      if (fixture) {
        return fixture.readPlugin(uuid);
      }

      await loaded();

      return listed();
    },
    searchPlaces(text: string, timeZone = false) {
      return searchPlaces(text, timeZone, options.request || request, Date.now());
    },
    openLink(url: string) {
      open(url);
    },
  };
}
