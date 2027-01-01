/**
 * Specs for the picker's rows and the change a tap on one sends.
 *
 * The picker opens on one spot, so a row for something that does not fit there places nothing, or places
 * it somewhere the wearer did not tap. A swap has to see the spot with the old panel gone, or a bigger
 * panel that fits once it is out never shows. The picker also holds back what the palette greys, since a
 * second copy of a built-in panel or a reading past the sixteen the watch has leaves nothing saved. The
 * swap is also run the whole way through the store, from selecting a panel to the change the row sends,
 * since a swap that places the new panel and leaves the old one looks fine until the watch runs out of room.
 * New Plugin Panel Here has to carry the tapped spot into the editor, whose Save & Place fills it.
 */

import { describe, expect, test } from 'vitest';
import { face as gridlock } from '../../../gridlock/src/settings-app/main';
import { face as sidereel } from '../../../sidereel/src/settings-app/main';
import { faceFor } from '../face';
import type { FaceSetup } from '../face';
import { panelsFor } from '../layout/watch';
import { shapeOf } from '../model/shape';
import { applyChange, placedFrom } from '../store/doc';
import type { MosaicFace } from '../store/doc';
import { makeReducer, startState } from '../store/store';
import type { PickAt, State } from '../store/store';
import { pickChange, pickList, startSize } from './pick-list';
import { mosaicPorts } from './plugin-ports.tsx';
import { newHereOf } from '../../../paf/plugins/settings/app/plugins/pick-sheet/pick-sheet.ts';
import { docOf, emptyDoc } from '../testing/fixtures';

// every complication assigned, since the picker leaves an unassigned one out
const CATALOGUE = { plugins: [], copy: {}, complications: [1, 2, 3, 4, 5].map((number) => ({ number, label: 'Complication ' + number, value: 'Phone: Battery ' + number })) };

/** The store for a Doc whose first layout holds these blocks, on a watch, with the readings it uses. */
function storeWith(face: FaceSetup, text: string, platform = 'emery', readings = 0) {
  const doc = emptyDoc();

  doc.layouts[0] = { ...doc.layouts[0], blocks: placedFrom(face.parse(text)) };

  return { face, offered: panelsFor(face.data.modules, platform), doc, catalogue: CATALOGUE, written: { values: {}, refused: null, readings, assignment: null }, shape: shapeOf(face, platform) };
}

/** The picker for a spot on a store's first layout. */
function listAt(store: ReturnType<typeof storeWith>, at: PickAt) {
  return pickList(store, 0, at);
}

/** One row by its key. */
function rowOf(list: ReturnType<typeof pickList>, key: string) {
  return list.sections.flatMap((section) => section.rows).find((row) => row.key === key);
}

/** What New Plugin Panel Here starts from on a store's first layout, through mosaic's answers. */
function newHereAt(store: ReturnType<typeof storeWith>, at: PickAt, size: '1x2' | '2x2') {
  return newHereOf(mosaicPorts(store.face, store.shape, store.offered), store.doc, 0, at, size, store.catalogue);
}

/** The id of the block at a spot on a store's first layout. */
function idAt(store: ReturnType<typeof storeWith>, row: number, col: number): string {
  return (store.doc.layouts[0].blocks.find((block) => block.row === row && block.col === col) || { id: '' }).id;
}

describe('pickList', () => {
  /** A Wide or Big Wide row for a spot beside a taken half would place nothing, so neither is offered. */
  test('offers only the sizes that fit the spot', () => {
    const store = storeWith(gridlock, '1,0,0,4,1;3,1,0,2,2;58,1,2,2,1');

    const result = listAt(store, { row: 2, col: 2 }).sizes;

    expect(result).toEqual(['1x2', '2x2']);
  });

  /** A Big panel can not start on the bottom row, so it goes where a drop there snaps, one row up. */
  test('places a size at the spot the face snaps a drop to', () => {
    const list = listAt(storeWith(gridlock, ''), { row: 4, col: 2 });

    const result = [rowOf(list, 'm3-2x2'), rowOf(list, 'm1-1x4')].map((row) => row && [row.row, row.col]);

    expect(result).toEqual([
      [3, 2],
      [4, 0],
    ]);
  });

  /** Sidereel's pointer runs across the middle row, so a Big panel on the row above it starts at the top. */
  test('snaps a Sidereel Big panel off the pointer', () => {
    const store = storeWith(sidereel, '');

    const result = rowOf(listAt(store, { row: 1, col: 0 }), 'm3-2x2');

    expect(result && [result.row, result.col]).toEqual([0, 0]);
  });

  /** A face without plugin panels can not place a complication, so the picker must not offer one. */
  test('offers no complications on a face without plugin panels', () => {
    const store = storeWith({ ...sidereel, data: { ...sidereel.data, pluginFirstId: null } }, '');

    const result = rowOf(listAt(store, { row: 0, col: 0 }), 'c1-1x2');

    expect(result).toBeUndefined();
  });

  /** The watch draws a built-in panel once a layout, so a second copy from the picker would sit there blank. */
  test('holds back a built-in panel already on the layout', () => {
    const store = storeWith(gridlock, '3,0,0,2,1');

    const result = rowOf(listAt(store, { row: 0, col: 2 }), 'm3-1x2');

    expect([result?.tile, result?.reason]).toEqual([null, 'on this layout']);
  });

  /** A complication added past the sixteen readings left every later change unsaved. */
  test('holds back a complication once the readings are used up', () => {
    const store = storeWith(gridlock, '', 'emery', 16);

    const result = rowOf(listAt(store, { row: 0, col: 0 }), 'c1-1x2');

    expect([result?.tile, result?.reason]).toEqual([null, 'Remove a reading to add another.']);
  });

  /** The round watch has no heart rate sensor, so its picker never offers a heart rate panel. */
  test('offers no heart rate panel on the round watch', () => {
    const round = faceFor(gridlock, 'gabbro');
    const rows = listAt(storeWith(round, '', 'gabbro'), { row: 1, col: 0 }).sections.flatMap((section) => section.rows);

    const result = rows.some((row) => row.key.startsWith('m5-') || row.key.startsWith('m32-') || row.key.startsWith('m68-'));

    expect(result).toBe(false);
  });

  /** The round watch keeps the square grid, so the same spot offers the same sizes. */
  test('offers the same sizes for a spot on the round watch', () => {
    const store = storeWith(faceFor(gridlock, 'gabbro'), '1,0,0,4,1;3,1,0,2,2;58,1,2,2,1', 'gabbro');

    const result = listAt(store, { row: 2, col: 2 }).sizes;

    expect(result).toEqual(['1x2', '2x2']);
  });

  /** A full layout has no open spot, and a pick on a taken cell must still offer nothing to place. */
  test('offers nothing for a taken spot on a full layout', () => {
    const store = storeWith(gridlock, '1,0,0,4,1;58,1,0,4,1;59,2,0,4,1;60,3,0,4,1;57,4,0,4,1');

    const result = listAt(store, { row: 2, col: 2 });

    expect(result).toEqual({ sections: [], sizes: [] });
  });
});

describe('pickList for a swap', () => {
  /** With every reading used, swapping the one complication for another frees the reading it needs. */
  test('counts the reading the old panel frees', () => {
    const store = storeWith(gridlock, '', 'emery', 16);
    const placed = applyChange(gridlock, store.doc, { type: 'place', layout: 0, tile: { kind: 'complication', complication: 1, size: '1x2' }, row: 0, col: 0 });
    const swapping = { ...store, doc: placed.doc };

    const result = rowOf(listAt(swapping, { row: 0, col: 0, swap: placed.placed as string }), 'c2-1x2');

    expect(result?.reason).toBeUndefined();
  });

  /** A Big panel only fits a small one's place once the small one is out, so the swap has to see it gone. */
  test('offers what fits once the old panel is gone', () => {
    const store = storeWith(gridlock, '3,1,0,2,2;58,3,0,2,1;59,3,2,2,1');

    const result = listAt(store, { row: 0, col: 0, swap: idAt(store, 3, 0) }).sizes;

    expect(result).toEqual(['1x2', '2x2']);
  });

  /** The swap keeps the old panel's corner, so every row it offers sits there. */
  test('keeps the old panel corner for every row', () => {
    const store = storeWith(gridlock, '3,1,0,2,2;58,3,0,2,1;59,3,2,2,1');
    const rows = listAt(store, { row: 0, col: 0, swap: idAt(store, 3, 0) }).sections.flatMap((section) => section.rows);

    const result = rows.every((row) => row.row === 3 && row.col === 0);

    expect(result).toBe(true);
  });

  /** Swapping a panel for itself changes nothing, but the same panel at another size is how it grows. */
  test('holds back the old panel at its own size only', () => {
    const store = storeWith(gridlock, '3,1,0,2,2;58,3,0,2,1;59,3,2,2,1');
    const list = listAt(store, { row: 0, col: 0, swap: idAt(store, 3, 0) });

    const result = [rowOf(list, 'm58-1x2')?.reason, rowOf(list, 'm58-2x2')?.tile];

    expect(result).toEqual(['in this slot now', { kind: 'module', module: 58, size: '2x2' }]);
  });

  /** A panel already elsewhere on the layout stays held back in a swap, since the watch draws it once. */
  test('still holds back a panel on the layout elsewhere', () => {
    const store = storeWith(gridlock, '3,1,0,2,2;58,3,0,2,1;59,3,2,2,1');

    const result = rowOf(listAt(store, { row: 0, col: 0, swap: idAt(store, 3, 0) }), 'm59-1x2')?.reason;

    expect(result).toBe('on this layout');
  });

  /** A swap for a panel an undo took away has no spot left, so it offers nothing rather than a guess. */
  test('offers nothing for a panel that is gone', () => {
    const store = storeWith(gridlock, '3,1,0,2,2');

    const result = listAt(store, { row: 0, col: 0, swap: 'gone' });

    expect(result).toEqual({ sections: [], sizes: [] });
  });
});

describe('pickChange', () => {
  const ROW = { tile: { kind: 'module' as const, module: 60, size: '1x2' as const }, row: 3, col: 0 };

  /** A tap from an open spot has to place at the spot the row worked out, or the panel lands elsewhere. */
  test('places at the row spot for an open spot', () => {
    const result = pickChange({ row: 4, col: 0 }, 2, ROW);

    expect(result).toEqual({ type: 'place', layout: 2, tile: ROW.tile, row: 3, col: 0 });
  });

  /** A tap from Swap has to swap, or the old panel stays and the new one goes in the next free spot. */
  test('swaps the old panel for a placed panel', () => {
    const result = pickChange({ row: 3, col: 0, swap: 'b7' }, 1, ROW);

    expect(result).toEqual({ type: 'swap', layout: 1, id: 'b7', tile: ROW.tile });
  });

  /** A held back row places nothing, so a tap on it must send no change. */
  test('sends nothing for a row held back', () => {
    const result = pickChange({ row: 3, col: 0 }, 0, { ...ROW, tile: null });

    expect(result).toBeNull();
  });
});

describe('swap through the picker', () => {
  // weather Big at the top left, then two Small progress panels side by side on row 3
  const LAYOUT = '3,1,0,2,2;58,3,0,2,1;59,3,2,2,1';
  const PANEL = { id: 'p1', name: 'Home', size: '1x2' as const, style: 'big' as const, header: 'name' as const, ownText: '', colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' } };
  const reduce = makeReducer(gridlock);

  /** The state with a layout's blocks on the first layout, and the library given. */
  function stateWith(text: string, library: MosaicFace['library'] = []): State {
    const doc = emptyDoc();

    doc.layouts[0] = { ...doc.layouts[0], blocks: placedFrom(gridlock.parse(text)) };

    return { ...startState(docOf({ ...doc, library })), open: 0 };
  }

  /** What a wearer does: select the panel, tap Swap, then tap the row by its key. */
  function swapFor(state: State, id: string, key: string): State {
    const selected = reduce(state, { type: 'select', id });
    const picking = reduce(selected, { type: 'pick', at: { row: 0, col: 0, swap: id } });
    const store = { face: gridlock, offered: panelsFor(gridlock.data.modules, 'emery'), doc: picking.history.now.face, catalogue: CATALOGUE, written: { values: {}, refused: null, readings: 0, assignment: null }, shape: shapeOf(gridlock, 'emery') };
    const row = rowOf(pickList(store, 0, picking.pickAt as PickAt), key);
    const change = row && pickChange(picking.pickAt as PickAt, 0, row);
    const closed = reduce(picking, { type: 'pick', at: null });

    return change ? reduce(closed, { type: 'change', change }) : closed;
  }

  /** The block at a spot on a Doc's first layout. */
  function blockAt(doc: MosaicFace, row: number, col: number) {
    return doc.layouts[0].blocks.find((block) => block.row === row && block.col === col);
  }

  /** Escape, the close button, or the phone's back on Swap Panel dropped the wearer on Build, so the panel's sheet had to be found again. */
  test('backs out of a swap onto the panel sheet it came from', () => {
    const state = stateWith(LAYOUT);
    const old = blockAt(state.history.now.face, 3, 0)?.id as string;
    const picking = reduce(reduce(state, { type: 'select', id: old }), { type: 'pick', at: { row: 3, col: 0, swap: old } });

    const result = reduce(picking, { type: 'pick', at: null, back: true });

    expect([result.sheet, result.pickAt, result.selected]).toEqual([null, null, old]);
  });

  /** A swapped module has to take the old one's place, not sit beside it with the old one still there. */
  test('swaps a module into the old panel spot', () => {
    const state = stateWith(LAYOUT);
    const old = blockAt(state.history.now.face, 3, 0)?.id as string;

    const result = swapFor(state, old, 'm60-1x2').history.now.face.layouts[0].blocks;

    expect([result.length, result.some((block) => block.id === old), result.find((block) => block.row === 3 && block.col === 0)?.module]).toEqual([3, false, 60]);
  });

  /** A complication swapped in has to land in the old spot as its panel, with the old panel gone. */
  test('swaps a complication into the old panel spot', () => {
    const state = stateWith(LAYOUT);
    const old = blockAt(state.history.now.face, 3, 0)?.id as string;
    const next = swapFor(state, old, 'c1-1x2').history.now.face;
    const panel = next.library.find((each) => each.complication === 1);

    const result = next.layouts[0].blocks;

    expect([result.length, result.some((block) => block.id === old), Boolean(panel), blockAt(next, 3, 0)?.plugin === panel?.id]).toEqual([3, false, true, true]);
  });

  /** A plugin panel from the library swapped in has to land in the old spot. */
  test('swaps a plugin panel into the old panel spot', () => {
    const state = stateWith(LAYOUT, [PANEL]);
    const old = blockAt(state.history.now.face, 3, 2)?.id as string;

    const result = swapFor(state, old, 'pp1').history.now.face.layouts[0].blocks;

    expect([result.length, result.some((block) => block.id === old), result.find((block) => block.row === 3 && block.col === 2)?.plugin]).toEqual([3, false, 'p1']);
  });

  /** A Small panel swapped for a Big one keeps the Big one's corner and leaves the rest of its room open. */
  test('swaps a smaller panel into a bigger one spot', () => {
    const state = stateWith(LAYOUT);
    const old = blockAt(state.history.now.face, 1, 0)?.id as string;

    const result = blockAt(swapFor(state, old, 'm60-1x2').history.now.face, 1, 0);

    expect([result?.module, result?.w, result?.h]).toEqual([60, 2, 1]);
  });

  /** A Big panel has no room in a Small one's place with the row under it taken, so the picker never offers it. */
  test('offers no bigger size with no room for it', () => {
    const state = stateWith(LAYOUT + ';1,4,0,4,1');
    const old = blockAt(state.history.now.face, 3, 0)?.id as string;
    const store = { face: gridlock, offered: panelsFor(gridlock.data.modules, 'emery'), doc: state.history.now.face, catalogue: CATALOGUE, written: { values: {}, refused: null, readings: 0, assignment: null }, shape: shapeOf(gridlock, 'emery') };

    const result = pickList(store, 0, { row: 3, col: 0, swap: old }).sizes;

    expect(result).toEqual(['1x2']);
  });

  /** A swap to a size with no room is refused whole, so the old panel stays where it was. */
  test('refuses a bigger panel with no room and keeps the old one', () => {
    const state = stateWith(LAYOUT + ';1,4,0,4,1');
    const old = blockAt(state.history.now.face, 3, 0)?.id as string;

    const result = reduce(state, { type: 'change', change: { type: 'swap', layout: 0, id: old, tile: { kind: 'module', module: 60, size: '2x2' } } });

    expect([result.history.now, result.toast?.text]).toEqual([state.history.now, 'That panel does not fit in this slot.']);
  });
});

describe('startSize', () => {
  /** A swap opens on the old panel's own size, the one most likely to be swapped for. */
  test('opens a swap on the old panel size', () => {
    const result = startSize(['1x2', '2x2'], { id: 'b1', module: 3, row: 1, col: 0, w: 2, h: 2 });

    expect(result).toBe('2x2');
  });

  /** An open spot opens on the smallest size that fits, which it always takes. */
  test('opens an open spot on the first size that fits', () => {
    const result = startSize(['1x2', '2x2']);

    expect(result).toBe('1x2');
  });
});

describe('pickList with a plugin panel on the layout', () => {
  /** A plugin panel placed at Small in the top left of an otherwise empty layout. */
  function withPanel() {
    const store = storeWith(gridlock, '');
    const panel = { id: 'p1', name: 'Buckeye', size: '1x2' as const, style: 'big' as const, header: 'name' as const, ownText: '', colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' } };
    const doc = applyChange(gridlock, { ...store.doc, library: [panel] }, { type: 'place', layout: 0, tile: { kind: 'plugin', panel: 'p1' }, row: 0, col: 0 }).doc;

    return { ...store, doc };
  }

  /** An open spot offering the panel again put a second copy of the same readings on the layout. */
  test('holds back the panel in an open spot', () => {
    const result = rowOf(listAt(withPanel(), { row: 2, col: 0 }), 'pp1');

    expect([result?.tile, result?.reason]).toEqual([null, 'on this layout']);
  });
});

describe('pickList with a complication on the layout', () => {
  /** Complication 1 placed at Small in the top left of an otherwise empty layout. */
  function withComplication() {
    const store = storeWith(gridlock, '');
    const doc = applyChange(gridlock, store.doc, { type: 'place', layout: 0, tile: { kind: 'complication', complication: 1, size: '1x2' }, row: 0, col: 0 }).doc;

    return { ...store, doc };
  }

  /** An open spot offering Complication 1 again would put the same reading on the layout twice. */
  test('holds back the complication at every size in an open spot', () => {
    const list = listAt(withComplication(), { row: 2, col: 0 });

    const result = ['c1-1x2', 'c1-2x2'].map((key) => rowOf(list, key)?.reason);

    expect(result).toEqual(['on this layout', 'on this layout']);
  });

  /** Swap on the complication's own panel is how the wearer trades one variation for another. */
  test('offers its other sizes when swapping its own panel', () => {
    const store = withComplication();

    const result = rowOf(listAt(store, { row: 0, col: 0, swap: idAt(store, 0, 0) }), 'c1-1x4')?.tile;

    expect(result).toEqual({ kind: 'complication', complication: 1, size: '1x4' });
  });
});

describe('pickList with an unassigned complication', () => {
  /** A picker row for an unassigned complication would only place an empty panel, so it is left out. */
  test('leaves it out', () => {
    const store = { ...storeWith(gridlock, ''), catalogue: { ...CATALOGUE, complications: CATALOGUE.complications.map((entry) => (entry.number === 2 ? { ...entry, value: '' } : entry)) } };

    const result = rowOf(listAt(store, { row: 0, col: 0 }), 'c2-1x2');

    expect(result).toBeUndefined();
  });
});

describe('newHereOf', () => {
  /** A phone with one plugin, which New Plugin Panel Here reads from. */
  const withPlugin = { ...CATALOGUE, plugins: [{ uuid: '8a3f4c2e-1d5b-4e7a-9c0f-2b6d8e4a1c3f', name: 'Home Hub', sources: [{ category: 'home', items: ['sensors'], properties: { temperature: ['numericValue'] } }] }] };

  /**
   * The tapped cell rides into the editor rather than where one size snaps to, so a panel resized in the
   * editor still lands over the spot the wearer tapped.
   */
  test('carries the tapped spot for the new panel', () => {
    const store = { ...storeWith(gridlock, ''), catalogue: withPlugin };

    const result = newHereAt(store, { row: 4, col: 2 }, '2x2');

    expect(result).toEqual({ at: { row: 4, col: 2 }, reason: undefined });
  });

  /** A swap trades a panel already there, so a new panel would only open an editor with nowhere to place it. */
  test('is not offered on a swap', () => {
    const store = { ...storeWith(gridlock, '2,0,0,2,1'), catalogue: withPlugin };

    const result = newHereAt(store, { row: 0, col: 0, swap: idAt(store, 0, 0) }, '1x2');

    expect(result).toBe(null);
  });

  /** With no plugin on the phone the editor would open on an empty list. */
  test('is not offered with no plugin on the phone', () => {
    const result = newHereAt(storeWith(gridlock, ''), { row: 0, col: 0 }, '1x2');

    expect(result).toBe(null);
  });
});
