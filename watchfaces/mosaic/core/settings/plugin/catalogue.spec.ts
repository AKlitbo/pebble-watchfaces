/**
 * Specs for the store's plugin list as the plugin editor cuts it.
 *
 * The store's JSON is written by plugin authors and served through an API nobody published, so the cut is
 * the guard. A source a panel cannot show has to go, or the editor offers a plugin with nothing to pick. A
 * flag the store spells two ways has to read both ways, or Which One goes missing. One bad app has to cost
 * only itself. The site's list is cut by a copy of this cut in pebble-watchface-configuration, and a pasted
 * store link by this one, so both are held to the same fixture.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { cataloguePlugin, readCatalogue, storePage } from './catalogue';

const ID = '68dea5734be9cb0009429595';
const UUID = '61ae3254-ce00-49db-aad8-23143f649b90';

/** A store app as the API serves it, declaring the given sources in its manifest. */
function app(sources: unknown[], overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { id: ID, uuid: UUID, title: 'Home Assistant WS', author: 'skylord123', type: 'watchapp', plugin: { manifest: { sources } }, ...overrides };
}

const SENSOR = { category: 'home', items: ['sensor'], properties: { value: ['shortText', 'numericValue'], history: ['series.numericValue'] }, supportsMultiple: true, callerPermissions: ['Location'] };

describe('cataloguePlugin', () => {
  /**
   * The settings site's list is cut by the copy in pebble-watchface-configuration's `site/plugin-catalogue.ts`,
   * which checks itself against the same fixture. A cut that drifts from it lists a plugin on the site that a
   * pasted link of the same listing cuts another way.
   */
  test('cuts the shared fixture listings the way the site build does', () => {
    const fixture = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'catalogue.fixture.json'), 'utf8'));

    const result = fixture.listings.map(cataloguePlugin);

    expect(result).toEqual(fixture.cut);
  });

  /** A source offering only a series or an icon has nothing a slot can show, so listing it gives the wearer a plugin with no fields. */
  test('leaves out a source whose properties are all series or icons', () => {
    const graph = { category: 'home', items: ['graph'], properties: { history: ['series.numericValue'], icon: ['icon'] } };

    const result = cataloguePlugin(app([graph, SENSOR]));

    expect(result?.sources.map((source) => source.items[0])).toEqual(['sensor']);
  });

  /** The kept shapes decide the gauge the editor offers, so a series shape left in would offer nothing wrong but swell the file. */
  test('keeps only the shapes a slot can show', () => {
    const result = cataloguePlugin(app([SENSOR]));

    expect(result?.sources[0].properties).toEqual({ value: ['shortText', 'numericValue'] });
  });

  /** The store's own copy spells the flag supports_multiple, and missing it would drop Which One for every source it covers. */
  test('reads the multiple flag in either spelling', () => {
    const snake = { category: 'finance', items: ['stock'], properties: { price: ['numericValue'] }, supports_multiple: true };

    const result = cataloguePlugin({ id: ID, uuid: UUID, title: 'Stocks', plugin: { sources: [snake] } });

    expect(result?.sources[0].supportsMultiple).toBe(true);
  });

  /** A permission listed as an object still names the permission, so the hint under the source stays right. */
  test('reads a permission given as an object by its name', () => {
    const calendar = { ...SENSOR, callerPermissions: [{ name: 'Calendar', reason: 'To show events' }] };

    const result = cataloguePlugin(app([calendar]));

    expect(result?.sources[0].callerPermissions).toEqual(['Calendar']);
  });

  /** A panel saves the uuid, so an app with a bad one could only make panels that never bind. */
  test('passes over an app whose uuid is not one', () => {
    const result = cataloguePlugin(app([SENSOR], { uuid: 'not-a-uuid' }));

    expect(result).toBeNull();
  });

  /** One author's odd manifest costs only its own property, rather than throwing and losing the whole list. */
  test('passes over a property whose shapes are not a list', () => {
    const odd = { ...SENSOR, properties: { value: 'numericValue', name: ['shortText'] } };

    const result = cataloguePlugin(app([odd]));

    expect(result?.sources[0].properties).toEqual({ name: ['shortText'] });
  });
});

describe('readCatalogue', () => {
  const PLUGIN = { id: ID, uuid: UUID, name: 'Home Assistant WS', author: 'skylord123', sources: [{ category: 'home', items: ['sensor'], properties: { value: ['numericValue'] } }] };

  /** An editor reading a format it does not know would offer fields it cannot save. */
  test('turns away a file of another version', () => {
    const file = { format: 'pebble-plugin-catalogue', version: 2, taken: '2026-12-26', plugins: [PLUGIN] };

    const result = readCatalogue(file);

    expect(result).toBeNull();
  });

  /** One entry that does not read costs only itself, rather than leaving the site with no plugins at all. */
  test('passes over an entry that does not read and keeps the rest', () => {
    const file = { format: 'pebble-plugin-catalogue', version: 1, taken: '2026-12-26', plugins: [{ ...PLUGIN, uuid: 'not-a-uuid' }, PLUGIN] };

    const result = readCatalogue(file)?.plugins.map((plugin) => plugin.name);

    expect(result).toEqual(['Home Assistant WS']);
  });
});

describe('storePage', () => {
  /** The store opens a listing from the id at its end, and the words before it read as the plugin's name. */
  test('links the listing by its name and id', () => {
    const result = storePage({ id: ID, name: 'Home Assistant WS' });

    expect(result).toBe('https://apps.repebble.com/home-assistant-ws_68dea5734be9cb0009429595');
  });
});
