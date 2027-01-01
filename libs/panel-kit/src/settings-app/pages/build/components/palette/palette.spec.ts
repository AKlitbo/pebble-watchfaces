/**
 * Specs for the palette's logic.
 *
 * Each size remembers the chip picked under it, as the Clay builder's palette does, so going from Small to
 * Big and back keeps Clock. The palette opens on Complications only while a picked complication is missing
 * from the layout and the layout has room for one. The count line counts the size showing, and a complication tile never takes a reading
 * the watch has no room for. A greyed tile, or one already on the layout, still answers a tap with why it cannot go on.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../../../../../../watchfaces/gridlock/src/settings-app/face';
import { applyChange, placedFrom } from '../../../../services/store/doc';
import type { PanelKitFace } from '../../../../services/store/doc';
import { shapeOf } from '../../../../models/watch-shape';
import { chipFor, chipsAt, defaultChip, tileCount, tilesFor, tileTap } from './palette.ts';
import { emptyDoc } from '../../../../testing/fixtures';

/** Complications 1 and 3 picked in the Pebble app, the others left empty. */
const complications = [
  { number: 1, label: 'Complication 1', value: 'Weather: Temperature' },
  { number: 2, label: 'Complication 2', value: '' },
  { number: 3, label: 'Complication 3', value: 'Phone: Battery' },
  { number: 4, label: 'Complication 4', value: '' },
  { number: 5, label: 'Complication 5', value: '' },
];
const catalogue = { plugins: [], copy: {}, complications };
const written = { values: {}, refused: null, readings: 0, assignment: null };
const store = { face, offered: face.data.modules, doc: emptyDoc(), catalogue, written, shape: shapeOf(face, 'emery') };
const chips = chipsAt(store, '1x2').map((chip) => chip.name);

/** A Doc whose first layout holds these blocks. */
function docWith(text: string): PanelKitFace {
  const doc = emptyDoc();

  doc.layouts[0] = { ...doc.layouts[0], blocks: placedFrom(face.parse(text)) };

  return doc;
}

describe('chipFor', () => {
  /** Switching size and back must not lose the chip the wearer picked under the first size. */
  test('keeps the chip each size picked', () => {
    const chosen = { '1x2': 'Weather', '2x2': 'Health' };

    const result = [chipFor(chosen, '1x2', ['Clock', 'Weather', 'Health', 'All']), chipFor(chosen, '2x2', ['Clock', 'Weather', 'Health', 'All'])];

    expect(result).toEqual(['Weather', 'Health']);
  });

  /** A chip the size does not offer would open an empty box, so it falls back to All. */
  test('falls back to All for a chip the size does not offer', () => {
    const result = chipFor({ '2x4': 'Sky' }, '2x4', ['Clock', 'All']);

    expect(result).toBe('All');
  });
});

describe('chipsAt', () => {
  /** The quick path starts at the first chip, so Complications has to lead, with the wearer's own plugin panels next. */
  test('puts Complications first and Plugins second', () => {
    const result = chips.slice(0, 3);

    expect(result).toEqual(['Complications', 'Plugins & Complications', 'Clock']);
  });
});

describe('defaultChip', () => {
  /** A wearer who just picked complications in the Pebble app should land on them, a tap away from placing. */
  test('opens on Complications while a picked complication is missing from the layout', () => {
    const result = defaultChip(store, chips, 0);

    expect(result).toBe('Complications');
  });

  /** Once every pick is placed the Complications chip has nothing new, so the palette opens on the face's panels. */
  test('opens on the first group once every picked complication is placed', () => {
    let doc = applyChange(face, emptyDoc(), { type: 'add', layout: 0, tile: { kind: 'complication', complication: 1, size: '1x2' } }).doc;

    doc = applyChange(face, doc, { type: 'add', layout: 0, tile: { kind: 'complication', complication: 3, size: '2x2' } }).doc;

    const result = defaultChip({ ...store, doc }, chips, 0);

    expect(result).toBe('Clock');
  });

  /** A full watch has no room for a pick, so opening on Complications would only show tiles that cannot go on. */
  test('opens on the first group while the layout is full', () => {
    const result = defaultChip({ ...store, doc: docWith('1,0,0,4,2;2,2,0,4,1;3,3,0,4,2') }, chips, 0);

    expect(result).toBe('Clock');
  });

  /** Nothing picked in the Pebble app means nothing to place, so the palette keeps opening on Clock. */
  test('opens on the first group when nothing is picked', () => {
    const bare = { ...store, catalogue: { ...catalogue, complications: complications.map((entry) => ({ ...entry, value: '' })) } };

    const result = defaultChip(bare, chips, 0);

    expect(result).toBe('Clock');
  });
});

describe('tilesFor', () => {
  /** The count line says how much a chip leaves out, so its total has to be this size's, not every size's. */
  test('offers only panels that come in the size showing', () => {
    const result = tilesFor(store, '2x4', 'Clock', 0).every((tile) => tile.tile.kind === 'module' && tile.tile.size === '2x4');

    expect(result).toBe(true);
  });

  /** Every complication slot shares the sixteen readings, so a full watch greys the complication tiles with the reason. */
  test('greys a complication tile once the readings are used up', () => {
    const full = { ...store, written: { ...written, readings: 16 } };

    const result = tilesFor(full, '1x2', 'Complications', 0)[0].reason;

    expect(result).toMatch(/Remove a reading/);
  });

  /** The watch draws a built-in panel once a layout, so one placed as Small has to mark its Big tile as on the layout too. */
  test('marks a built-in panel placed at another size as on the layout', () => {
    const doc = docWith('2,0,0,2,1');

    const result = tilesFor({ ...store, doc }, '2x2', 'All', 0).find((tile) => tile.key === 'm2')?.placed;

    expect(result).toBe(true);
  });
});

describe('tileCount', () => {
  /** The count line reads `3 of 20`, so its total has to be what All shows at the size, plugin panels included. */
  test('counts what All offers at each size', () => {
    const doc = applyChange(face, emptyDoc(), { type: 'savePanel', panel: { id: 'p1', name: 'Mine', size: '1x2', style: 'big', header: 'name', ownText: '', colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' } } }).doc;
    const sizes = face.sizes.map((size) => size.key);

    const result = sizes.map((size) => tileCount({ ...store, doc }, size));

    expect(result).toEqual(sizes.map((size) => tilesFor({ ...store, doc }, size, 'All', 0).length));
  });
});

describe('a complication on the layout', () => {
  /** A layout takes each complication once, so the tile at every size has to show it is on rather than offer a second copy. */
  test('marks its tile placed at every size', () => {
    const doc = applyChange(face, emptyDoc(), { type: 'add', layout: 0, tile: { kind: 'complication', complication: 1, size: '1x2' } }).doc;

    const result = (['1x2', '2x2', '2x4'] as const).map((size) => tilesFor({ ...store, doc }, size, 'Complications', 0).find((tile) => tile.key === 'c1')?.placed);

    expect(result).toEqual([true, true, true]);
  });
});

describe('an unassigned complication', () => {
  /** A tile that placed an empty panel would leave the wearer a blank box, so it greys out and says where to assign it. */
  test('greys its tile with where to assign it', () => {
    const result = tilesFor(store, '1x2', 'Complications', 0).find((tile) => tile.key === 'c2');

    expect(result && [result.title, result.reason]).toEqual(['C2 · Unassigned', 'Assign it in the Pebble app under Settings, Plugins, Complications.']);
  });
});

describe('tileTap', () => {
  /** On a full watch every tile is greyed, and a tap that does nothing there makes a new wearer's first screen feel broken. */
  test('answers a tile greyed for no room with the no room line', () => {
    const tile = { key: 'm2', tile: { kind: 'module' as const, module: 2, size: '1x2' as const }, title: 'Steps', picture: null, placed: false };

    const result = tileTap(tile, 'No room for a Small panel.');

    expect(result).toEqual({ toast: 'No room for a Small panel.' });
  });

  /**
   * A plugin panel's tile already marked On placed another copy, so one panel could fill a layout three times.
   * Doing nothing at all read as a broken tile, so the tap says why instead of placing.
   */
  test('answers a tile already on the layout with a line rather than placing it', () => {
    const tile = { key: 'pp1', tile: { kind: 'plugin' as const, panel: 'p1' }, title: 'Buckeye', picture: null, placed: true };

    const result = tileTap(tile, null);

    expect(result).toEqual({ toast: 'Already on this layout.' });
  });
});
