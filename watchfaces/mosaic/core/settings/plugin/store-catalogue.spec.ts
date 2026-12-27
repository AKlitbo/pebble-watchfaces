/**
 * Specs for the settings site's plugin catalogue and the store link lookup.
 *
 * The site has no phone to read, so the seed names every source. A pick saves the name the list shows, which
 * then names the panel and becomes its watch header, so the seed has to keep a permission out of it. The link
 * reader decides what the page asks the store for, so it has to refuse anything but a store link, or a paste
 * could send the page to any address. The lookup has to tell a listing that is not a plugin from one the store
 * does not have, since the wearer fixes each a different way.
 */

import { describe, expect, test, vi } from 'vitest';
import { pickOptions } from '../../../paf/ts/readings/plugin-panels';
import type { CataloguePlugin } from './catalogue';
import { LOOK_UP_WORDS, lookUpPlugin, storeCatalogue, storeIdFrom } from './store-catalogue';

const ID = '68dea5734be9cb0009429595';
const UUID = '61ae3254-ce00-49db-aad8-23143f649b90';

const HOME: CataloguePlugin = {
  id: ID,
  uuid: UUID,
  name: 'Home Assistant WS',
  author: 'skylord123',
  sources: [
    { category: 'home', items: ['sensor'], properties: { value: ['numericValue'] }, supportsMultiple: true, callerPermissions: ['Location'] },
    { category: 'agent', items: ['configured'], properties: { status: ['shortText'] }, callerPermissions: ['Location'] },
  ],
};

describe('storeCatalogue', () => {
  /**
   * With nothing read, the pick list names a permissioned source like Sensor 1 (Needs Location), and the pick
   * saves that as the panel's name and watch header. The seed names it plainly instead.
   */
  test('names a source behind a permission without the permission', () => {
    const result = pickOptions(storeCatalogue([HOME], [])).plugins[0].sources.map((source) => source.instances[0].label);

    expect(result).toEqual(['First Sensor', 'Configured']);
  });

  /** A plugin looked up from a link goes first, and the list's own copy of it is left out rather than listed twice. */
  test('lists a plugin once when it was looked up and is in the list', () => {
    const result = storeCatalogue([HOME, { ...HOME, name: 'Older Copy' }], []).plugins.map((plugin) => plugin.name);

    expect(result).toEqual(['Home Assistant WS']);
  });
});

describe('storeIdFrom', () => {
  /** The three ways a wearer has a listing to hand all name it. */
  test.each([
    ['https://apps.repebble.com/home-assistant-ws_68dea5734be9cb0009429595'],
    ['apps.repebble.com/68dea5734be9cb0009429595/'],
    [' 68dea5734be9cb0009429595 '],
    ['https://apps.repebble.com/my_odd_name_68DEA5734BE9CB0009429595?ref=x'],
  ])('reads the id from %s', (text) => {
    const result = storeIdFrom(text);

    expect(result).toBe(ID);
  });

  /** Anything but a store listing names no id, so a paste can never point the page at another address. */
  test.each([['https://apps.repebble.com.example.com/x_68dea5734be9cb0009429595'], ['https://example.com/home-assistant-ws_68dea5734be9cb0009429595'], ['https://apps.repebble.com/home-assistant-ws'], ['home assistant'], ['javascript:68dea5734be9cb0009429595']])(
    'names no id for %s',
    (text) => {
      const result = storeIdFrom(text);

      expect(result).toBeNull();
    }
  );
});

describe('lookUpPlugin', () => {
  /** A text that is not a link is refused before anything is asked of the store. */
  test('asks the store nothing for a text that is not a store link', async () => {
    const get = vi.fn(async () => ({}));

    const result = await lookUpPlugin('https://example.com/plugin', get);

    expect([result, get.mock.calls.length]).toEqual([{ error: LOOK_UP_WORDS.notLink }, 0]);
  });

  /** A watchface's listing has no plugin block, and the wearer needs to hear it is the wrong kind of listing. */
  test('refuses a listing that is not a plugin', async () => {
    const result = await lookUpPlugin(ID, async () => ({ data: [{ id: ID, uuid: UUID, title: 'La lancetta', plugin: null }] }));

    expect(result).toEqual({ error: LOOK_UP_WORDS.notPlugin });
  });

  /** The store answers an id it has never listed with a 404, which the GET hands back as null. */
  test('says the store has no listing for a 404', async () => {
    const result = await lookUpPlugin(ID, async () => null);

    expect(result).toEqual({ error: LOOK_UP_WORDS.notFound });
  });

  /** A listing that reads comes back cut down, asked for by its id alone. */
  test('asks the store for that one listing', async () => {
    const get = vi.fn(async (_url: string) => ({ data: [{ id: ID, uuid: UUID, title: 'Home Assistant WS', plugin: { manifest: { sources: HOME.sources } } }] }));

    const result = await lookUpPlugin('https://apps.repebble.com/home-assistant-ws_' + ID, get);

    expect([result && 'uuid' in result ? result.uuid : null, get.mock.calls[0][0]]).toEqual([UUID, 'https://appstore-api.repebble.com/api/v1/apps/id/' + ID]);
  });
});
