/**
 * Specs for the Plugins & Complications page's logic.
 *
 * The page places a plugin panel straight onto the open layout, so its Place button has to hold back what
 * the store or the watch would turn away. The complications tab has to keep every variation the wearer
 * made, placed or not, and warn on one whose pick changed in the Pebble app since it was made, on its row and on
 * its size, while it has its own header text or a goal that the new pick leaves wrong. Each row opens at the size the watch shows, and each size shows its variation or the one a change
 * would make. Place goes on at the size in one tap and comes back off with one Undo.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../../gridlock/src/settings/main';
import type { PanelCatalogue, PanelDef } from '../../../../paf/ts/readings/plugin-panels';
import config from '../../../../gridlock/src/pkjs/config';
import type { ClayConfigItem } from '../../../../paf/ts/clay/types';
import { readPage } from '../../model/page';
import { writeValues } from '../../store/codec';
import { NO_ROOM, applyChange, placedFrom, placedLine } from '../../store/doc';
import { cardSummary, complicationRows, meterOf, placeComplication, placePanel, rowLine, rowSize, sizeMark, warningOf, whereOf } from './plugin-area.ts';
import { makeReducer, startState } from '../../store/store';
import { stampChange, restamped, stampedTile } from '../../model/plugin-view';
import { draftFor, newEditId, saveOf } from '../plugin-editor/plugin-editor.ts';
import { emptyDoc, readDoc } from '../../testing/fixtures';

/** A catalogue with the first few complications picked in the Pebble app. */
function picked(count: number): PanelCatalogue {
  return {
    plugins: [],
    copy: {},
    complications: [1, 2, 3, 4, 5].map((number) => ({ number, label: 'Complication ' + number, value: number <= count ? 'Phone: Battery ' + number : '', reading: '' })),
  };
}

/** The store for a Doc whose first layout holds these blocks, using this many readings. */
function storeWith(text: string, readings: number, catalogue = picked(4)) {
  const doc = emptyDoc();

  doc.layouts[0] = { ...doc.layouts[0], blocks: placedFrom(face.parse(text)) };

  return { face, doc, catalogue, written: { ...writeValues(face, doc), readings } };
}

/** A Doc with one variation of Complication 2 at Small, placed on the day layout. */
function withVariation() {
  const start = storeWith('', 0);
  const doc = applyChange(face, start.doc, { type: 'add', layout: 0, tile: { kind: 'complication', complication: 2, size: '1x2' } }).doc;

  return { ...start, doc };
}

describe('meterOf', () => {
  /** Thirteen readings still leaves room, and an amber bar there would cry wolf on every page with a few panels. */
  test('stays calm at thirteen with a pip lit for each reading', () => {
    const result = meterOf(13, false);

    expect(result).toEqual({ line: '13 of 16 plugin readings used.', level: 'calm', lit: 13 });
  });

  /** Two readings left has to read as a warning, or the wearer only finds out when a tile greys. */
  test('turns amber with what is left at fourteen', () => {
    const result = meterOf(14, false);

    expect(result).toEqual({ line: '14 of 16 plugin readings used. 2 left.', level: 'near', lit: 14 });
  });

  /** A full bar has to say why the next one is held back, since the greyed buttons only show it one by one. */
  test('turns red with the reason at sixteen', () => {
    const result = meterOf(16, false);

    expect(result).toEqual({ line: '16 of 16 plugin readings used. Remove a reading to add another.', level: 'full', lit: 16 });
  });

  /** A refused save can take more readings than the watch has, and a seventeenth pip would spill out of the bar. */
  test('lights no more pips than the watch has past sixteen', () => {
    const result = meterOf(19, true).lit;

    expect(result).toBe(16);
  });

  /** A refused save keeps the watch on its last layouts, so the bar has to say so even under sixteen. */
  test('turns red when the save was refused', () => {
    const result = meterOf(12, true);

    expect([result.level, result.line]).toEqual(['full', '12 of 16 plugin readings used. Too many readings to save. Remove a reading or a plugin panel.']);
  });
});

describe('placePanel', () => {
  /** A Place that taps through to a toast saying no room is worse than a greyed button that says why. */
  test('holds back a panel when the layout has no room', () => {
    // the Default starter fills every cell
    const full = storeWith(face.presets.default, 0);

    const result = placePanel(full, 0, { ...(draftFor(newEditId('1x2'), []) as PanelDef), id: 'p1' });

    expect(result).toEqual({ tile: null, reason: NO_ROOM });
  });
});

describe('complicationRows', () => {
  /** The tab always shows the five, so one missing would leave the wearer unable to reach its variations. */
  test('lists all five complications in order, picked or not', () => {
    const result = complicationRows(storeWith('', 0, picked(2)), 0).map((row) => [row.number, row.picked]);

    expect(result).toEqual([
      [1, true],
      [2, true],
      [3, false],
      [4, false],
      [5, false],
    ]);
  });

  /** A picked complication with no variation still needs every size to look at, or the wearer cannot see how it would look before making one. */
  test('gives a picked complication a tab at each size with nothing kept yet', () => {
    const result = complicationRows(storeWith('', 0, picked(1)), 0)[0].sizes.map((each) => [each.size, each.variation, each.panel.complication]);

    expect(result).toEqual([
      ['1x2', null, 1],
      ['1x4', null, 1],
      ['2x2', null, 1],
      ['2x4', null, 1],
    ]);
  });

  /** The tab with a variation shows that variation and says it is on the watch, so a look change lands on the panel the watch draws. */
  test('marks the size with a variation and the size on the watch', () => {
    const result = complicationRows(withVariation(), 0)[1].sizes.map((each) => [each.size, each.variation !== null, each.onWatch]);

    expect(result).toEqual([
      ['1x2', true, true],
      ['1x4', false, false],
      ['2x2', false, false],
      ['2x4', false, false],
    ]);
  });

  /** Delete takes a variation off every layout, so the tab on the watch has to say where else it sits. */
  test('says where else the size on the watch sits', () => {
    const start = withVariation();
    const id = start.doc.library[0].id as string;
    const doc = applyChange(face, { ...start.doc, night: 1 }, { type: 'place', layout: 1, tile: { kind: 'plugin', panel: id }, row: 0, col: 0 }).doc;

    const result = complicationRows({ ...start, doc }, 0)[1].sizes.map((each) => each.where);

    expect(result).toEqual(['on Night', '', '', '']);
  });

  /** A new variation kept from the editor has to show under its complication, unplaced, rather than land on the watch. */
  test('lists a variation added from the editor as not placed', () => {
    const start = storeWith('', 0);
    const draft = draftFor(newEditId('2x2', 3), start.doc.library) as PanelDef;
    const doc = saveOf(face, start.doc, draft, []).next;

    const result = complicationRows({ ...start, doc }, 0)[2].variations.map((each) => [each.size, each.where]);

    expect(result).toEqual([['2×2', 'not placed']]);
  });

  /** Taking a variation off the last layout must not lose its look, or placing it again starts over. */
  test('keeps a variation taken off its last layout', () => {
    const store = withVariation();
    const block = store.doc.layouts[0].blocks[0];
    const doc = applyChange(face, store.doc, { type: 'remove', layout: 0, id: block.id }).doc;

    const result = complicationRows({ ...store, doc }, 0)[1].variations.map((each) => [each.size, each.where]);

    expect(result).toEqual([['1×2', 'not placed']]);
  });

  /** The variation has to come back after the page closes, or the look the wearer gave it is gone on the next visit. */
  test('keeps an unplaced variation through a save and a reload', () => {
    const store = withVariation();
    const doc = applyChange(face, store.doc, { type: 'remove', layout: 0, id: store.doc.layouts[0].blocks[0].id }).doc;
    const read = readDoc(face, readPage(config as ClayConfigItem[], 'emery'), writeValues(face, doc).values, store.catalogue);

    const result = read.library.map((panel) => [panel.complication, panel.size]);

    expect(result).toEqual([[2, '1x2']]);
  });

  /** Delete is the one way a variation goes, and it has to take the panel off the watch with it. */
  test('drops a deleted variation from the card and the layout', () => {
    const store = withVariation();
    const doc = applyChange(face, store.doc, { type: 'deletePanel', id: store.doc.library[0].id as string }).doc;

    const result = [complicationRows({ ...store, doc }, 0)[1].variations.length, doc.layouts[0].blocks.length];

    expect(result).toEqual([0, 0]);
  });

  /** A copy of a variation sits at its size, and a second variation at one size is one the palette and picker never offer. */
  test('refuses to duplicate a variation', () => {
    const store = withVariation();

    const result = applyChange(face, store.doc, { type: 'duplicatePanel', id: store.doc.library[0].id as string }).doc;

    expect(result).toBe(store.doc);
  });

  /** A second variation at a size, as an import can bring in, filled a library slot that nothing on the page could open or delete. */
  test('lists a variation no size shows under its picked complication', () => {
    const store = withVariation();
    const twin = { ...store.doc.library[0], id: 'p9' };
    const doc = applyChange(face, store.doc, { type: 'library', library: [...store.doc.library, twin], note: '' }).doc;

    const result = complicationRows({ ...store, doc }, 0)[1].extra.map((each) => each.panel.id);

    expect(result).toEqual(['p9']);
  });

  /** A complication unassigned in the Pebble app still has its variations in the library and on layouts, and its card is the only place to delete them. */
  test('lists the variations of a complication left unassigned', () => {
    const store = withVariation();

    const result = complicationRows({ ...store, catalogue: picked(1) }, 0)[1];

    expect([result.picked, result.variations.map((each) => each.size)]).toEqual([false, ['1×2']]);
  });
});

describe('whereOf', () => {
  /** A layout with no job is still on the watch's list, so the wearer needs its name to find the panel. */
  test('names a layout with no job by its name', () => {
    const start = storeWith('', 0);
    const doc = applyChange(face, start.doc, { type: 'add', layout: 2, tile: { kind: 'complication', complication: 1, size: '1x2' } }).doc;

    const result = whereOf(doc, doc.library[0].id as string);

    expect(result).toBe('on Layout 3');
  });
});

describe('cardSummary', () => {
  /** A plugin panel following nothing yet, as the editor's New Panel makes it. */
  const HOME: PanelDef = { ...(draftFor(newEditId('1x2'), []) as PanelDef), id: 'p1', name: 'Home' };

  /** The card's line said on Day right before the badge saying it is on the open layout, the same place twice. */
  test('leaves the open layout to the badge and names only where else the panel sits', () => {
    const doc = applyChange(face, { ...emptyDoc(), night: 1 }, { type: 'savePanel', panel: HOME }).doc;
    const onDay = applyChange(face, doc, { type: 'place', layout: 0, tile: { kind: 'plugin', panel: 'p1' }, row: 0, col: 0 }).doc;
    const onBoth = applyChange(face, onDay, { type: 'place', layout: 1, tile: { kind: 'plugin', panel: 'p1' }, row: 0, col: 0 }).doc;

    const result = [cardSummary(onDay, HOME, 0), cardSummary(onBoth, HOME, 0)];

    expect(result).toEqual(['1×2 · 1 field', '1×2 · 1 field · on Night']);
  });
});

describe('a pick changed under a variation', () => {
  const BATTERY = { category: 'phone', item: 'battery', index: 0, property: 'level' };
  const STEPS = { category: 'health', item: 'today', index: 0, property: 'steps' };
  const page = readPage(config as ClayConfigItem[], 'emery');

  /** Complication 1 picked as the battery or the steps, as the Pebble app sets it. */
  function pickedAs(pick: typeof BATTERY, value: string): PanelCatalogue {
    return { plugins: [], copy: {}, complications: [{ number: 1, label: 'Complication 1', value, pick, reading: '' }] };
  }

  /** Complication 1 placed on the day layout by a tap while it shows the battery, with a goal set on it. */
  function placedOnBattery() {
    const catalogue = pickedAs(BATTERY, 'Phone: Battery');
    const start = storeWith('', 0, catalogue);
    const placed = applyChange(face, start.doc, { type: 'add', layout: 0, tile: stampedTile(catalogue, 1, '1x2') }).doc;
    const panel = placed.library[0];
    const doc = applyChange(face, placed, { type: 'savePanel', panel: { ...panel, gauges: [{ mode: 'goal', goal: 80, word: 'goal' }] } }).doc;

    return { ...start, doc };
  }

  /** A panel a tap makes has to remember its pick, or a later change of pick in the Pebble app goes unnoticed. */
  test('stamps a panel a tile makes with the pick it shows', () => {
    const result = placedOnBattery().doc.library[0].madeFor;

    expect(result).toEqual({ ...BATTERY, value: 'Phone: Battery' });
  });

  /** The whole point: a pick changed in the Pebble app since the last visit warns on the variation the next time the page opens, naming what to check. */
  test('warns on the next open after the pick changed between visits', () => {
    const steps = pickedAs(STEPS, 'Health: Steps');
    const doc = readDoc(face, page, writeValues(face, placedOnBattery().doc).values, steps);
    const panel = complicationRows({ face, doc, catalogue: steps, written: writeValues(face, doc) }, doc.day)[0].variations[0].panel;

    const result = warningOf({ ...panel, header: 'own' }, steps);

    expect(result).toBe('Made for Phone: Battery, now showing Health: Steps. Check its header text. Check its goal.');
  });

  /** A bar from the plugin follows the new reading on its own, so only a goal set for the old one needs checking. */
  test('leaves the goal out of the warning for a variation without one', () => {
    const result = warningOf({ ...placedOnBattery().doc.library[0], header: 'own', gauges: [{ mode: 'plugin' }] }, pickedAs(STEPS, 'Health: Steps'));

    expect(result).toBe('Made for Phone: Battery, now showing Health: Steps. Check its header text.');
  });

  /** With no text or goal of its own a variation shows the new pick as it should, so a sign there could never be cleared by looking. */
  test('says nothing on a variation with neither its own header text nor a goal', () => {
    const result = warningOf({ ...placedOnBattery().doc.library[0], header: 'field', gauges: [{ mode: 'plugin' }] }, pickedAs(STEPS, 'Health: Steps'));

    expect(result).toBe('');
  });

  /** Each variation warns until it is saved, so saving one must not clear the warning on another. */
  test('keeps the warning on a variation not saved since the pick changed', () => {
    const steps = pickedAs(STEPS, 'Health: Steps');
    const start = placedOnBattery();
    const draft = draftFor(newEditId('2x2', 1), start.doc.library, start.catalogue) as PanelDef;
    const two = saveOf(face, start.doc, draft, []).next;
    const saved = saveOf(face, two, restamped(two.library[0], steps), []).next;

    const result = saved.library.map((panel) => stampChange(panel, steps));

    expect(result).toEqual([null, { was: 'Phone: Battery', now: 'Health: Steps' }]);
  });
});

describe('placeComplication', () => {
  /** Place sits under a size tab, so it has to put the complication on at that size and no other. */
  test('places at the size its tab shows', () => {
    const store = storeWith('', 0);

    const result = placeComplication(store, 0, 2, '2x2').tile;

    expect(result).toEqual(stampedTile(store.catalogue, 2, '2x2'));
  });

  /** A Place that does nothing on a full watch reads as broken, so the card says why instead. */
  test('says why on a watch with no room', () => {
    const store = storeWith('1,0,0,4,1;2,1,0,4,1;4,2,0,4,1;5,3,0,4,1;6,4,0,4,1', 0);

    const result = placeComplication(store, 0, 2, '1x2');

    expect(result).toEqual({ tile: null, reason: NO_ROOM });
  });

  /** A bigger tab with no room has a smaller tab one tap away, so the line says a smaller size may fit. */
  test('points a bigger size at a smaller one', () => {
    const store = storeWith('1,0,0,4,1;2,1,0,4,1;4,2,0,4,1;5,3,0,4,1;6,4,0,4,1', 0);

    const result = placeComplication(store, 0, 2, '2x2').reason;

    expect(result).toBe(NO_ROOM + ' Or pick a smaller size.');
  });
});

describe('rowSize', () => {
  /** The row is what the wearer taps to change the complication on the watch, so it has to open at the size the watch shows. */
  test('opens at the size the open layout shows before a styled one', () => {
    const start = storeWith('', 0);
    const placed = applyChange(face, start.doc, { type: 'add', layout: 0, tile: { kind: 'complication', complication: 2, size: '2x2' } }).doc;
    const doc = saveOf(face, placed, draftFor(newEditId('1x2', 2), placed.library) as PanelDef, []).next;

    const result = rowSize(complicationRows({ ...start, doc }, 0)[1]).size;

    expect(result).toBe('2x2');
  });

  /** Off the open layout the row would otherwise picture a size the wearer never styled while a styled one waits further along. */
  test('opens at the first styled size while the open layout shows none', () => {
    const start = storeWith('', 0);
    const doc = saveOf(face, start.doc, draftFor(newEditId('1x4', 2), start.doc.library) as PanelDef, []).next;

    const result = rowSize(complicationRows({ ...start, doc }, 0)[1]).size;

    expect(result).toBe('1x4');
  });
});

describe('rowLine and sizeMark', () => {
  /** Complication 1 placed by a tap while it shows the battery with its own header text, then read again once the Pebble app picks the steps. */
  function changedPick() {
    const battery = { category: 'phone', item: 'battery', index: 0, property: 'level' };
    const steps = { category: 'health', item: 'today', index: 0, property: 'steps' };
    const was: PanelCatalogue = { plugins: [], copy: {}, complications: [{ number: 1, label: 'Complication 1', value: 'Phone: Battery', pick: battery, reading: '' }] };
    const now: PanelCatalogue = { plugins: [], copy: {}, complications: [{ number: 1, label: 'Complication 1', value: 'Health: Steps', pick: steps, reading: '' }] };
    const start = storeWith('', 0, was);
    const placed = applyChange(face, start.doc, { type: 'add', layout: 0, tile: stampedTile(was, 1, '1x2') }).doc;
    const doc = applyChange(face, placed, { type: 'savePanel', panel: { ...placed.library[0], header: 'own', ownText: 'BATT' } }).doc;

    return complicationRows({ ...start, doc, catalogue: now }, 0)[0];
  }

  /** The row is all the tab shows, so without the sign a changed pick is only found by opening every complication. */
  test('leads the row with a warning sign once a pick changed', () => {
    const result = rowLine(changedPick());

    expect(result).toBe('⚠\u00a0Health: Steps');
  });

  /** The size tabs have to say which size the warning is on, or the wearer taps through every size to find it. */
  test('marks the size whose pick changed', () => {
    const result = changedPick().sizes.map(sizeMark);

    expect(result).toEqual(['⚠ On Watch', undefined, undefined, undefined]);
  });
});

describe('Place on the Plugins page', () => {
  /** The watch is out of view on this page, so without a toast a stray Place goes on with no way back but finding it. */
  test('names what went on with Undo, and one Undo takes it off', () => {
    const reduce = makeReducer(face);
    const start = startState(emptyDoc());
    const tile = stampedTile(picked(4), 2, '1x2');
    const placed = reduce(start, { type: 'change', change: { type: 'add', layout: 0, tile, note: placedLine(start.history.now, 0, 'Complication 2') } });

    const result = [placed.toast, reduce(placed, { type: 'undo' }).history.now.layouts[0].blocks.length];

    expect(result).toEqual([{ text: 'Placed Complication 2 on Layout 1', undo: true }, 0]);
  });
});
