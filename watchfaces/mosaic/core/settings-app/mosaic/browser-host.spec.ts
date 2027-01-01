/**
 * Specs for a mosaic face's settings kept by the browser host the settings site and the dev page run on.
 *
 * A backup carried in from a phone holds plugin panels the browser cannot read, and they have to go back to
 * the phone as they came, or the wearer loses panels they made there. The site has no phone, so its stand in
 * complications have to let a panel be placed and draw as a number with no reading.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../gridlock/src/settings-app/main';
import config from '../../../gridlock/src/pkjs/config';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import { browserHost, standInCatalogue } from '../../../paf/plugins/settings/app/host/browser-host';
import type { KeptStorage } from '../../../paf/plugins/settings/app/host/browser-host';
import { isAssigned, panelView } from '../../../paf/plugins/settings/app/plugins/plugin-view';
import { FAMILY_READING_CHARS } from '../../pkjs/reading-chars';
import { readPage } from '../../../paf/plugins/settings/app/rows/page';
import { KEPT_TYPES } from './sections';
import { openDoc, writeValues } from '../store/codec';
import { applyChange } from '../store/doc';
import type { MosaicDoc, MosaicFace } from '../store/doc';
import { readDoc } from '../testing/fixtures';

const page = readPage(config as ClayConfigItem[], 'emery', KEPT_TYPES);

/** A localStorage that keeps its items in a map. */
function memoryStorage(): KeptStorage {
  const items = new Map<string, string>();

  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
    removeItem: (key) => {
      items.delete(key);
    },
  };
}

/** A browser host for Gridlock on the square watch, over the given storage. */
function hostFor(storage: KeptStorage) {
  return browserHost({ uuid: face.uuid, platform: 'emery', page: () => Promise.resolve(config as ClayConfigItem[]), storage });
}

/** A plugin panel from a plugin this browser does not have, and a complication panel, both placed, as a phone backup brings them. */
function phoneDoc(): MosaicDoc {
  const from = { plugin: { uuid: '8a3f4c2e-1d5b-4e7a-9c0f-2b6d8e4a1c3f', name: 'Home Hub' }, source: 'home/sensors', instance: { id: 'living', label: 'Living Room' }, fields: ['temperature'] };
  const colours = { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' };
  const read = readDoc(face, page, {});
  let doc = read.face;

  doc = applyChange(face, doc, { type: 'clear', layout: doc.day }).doc;
  doc = applyChange(face, doc, { type: 'savePanel', panel: { id: 'p1', name: 'Living Room', size: '1x2', style: 'big', header: 'name', ownText: '', colours, from } }).doc;
  doc = applyChange(face, doc, { type: 'savePanel', panel: { id: 'p2', name: 'Complication 2', size: '1x2', style: 'big', header: 'name', ownText: '', colours, complication: 2 } }).doc;
  doc = applyChange(face, doc, { type: 'place', layout: doc.day, tile: { kind: 'plugin', panel: 'p1' }, row: 0, col: 0 }).doc;
  doc = applyChange(face, doc, { type: 'place', layout: doc.day, tile: { kind: 'plugin', panel: 'p2' }, row: 0, col: 2 }).doc;

  return { ...read, face: doc };
}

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
    const panel = phoneDoc().face.library.find((each) => each.complication === 2);

    const result = panelView({ ...(panel as MosaicFace['library'][number]), style: 'rows' }, standInCatalogue(), FAMILY_READING_CHARS).fields[0];

    expect([result.label, result.value]).toEqual(['COMPLICATION 2', '--']);
  });
});
