// @vitest-environment jsdom
/**
 * Specs for the settings plugin's plugin pages running on mosaic's answers.
 *
 * The plugin's own specs pin the editor, the Plugins & Complications page, and the picker over a made up face.
 * What is worth pinning here is where they meet mosaic: a new panel lands in the grid spot the wearer tapped or
 * the first one free, a size the spot cannot hold is never offered, a Save & Place goes in and back out as one
 * undo step with the layout named, and a variation and its pick stamp come back through a save and a reload. The
 * mounted flows run the pages through mosaic's own store, which keeps their page state beside its own.
 */

import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, describe, expect, test } from 'vitest';
import { face } from '../../../gridlock/src/settings-app/main';
import config from '../../../gridlock/src/pkjs/config';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import { assignmentFrom, pickOptions } from '../../../paf/ts/readings/plugin-panels';
import type { PanelCatalogue, PanelDef } from '../../../paf/ts/readings/plugin-panels';
import type { Host } from '../../../paf/plugins/settings/app/host/host';
import { readPage } from '../../../paf/plugins/settings/app/rows/page';
import { complicationRows, placeComplication, placePanel, warningOf } from '../../../paf/plugins/settings/app/plugins/area/plugin-area.ts';
import { draftFor, editorKey, newEditId, savePlaceOf, toggleField, usePluginEditor } from '../../../paf/plugins/settings/app/plugins/editor/plugin-editor.ts';
import { stampedTile } from '../../../paf/plugins/settings/app/plugins/plugin-view';
import { panelsFor } from '../layout/watch';
import { shapeOf } from '../model/shape';
import { writeValues } from '../store/codec';
import { StoreProvider, useStore } from '../store/context';
import { NO_ROOM, applyChange, noRoomText, placedFrom, placedLine } from '../store/doc';
import type { MosaicFace } from '../store/doc';
import { makeReducer, startState } from '../store/store';
import type { Action, State } from '../store/store';
import { docOf, emptyDoc, readDoc } from '../testing/fixtures';
import { MosaicPlugins, mosaicPorts } from './plugin-ports.tsx';
import { KEPT_TYPES } from './sections';

/** Mosaic's answers on the square watch. */
const PORTS = mosaicPorts(face, shapeOf(face, 'emery'), panelsFor(face.data.modules, 'emery'));

/** Every cell of the grid taken by built-in panels. */
const FULL = '1,0,0,4,1;2,1,0,4,1;4,2,0,4,1;5,3,0,4,1;6,4,0,4,1';

const UUID = '8a3f4c2e-1d5b-4e7a-9c0f-2b6d8e4a1c3f';

const CATALOGUE: PanelCatalogue = {
  plugins: [{ uuid: UUID, name: 'Home Hub', sources: [{ category: 'home', items: ['sensors'], properties: { temperature: ['numericValue'], humidity: ['numericValue'] } }] }],
  copy: { [UUID]: { name: 'Home Hub', sources: { 'home/sensors': [{ id: 'living', name: 'Living Room', values: { temperature: '20 C', humidity: '41%' } }] } } },
  complications: [1, 2, 3, 4, 5].map((number) => ({ number, label: 'Complication ' + number, value: 'Phone: Battery ' + number, reading: '' })),
};

const plugin = pickOptions(CATALOGUE).plugins[0];
const source = plugin.sources[0];
const living = source.instances[0];

/** A Doc whose first layout holds these blocks. */
function docWith(text: string): MosaicFace {
  const doc = emptyDoc();

  doc.layouts[0] = { ...doc.layouts[0], blocks: placedFrom(face.parse(text)) };

  return doc;
}

/** Mosaic's store as the Plugins page's logic reads it. */
function area(doc: MosaicFace, catalogue = CATALOGUE) {
  return { ports: PORTS, face: doc, catalogue, written: writeValues(face, docOf(doc)) };
}

/** A new plugin panel as Save & Place hands it over. */
function newPanel(size: PanelDef['size']): PanelDef {
  return { ...(draftFor('new:' + size, []) as PanelDef), id: 'p1', name: 'Living Room' };
}

describe('placing on the grid', () => {
  /** The point of starting from an open spot: the panel has to land in the grid cell the wearer tapped. */
  test('places a new panel at the spot the editor was started from', () => {
    const doc = docWith('');

    const result = savePlaceOf(PORTS, doc, writeValues(face, docOf(doc)), 0, newPanel('1x2'), { row: 2, col: 2 }).change;

    expect(result).toEqual({ type: 'savePlace', panel: newPanel('1x2'), layout: 0, row: 2, col: 2 });
  });

  /** A spot filled since the editor opened would otherwise leave the new panel off the watch. */
  test('falls back to the first free spot when the new size no longer fits the tapped one', () => {
    const doc = docWith('3,2,0,2,2');

    const result = savePlaceOf(PORTS, doc, writeValues(face, docOf(doc)), 0, newPanel('1x4'), { row: 2, col: 2 }).change;

    expect(result && result.type === 'savePlace' && [result.row, result.col]).toEqual([0, 0]);
  });

  /** A Place that taps through to a toast saying no room is worse than a greyed button that says why. */
  test('holds back a panel and a complication when the grid has no room', () => {
    const doc = docWith(FULL);

    const result = [placePanel(area(doc), 0, newPanel('1x2')), placeComplication(area(doc), 0, 2, '1x2')];

    expect(result).toEqual([
      { tile: null, reason: NO_ROOM },
      { tile: null, reason: NO_ROOM },
    ]);
  });

  /** A bigger tab with no room has a smaller tab one tap away, so the line says a smaller size may fit. */
  test('points a bigger size at a smaller one', () => {
    const result = placeComplication(area(docWith(FULL)), 0, 2, '2x2').reason;

    expect(result).toBe(noRoomText(face, '2x2'));
  });
});

describe('Save & Place on mosaic', () => {
  /** Undo after Save & Place took back the place and left an unplaced panel behind, so a second Undo was needed. */
  test('saves and places as one undo step', () => {
    const reduce = makeReducer(face);
    const placed = reduce(startState(docOf(emptyDoc())), { type: 'change', change: { type: 'savePlace', panel: newPanel('1x2'), layout: 0, row: 2, col: 2 } });

    const result = reduce(placed, { type: 'undo' }).history.now;

    expect([placed.history.now.face.layouts[0].blocks.length, result.face.library.length, result.face.layouts[0].blocks.length]).toEqual([1, 0, 0]);
  });

  /** The wearer lands back on Build, so the toast is the only word that it went on and the only way back. */
  test('names the panel and the layout on a toast with Undo', () => {
    const reduce = makeReducer(face);

    const result = reduce(startState(docOf(emptyDoc())), { type: 'change', change: { type: 'savePlace', panel: newPanel('1x2'), layout: 0, row: 2, col: 2 } }).toast;

    expect(result).toEqual({ text: 'Placed Living Room on Layout 1', undo: true });
  });

  /** The watch is out of view on the Plugins page, so without a toast a stray Place goes on with no way back but finding it. */
  test('names what a Place on the Plugins page put on, with Undo', () => {
    const reduce = makeReducer(face);
    const start = startState(docOf(emptyDoc()));
    const tile = stampedTile(CATALOGUE, 2, '1x2');
    const placed = reduce(start, { type: 'change', change: { type: 'add', layout: 0, tile, note: placedLine(start.history.now.face, 0, 'Complication 2') } });

    const result = [placed.toast, reduce(placed, { type: 'undo' }).history.now.face.layouts[0].blocks.length];

    expect(result).toEqual([{ text: 'Placed Complication 2 on Layout 1', undo: true }, 0]);
  });
});

describe('variations through mosaic', () => {
  const page = readPage(config as ClayConfigItem[], 'emery', KEPT_TYPES);

  /** A Doc with one variation of Complication 2 at Small, placed on the day layout. */
  function withVariation(catalogue = CATALOGUE): MosaicFace {
    return applyChange(face, emptyDoc(), { type: 'add', layout: 0, tile: stampedTile(catalogue, 2, '1x2') }).doc;
  }

  /** The variation has to come back after the page closes, or the look the wearer gave it is gone on the next visit. */
  test('keeps an unplaced variation through a save and a reload', () => {
    const placed = withVariation();
    const doc = applyChange(face, placed, { type: 'remove', layout: 0, id: placed.layouts[0].blocks[0].id }).doc;

    const result = readDoc(face, page, writeValues(face, docOf(doc)).values, CATALOGUE).face.library.map((panel) => [panel.complication, panel.size]);

    expect(result).toEqual([[2, '1x2']]);
  });

  /** A copy of a variation sits at its size, and a second variation at one size is one the palette and picker never offer. */
  test('refuses to duplicate a variation', () => {
    const doc = withVariation();

    const result = applyChange(face, doc, { type: 'duplicatePanel', id: doc.library[0].id as string }).doc;

    expect(result).toBe(doc);
  });

  /** A pick changed in the Pebble app between visits has to warn the next time the page opens, so the stamp has to survive the save. */
  test('warns on the next open after the pick changed between visits', () => {
    const battery = { category: 'phone', item: 'battery', index: 0, property: 'level' };
    const steps = { category: 'health', item: 'today', index: 0, property: 'steps' };
    const was: PanelCatalogue = { plugins: [], copy: {}, complications: [{ number: 2, label: 'Complication 2', value: 'Phone: Battery', pick: battery, reading: '' }] };
    const now: PanelCatalogue = { plugins: [], copy: {}, complications: [{ number: 2, label: 'Complication 2', value: 'Health: Steps', pick: steps, reading: '' }] };
    const placed = withVariation(was);
    const owned = applyChange(face, placed, { type: 'savePanel', panel: { ...placed.library[0], header: 'own', ownText: 'BATT' } }).doc;
    const read = readDoc(face, page, writeValues(face, docOf(owned)).values, now);
    const panel = complicationRows(area(read.face, now), read.face.day)[1].variations[0].panel;

    const result = warningOf(panel, now);

    expect(result).toBe('Made for Phone: Battery, now showing Health: Steps. Check its header text.');
  });
});

/**
 * The open editor's hook, mounted under mosaic's store for a new panel or the one given, with the store's state.
 */
function mountEditor(doc: MosaicFace, at: { row: number; col: number } | null, id = newEditId('1x2')) {
  const host = { readPlugin: () => Promise.resolve(CATALOGUE), saveSettings: () => Promise.resolve() } as unknown as Host;
  const hook: { editor: ReturnType<typeof usePluginEditor>; dispatch: ((action: Action) => void) | null; state: State | null } = { editor: null, dispatch: null, state: null };

  function Editor() {
    hook.editor = usePluginEditor();

    return null;
  }

  function Probe() {
    const store = useStore();

    hook.dispatch = store.dispatch;
    hook.state = store.state;

    return store.state.editing ? h(Editor, { key: editorKey(store.state.editing, store.doc.library) }) : null;
  }

  act(() => render(h(StoreProvider, { face, page: { sections: [], defaults: {}, unknown: [] }, host, platform: 'emery', doc: docOf(doc), assignment: assignmentFrom([], []), catalogue: CATALOGUE, children: h(MosaicPlugins, { children: h(Probe, null) }) }), document.body));
  act(() => hook.dispatch && hook.dispatch({ type: 'edit', id, at: at || undefined }));

  return hook;
}

/** Taps both fields of the living room, as a wearer picking two readings does. */
function pickTwo(hook: ReturnType<typeof mountEditor>): ReturnType<typeof mountEditor> {
  act(() => hook.editor && hook.editor.toggle(plugin, source, living, living.fields[0]));
  act(() => hook.editor && hook.editor.toggle(plugin, source, living, living.fields[1]));

  return hook;
}

describe('the editor on mosaic', () => {
  afterEach(() => {
    render(null, document.body);
  });

  /** A panel started from an open spot that holds only a Small one would grow past it and land in the free rows below. */
  test('swaps rather than grows a panel started from a spot only Small fits', () => {
    const hook = pickTwo(mountEditor(docWith('1,0,0,4,1;2,1,0,2,1;4,2,0,4,1'), { row: 1, col: 2 }));

    const result = hook.editor && [hook.editor.draft.size, hook.editor.draft.from && hook.editor.draft.from.fields];

    expect(result).toEqual(['1x2', ['humidity']]);
  });

  /** An editor opened from Build let the tint go as it closed, so the wearer landed on Plugins with no card marked. */
  test('lands on Plugins with the saved card tinted after a Save & Place with no room, from an editor opened on Build', () => {
    const hook = pickTwo(mountEditor(docWith(FULL), null));

    act(() => hook.editor && hook.editor.done());
    const state = hook.state;

    const result = state && [state.editFrom, state.page, state.areaTab, state.focusPanel === state.history.now.face.library[0].id];

    expect(result).toEqual(['builder', 'plugins', 'plugins', true]);
  });

  /** Delete closed a complication's view, and back from one opened on Build went to Plugins. */
  test("keeps a complication's view open on its size after Delete, going back where it was opened from", () => {
    const doc = applyChange(face, emptyDoc(), { type: 'add', layout: 0, tile: { kind: 'complication', complication: 1, size: '1x2' } }).doc;
    const hook = mountEditor(doc, null, doc.library[0].id);

    act(() => {
      hook.editor?.remove();
    });
    const result = hook.state && [hook.state.editing, hook.state.editFrom, hook.state.history.now.face.library.length, hook.state.history.now.face.layouts[0].blocks.length];

    expect(result).toEqual([newEditId('1x2', 1), 'builder', 0, 0]);
  });

  /** A Place that saved the look and the placing as two steps would take one Undo to leave an unplaced variation behind. */
  test("places a complication's size with its changes as one undo step", () => {
    const hook = mountEditor(emptyDoc(), null, newEditId('1x2', 1));

    act(() => hook.editor && hook.editor.set({ border: false }));
    act(() => {
      hook.editor?.place();
    });
    const placed = hook.state && [hook.state.history.now.face.library.map((panel) => panel.border), hook.state.history.now.face.layouts[0].blocks.length];

    act(() => hook.dispatch && hook.dispatch({ type: 'edit', id: null }));
    act(() => hook.dispatch && hook.dispatch({ type: 'undo' }));
    const result = [placed, hook.state && [hook.state.history.now.face.library.length, hook.state.history.now.face.layouts[0].blocks.length]];

    expect(result).toEqual([
      [[false], 1],
      [0, 0],
    ]);
  });

  /** Header On after Header Off has to give back the header the panel had, which mosaic's store keeps for the visit. */
  test('keeps the header a save turned off, for Header On to bring back', () => {
    const picked = toggleField(draftFor('new:1x2', []) as PanelDef, plugin, source, living, living.fields[0]);
    const doc = applyChange(face, emptyDoc(), { type: 'savePanel', panel: { ...picked, id: 'p1', header: 'own', ownText: 'RUN' } }).doc;
    const reduce = makeReducer(face);

    const result = reduce(startState(docOf(doc)), { type: 'change', change: { type: 'savePanel', panel: { ...doc.library[0], header: 'off' } } }).headerBefore;

    expect(result).toEqual({ p1: 'own' });
  });
});
