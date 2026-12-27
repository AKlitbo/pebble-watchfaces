/**
 * Specs for the browser host the settings site and the dev page run on.
 *
 * The site keeps a wearer's work in their browser and nowhere else, so a reload has to bring it back, two
 * faces or two watches must never share one copy, and a full storage must show as not saved rather than
 * look saved and lose the change. A backup carried in from a phone holds plugin panels the browser cannot
 * read, and they have to go back to the phone as they came, or the wearer loses panels they made there.
 *
 * The store's plugin list comes from a file the site publishes. A list that does not load must leave the page
 * opening as before rather than stopping it, and a plugin the wearer looks up from a link has to reach the
 * editor's next read.
 */

import { describe, expect, test, vi } from 'vitest';
import { face } from '../../gridlock/src/settings/main';
import { face as sidereel } from '../../sidereel/src/settings/main';
import config from '../../gridlock/src/pkjs/config';
import type { ClayConfigItem } from '../../paf/ts/clay/types';
import type { RequestFn } from '../../paf/ts/pkjs/request';
import { BROWSER_WORDS, LIST_WAIT_MS, browserHost, platformFrom, standInCatalogue, storageKey } from './browser-host';
import type { KeptStorage } from './browser-host';
import { isAssigned, panelView } from './model/plugin-view';
import { readPage } from './model/page';
import { openDoc, writeValues } from './store/codec';
import { applyChange } from './store/doc';
import type { Doc } from './store/doc';
import { readDoc } from './testing/fixtures';

const page = readPage(config as ClayConfigItem[], 'emery');

/** A localStorage that keeps its items in a map, and can be made to refuse every write as a full one does. */
function memoryStorage(full = false): KeptStorage & { items: Map<string, string> } {
  const items = new Map<string, string>();

  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      if (full) {
        throw new Error('The quota has been exceeded.');
      }

      items.set(key, value);
    },
    removeItem: (key) => {
      items.delete(key);
    },
  };
}

/** A browser host for a face on a watch, over the given storage. */
function hostFor(storage: KeptStorage, uuid = face.uuid, platform = 'emery', request?: RequestFn) {
  return browserHost({ uuid, platform, page: () => Promise.resolve(config as ClayConfigItem[]), storage, request });
}

/** A plugin panel from a plugin this browser does not have, and a complication panel, both placed, as a phone backup brings them. */
function phoneDoc(): Doc {
  const from = { plugin: { uuid: '8a3f4c2e-1d5b-4e7a-9c0f-2b6d8e4a1c3f', name: 'Home Hub' }, source: 'home/sensors', instance: { id: 'living', label: 'Living Room' }, fields: ['temperature'] };
  const colours = { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' };
  let doc = readDoc(face, page, {});

  doc = applyChange(face, doc, { type: 'clear', layout: doc.day }).doc;
  doc = applyChange(face, doc, { type: 'savePanel', panel: { id: 'p1', name: 'Living Room', size: '1x2', style: 'big', header: 'name', ownText: '', colours, from } }).doc;
  doc = applyChange(face, doc, { type: 'savePanel', panel: { id: 'p2', name: 'Complication 2', size: '1x2', style: 'big', header: 'name', ownText: '', colours, complication: 2 } }).doc;
  doc = applyChange(face, doc, { type: 'place', layout: doc.day, tile: { kind: 'plugin', panel: 'p1' }, row: 0, col: 0 }).doc;
  doc = applyChange(face, doc, { type: 'place', layout: doc.day, tile: { kind: 'plugin', panel: 'p2' }, row: 0, col: 2 }).doc;

  return doc;
}

describe('storageKey', () => {
  /** Gridlock and Sidereel on one site share an origin, so a shared key would open one face on the other's layouts. */
  test('keeps each face and each watch apart', () => {
    const result = [storageKey('pebble-settings', face.uuid, 'emery'), storageKey('pebble-settings', face.uuid, 'gabbro'), storageKey('pebble-settings', sidereel.uuid, 'emery')];

    expect(new Set(result).size).toBe(3);
  });

  /** A uuid written in capitals in one appinfo would otherwise lose every setting kept under the lowercase one. */
  test('reads the uuid in either case as one face', () => {
    const result = storageKey('pebble-settings', face.uuid.toUpperCase(), 'emery');

    expect(result).toBe(storageKey('pebble-settings', face.uuid.toLowerCase(), 'emery'));
  });
});

describe('browserHost', () => {
  /** The whole point of the site keeping settings: a reload must open on the work, not the face's defaults. */
  test('opens a fresh page on the settings the last one saved', async () => {
    const storage = memoryStorage();

    await hostFor(storage).saveSettings({ CLOCK_TIME_FORMAT: '1', LAYOUT_SLOTS: 'kept' });

    const result = await hostFor(storage).getSettings();

    expect(result.values).toEqual({ CLOCK_TIME_FORMAT: '1', LAYOUT_SLOTS: 'kept' });
  });

  /** The app saves only the keys it holds, so a save that replaced the copy would drop the keys it left out. */
  test('lays each save over what it kept', async () => {
    const storage = memoryStorage();
    const host = hostFor(storage);

    await host.saveSettings({ CLOCK_TIME_FORMAT: '1' });
    await host.saveSettings({ LAYOUT_PIN: 1 });

    const result = await hostFor(storage).getSettings();

    expect(result.values).toEqual({ CLOCK_TIME_FORMAT: '1', LAYOUT_PIN: 1 });
  });

  /** A round layout opened on the square watch would be cut to fit and saved that way. */
  test('opens another watch with nothing kept', async () => {
    const storage = memoryStorage();

    await hostFor(storage, face.uuid, 'gabbro').saveSettings({ CLOCK_TIME_FORMAT: '1' });

    const result = await hostFor(storage, face.uuid, 'emery').getSettings();

    expect(result.values).toEqual({});
  });

  /** A save that looked kept while the browser threw it away would lose the change at the next reload, with no warning. */
  test('answers a save a full storage refused with the reason', async () => {
    const result = await hostFor(memoryStorage(true)).saveSettings({ CLOCK_TIME_FORMAT: '1' });

    expect(result).toEqual({ error: 'The quota has been exceeded.' });
  });

  /** A storage that refuses writes opened saying Saved in this browser until the first change failed, though nothing could be kept. */
  test('opens saying nothing is kept when the storage refuses a write', async () => {
    const result = await hostFor(memoryStorage(true)).getSettings();

    expect(result.notKept).toBe(true);
  });

  /** Text some other page left under the key must open the face's defaults, not stop the page opening. */
  test('reads kept text that is not settings as nothing kept', async () => {
    const storage = memoryStorage();

    storage.items.set(storageKey('pebble-settings', face.uuid, 'emery'), '[1, 2');

    const result = await hostFor(storage).getSettings();

    expect(result.values).toEqual({});
  });

  /** The site has no phone, so the top bar must not claim a sync with a watch that never heard of the change. */
  test('words the save as kept in the browser', () => {
    const result = hostFor(memoryStorage()).away;

    expect(result).toBe(BROWSER_WORDS);
  });

  /** Place search is the one request the site makes, and it has to go to Open-Meteo's geocoder and nowhere else. */
  test('asks Open-Meteo for places', async () => {
    const asked: string[] = [];
    const request: RequestFn = (url, callback) => {
      asked.push(new URL(url).hostname);
      callback(null, JSON.stringify({ results: [{ name: 'Toronto', admin1: 'Ontario', country: 'Canada', latitude: 43.7, longitude: -79.4, timezone: 'America/Toronto' }] }));
    };

    const result = await hostFor(memoryStorage(), face.uuid, 'emery', request).searchPlaces('Toronto');

    expect([asked, result.map((place) => place.label)]).toEqual([['geocoding-api.open-meteo.com'], ['Toronto, Ontario, Canada']]);
  });
});

describe('a phone backup kept in the browser', () => {
  /**
   * The browser has none of the phone's plugins. A library the save rewrote around that would go back to the
   * phone with its plugin panels gone or renamed, and the wearer would rebuild them by hand.
   */
  test('saves the plugin panel library back as it came', async () => {
    const storage = memoryStorage();
    const had = writeValues(face, phoneDoc()).values;

    await hostFor(storage).saveSettings(had);
    const opened = await hostFor(storage).getSettings();

    const result = writeValues(face, openDoc(face, page, opened.values, standInCatalogue()).doc).values;

    expect([result.READINGS_PANEL_LIBRARY, result.LAYOUT_SLOTS]).toEqual([had.READINGS_PANEL_LIBRARY, had.LAYOUT_SLOTS]);
  });
});

describe('standInCatalogue', () => {
  /** An unassigned complication cannot be placed, so without a stand in the site could never place one. */
  test('lets every complication be placed', () => {
    const catalogue = standInCatalogue();

    const result = [1, 2, 3, 4, 5].map((number) => isAssigned(catalogue, number));

    expect(result).toEqual([true, true, true, true, true]);
  });

  /** A complication panel showing a made up reading would read as what the watch will show. */
  test('draws a complication panel with its number and no reading', () => {
    const panel = phoneDoc().library.find((each) => each.complication === 2);

    const result = panelView({ ...(panel as Doc['library'][number]), style: 'rows' }, standInCatalogue()).fields[0];

    expect([result.label, result.value]).toEqual(['COMPLICATION 2', '--']);
  });
});

describe("the store's plugin list", () => {
  const UUID = '61ae3254-ce00-49db-aad8-23143f649b90';
  const sources = [{ category: 'home', items: ['sensor'], properties: { value: ['numericValue'] }, supportsMultiple: true }];

  /** A host over the given fetch, reading the list from plugins.json. */
  function listing(get: typeof fetch) {
    return browserHost({ uuid: face.uuid, platform: 'emery', page: () => Promise.resolve(config as ClayConfigItem[]), storage: memoryStorage(), catalogue: '../plugins.json', fetch: get });
  }

  /** The list is one more file on the site, and one that fails to load must not keep the page from opening. */
  test('opens with the stand ins and no plugins when the list does not load', async () => {
    const host = listing(vi.fn(async () => new Response('', { status: 404 })) as unknown as typeof fetch);

    const result = await host.readCatalogue();

    expect([result.plugins.length, result.complications.length, host.appStore?.taken()]).toEqual([0, 5, null]);
  });

  /** The page waits on the list to open, so a request that never answers must not hold the settings closed. */
  test('opens with no plugins when the list stalls', async () => {
    vi.useFakeTimers();

    try {
      const host = listing(vi.fn(() => new Promise<Response>(() => {})) as unknown as typeof fetch);
      const reading = host.readCatalogue();

      await vi.advanceTimersByTimeAsync(LIST_WAIT_MS);
      const result = await reading;

      expect(result.plugins.length).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  /** A plugin newer than the list is looked up from its link, and the editor reads the catalogue again to list it. */
  test('hands a plugin looked up from a link back on the next read', async () => {
    const get = vi.fn(async (url: string) => {
      if (url.startsWith('https://appstore-api.repebble.com/')) {
        return Response.json({ data: [{ id: '68dea5734be9cb0009429595', uuid: UUID, title: 'Home Assistant WS', plugin: { manifest: { sources } } }] });
      }

      return Response.json({ format: 'pebble-plugin-catalogue', version: 1, taken: '2026-12-26', plugins: [] });
    });
    const host = listing(get as unknown as typeof fetch);

    await host.readCatalogue();
    await host.appStore?.lookUp('apps.repebble.com/68dea5734be9cb0009429595');
    const result = await host.readPlugin(UUID);

    expect(result.plugins.map((plugin) => plugin.name)).toEqual(['Home Assistant WS']);
  });
});

describe('platformFrom', () => {
  /** The watch names a file the page fetches, so a value with a slash could point it at another file. */
  test('reads anything but a plain name as the square watch', () => {
    const result = [platformFrom('?platform=gabbro'), platformFrom('?platform=../x'), platformFrom('')];

    expect(result).toEqual(['gabbro', 'emery', 'emery']);
  });
});
