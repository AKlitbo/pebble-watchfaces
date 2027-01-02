/**
 * Specs for the Doc's changes.
 *
 * The ones worth pinning are where a wearer's layout could end up wrong without a word: a drop on a
 * taken spot, a move that leaves its old spot taken, and a deleted plugin panel left on a layout naming a
 * panel the library no longer has. The library edits under them have their own specs in the settings plugin.
 * A swap joins them, since it has to keep the old spot and refuse what
 * does not fit there. A panel let go where it already sits has to change nothing, or a drag back to where it
 * started leaves an undo step that does nothing. A plugin panel's Header Off then On has to bring back the
 * header it had, and its look toggles must not touch the panels sharing its complication. The toast after a
 * swap, a removal, or a delete names the panel, since a drag off the watch can catch the wrong one.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../../../../watchfaces/gridlock/src/settings-app/face';
import { face as sidereel } from '../../../../../../watchfaces/sidereel/src/settings-app/face';
import { COMPLICATION_PLACED, SIZE_ON_WATCH, applyChange, panelSizes, placedFrom, sizeNote } from './doc';
import type { PanelKitFace } from './doc';
import type { PanelDef } from '../../../../paf/ts/readings/plugin-panels';
import { makeReducer, startState } from './store';
import { headerBack } from '../../../../paf/plugins/settings/app/plugins/ports';
import { NUMBERS_FULL } from '../../../../paf/plugins/settings/app/plugins/model';
import type { State } from './store';
import { docOf, emptyDoc } from '../../testing/fixtures';

/** A plain plugin panel with nothing picked. */
const PANEL = { id: 'p1', name: 'Home', size: '1x2' as const, style: 'big' as const, header: 'name' as const, ownText: '', colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' } };

/** A Doc whose first layout holds these blocks. */
function docWith(text: string): PanelKitFace {
  const doc = emptyDoc();

  doc.layouts[0] = { ...doc.layouts[0], blocks: placedFrom(face.parse(text)) };

  return doc;
}

describe('place and move', () => {
  /** A drop on a taken spot would stack two panels where the watch draws one. */
  test('refuses a panel dropped on a taken spot', () => {
    const doc = docWith('2,0,0,2,1');

    const result = applyChange(face, doc, { type: 'place', layout: 0, tile: { kind: 'module', module: 3, size: '1x2' }, row: 0, col: 0 });

    expect(result.doc).toBe(doc);
  });

  /** A move that kept its old spot taken would leave a hole nothing can be dropped into. */
  test('frees the old spot once a panel moves', () => {
    const doc = docWith('2,0,0,2,1');
    const id = doc.layouts[0].blocks[0].id;
    const moved = applyChange(face, doc, { type: 'move', layout: 0, id, row: 2, col: 2 }).doc;

    const result = applyChange(face, moved, { type: 'place', layout: 0, tile: { kind: 'module', module: 3, size: '1x2' }, row: 0, col: 0 });

    expect(result.doc.layouts[0].blocks).toHaveLength(2);
  });

  /** A panel dragged back to its own spot would leave an undo step that does nothing and send the watch a save. */
  test('changes nothing for a panel let go where it already sits', () => {
    const doc = docWith('2,0,0,2,1');
    const id = doc.layouts[0].blocks[0].id;

    const result = applyChange(face, doc, { type: 'move', layout: 0, id, row: 0, col: 0 });

    expect(result.doc).toBe(doc);
  });

  /** The watch draws a built-in panel once a layout, so a second copy at another size would sit there blank. */
  test('refuses a built-in panel that is already on the layout', () => {
    const doc = docWith('2,0,0,2,1');

    const result = applyChange(face, doc, { type: 'place', layout: 0, tile: { kind: 'module', module: 2, size: '2x2' }, row: 1, col: 0 });

    expect([result.doc, result.note]).toEqual([doc, 'That panel is already on this layout.']);
  });

  /** A tap on a full layout has to say why nothing happened rather than doing nothing. */
  test('says there is no room when a tap finds no free spot', () => {
    const doc = docWith('1,0,0,4,2;2,2,0,4,1;3,3,0,4,2');

    const result = applyChange(face, doc, { type: 'add', layout: 0, tile: { kind: 'module', module: 2, size: '1x2' } });

    expect(result.note).toBe('No room on the watch. Swap or remove a panel first.');
  });

  /** A full layout at a bigger size can still take a smaller panel, so only there is a smaller size worth offering. */
  test('offers a smaller size only when a smaller one exists', () => {
    const doc = docWith('1,0,0,4,2;2,2,0,4,1;3,3,0,4,2');

    const result = applyChange(face, doc, { type: 'add', layout: 0, tile: { kind: 'module', module: 4, size: '2x4' } });

    expect(result.note).toBe('No room on the watch. Swap or remove a panel first. Or pick a smaller size.');
  });
});

describe('plugin panels', () => {
  /** A layout naming a deleted panel would send the watch a number with no record behind it. */
  test('takes a deleted panel off every layout', () => {
    const doc = emptyDoc();
    const panel = { id: 'p1', name: 'Home', size: '1x2' as const, style: 'big' as const, header: 'name' as const, ownText: '', colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' } };
    let next = applyChange(face, doc, { type: 'savePanel', panel }).doc;

    next = applyChange(face, next, { type: 'place', layout: 0, tile: { kind: 'plugin', panel: 'p1' }, row: 0, col: 0 }).doc;
    next = applyChange(face, next, { type: 'place', layout: 1, tile: { kind: 'plugin', panel: 'p1' }, row: 0, col: 0 }).doc;

    const result = applyChange(face, next, { type: 'deletePanel', id: 'p1' }).doc;

    expect(result.layouts.map((layout) => layout.blocks.length)).toEqual([0, 0, 0, 0, 0]);
  });

  /** The library store holds 48 panels, so a complication's new variation would be cut off the next time the page reads it back. */
  test('refuses a complication with no panel yet once the library is full', () => {
    const full = { ...emptyDoc(), library: Array.from({ length: 48 }, (_, index) => ({ ...PANEL, id: 'p' + index })) };

    const result = applyChange(face, full, { type: 'place', layout: 0, tile: { kind: 'complication', complication: 1, size: '1x2' }, row: 0, col: 0 });

    expect([result.doc, result.note]).toEqual([full, 'The library holds up to 48 panels.']);
  });
});

describe('swap', () => {
  /** A swapped panel that moved to the first free spot would leave the hole the wearer meant to fill. */
  test('puts the new panel in the old one\'s spot', () => {
    const doc = docWith('2,0,0,2,1;3,0,2,2,1');
    const id = doc.layouts[0].blocks[1].id;

    const result = applyChange(face, doc, { type: 'swap', layout: 0, id, tile: { kind: 'module', module: 4, size: '1x2' } }).doc.layouts[0].blocks.map((block) => [block.module, block.row, block.col]);

    expect(result).toEqual([
      [2, 0, 0],
      [4, 0, 2],
    ]);
  });

  /** A wider panel swapped into a half width spot would overlap its neighbour on the watch. */
  test('refuses a panel that does not fit the spot', () => {
    const doc = docWith('2,0,0,2,1;3,0,2,2,1');
    const id = doc.layouts[0].blocks[1].id;

    const result = applyChange(face, doc, { type: 'swap', layout: 0, id, tile: { kind: 'module', module: 4, size: '1x4' } });

    expect([result.doc, result.note]).toEqual([doc, 'That panel does not fit in this slot.']);
  });

  /** The watch draws a built-in panel once a layout, so swapping in one already there would leave a blank. */
  test('refuses a built-in panel already on the layout', () => {
    const doc = docWith('2,0,0,2,1;3,0,2,2,1');
    const id = doc.layouts[0].blocks[1].id;

    const result = applyChange(face, doc, { type: 'swap', layout: 0, id, tile: { kind: 'module', module: 2, size: '1x2' } });

    expect([result.doc, result.note]).toEqual([doc, 'That panel is already on this layout.']);
  });
});

describe('the toast names the panel', () => {
  /** A toast saying only the panel leaves the wearer checking the watch to see which one a drag caught. */
  test.each([
    ['a removed built-in panel', (doc: PanelKitFace) => applyChange(face, doc, { type: 'remove', layout: 0, id: doc.layouts[0].blocks[0].id }), 'Removed Battery'],
    ['a swapped in built-in panel', (doc: PanelKitFace) => applyChange(face, doc, { type: 'swap', layout: 0, id: doc.layouts[0].blocks[1].id, tile: { kind: 'module', module: 4, size: '1x2' } }), 'Swapped in Temperature'],
    ['a removed plugin panel', (doc: PanelKitFace) => applyChange(face, doc, { type: 'remove', layout: 0, id: doc.layouts[0].blocks[2].id }), 'Removed Home'],
    ['a deleted plugin panel', (doc: PanelKitFace) => applyChange(face, doc, { type: 'deletePanel', id: 'p1' }), 'Deleted Home'],
  ])('for %s', (_, act, expected) => {
    const doc = applyChange(face, { ...docWith('2,0,0,2,1;3,0,2,2,1'), library: [PANEL] }, { type: 'place', layout: 0, tile: { kind: 'plugin', panel: 'p1' }, row: 1, col: 0 }).doc;

    const result = act(doc).note;

    expect(result).toBe(expected);
  });
});

describe('the theme of a layout from Custom', () => {
  /** Mono written as Mono before the watch had the new Look string would leave the layout plain until the save landed. */
  test('changes nothing when Mono is picked', () => {
    const doc = docWith('2,0,0,2,1');

    doc.layouts[0] = { ...doc.layouts[0], theme: 0, fromCustom: true };

    const result = applyChange(face, doc, { type: 'theme', layout: 0, theme: 0 }).doc;

    expect(result).toBe(doc);
  });

  /** Once the wearer picks another theme, the layout is theirs, and writing it back as Custom would undo the pick. */
  test('stops writing Custom once another theme is picked', () => {
    const doc = docWith('2,0,0,2,1');

    doc.layouts[0] = { ...doc.layouts[0], theme: 0, fromCustom: true };

    const result = applyChange(face, doc, { type: 'theme', layout: 0, theme: 1 }).doc.layouts[0];

    expect([result.theme, result.fromCustom]).toEqual([1, undefined]);
  });
});

describe('the style', () => {
  /** Each layout keeps its own style, so a pick on one must leave the rest as they were. */
  test('changes the one layout and keeps its theme', () => {
    const doc = docWith('2,0,0,2,1');

    doc.layouts[0] = { ...doc.layouts[0], theme: 3 };

    const result = applyChange(sidereel, doc, { type: 'style', layout: 0, style: 8 }).doc.layouts;

    expect(result.map((layout) => layout.style)).toEqual([8, 0, 0, 0, 0]);
    expect(result[0].theme).toBe(3);
  });
});

describe('jobs', () => {
  /** The watch always draws a day layout, so the day job can move but never come off. */
  test('refuses to take the day job off', () => {
    const doc = emptyDoc();

    const result = applyChange(face, doc, { type: 'role', role: 'day', layout: -1 });

    expect(result.doc.day).toBe(0);
  });
});

describe('clear and clear all', () => {
  /** A doc whose second layout is named Work, wears a panel, and does the night and Quiet Time jobs. */
  function workDoc(): PanelKitFace {
    const doc = docWith('2,0,0,2,1');

    doc.layouts[1] = { ...doc.layouts[1], name: 'Work', blocks: placedFrom(face.parse('3,0,0,2,1')) };

    return { ...doc, night: 1, quiet: 1 };
  }

  /** A cleared layout that kept its name and jobs would send the watch an empty grid for the night under its old name. */
  test('empties a layout whole, its name and jobs with its panels', () => {
    const doc = workDoc();

    const result = applyChange(face, doc, { type: 'clear', layout: 1 }).doc;

    expect([result.layouts[1].blocks, result.layouts[1].name, result.night, result.quiet]).toEqual([[], '', -1, -1]);
  });

  /** The watch always wears a Day layout, so clearing it would leave the watch nothing to show by day. */
  test('refuses to clear the Day layout', () => {
    const doc = workDoc();

    const result = applyChange(face, doc, { type: 'clear', layout: 0 });

    expect(result.doc).toBe(doc);
  });

  /** Clear All on Build only takes the panels off, so the layout keeps the name and the jobs the wearer gave it. */
  test('takes every panel off and keeps the name and jobs', () => {
    const doc = workDoc();

    const result = applyChange(face, doc, { type: 'clearAll', layout: 1 });

    expect([result.doc.layouts[1].blocks, result.doc.layouts[1].name, result.doc.night, result.note]).toEqual([[], 'Work', 1, 'Cleared every panel']);
  });
});

describe('panelLook', () => {
  const reduce = makeReducer(face);

  /** A State whose library holds one panel with this header. */
  function stateWithHeader(header: PanelDef['header']): State {
    return startState(docOf({ ...emptyDoc(), library: [{ ...PANEL, header }] }));
  }

  /** Header Off then On from the sheet or Look, the way both send it. */
  function offThenOn(state: State): PanelDef['header'] {
    const off = reduce(state, { type: 'change', change: { type: 'panelLook', id: 'p1', look: { header: 'off' } } });
    const panel = off.history.now.face.library[0];
    const on = reduce(off, { type: 'change', change: { type: 'panelLook', id: 'p1', look: { header: headerBack(off, panel) } } });

    return on.history.now.face.library[0].header;
  }

  /** A wearer who turns a complication's field header off and on again has to get the field back, not the panel's name. */
  test.each(['field', 'own'] as const)('brings back a %s header after Header Off then On', (header) => {
    const result = offThenOn(stateWithHeader(header));

    expect(result).toBe(header);
  });

  /** A panel saved with no header has nothing to bring back, so Header On shows its name. */
  test('gives a panel that never had a header its name', () => {
    const result = offThenOn(stateWithHeader('off'));

    expect(result).toBe('name');
  });

  /**
   * A complication's header names its field, as a new one starts. After a reload nothing is kept, and
   * bringing back its name instead would title it Complication 2 on the watch.
   */
  test('gives a complication with nothing kept its field header', () => {
    const state = startState(docOf({ ...emptyDoc(), library: [{ ...PANEL, header: 'off', complication: 2 }] }));

    const result = headerBack(state, state.history.now.face.library[0]);

    expect(result).toBe('field');
  });

  /**
   * The toggle changes the look only. Saving the whole panel would also share its gauge out to every panel
   * following the same complication, so a header tap could quietly change another panel's bar.
   */
  test('leaves the gauges of panels sharing the complication alone', () => {
    const first = { ...PANEL, complication: 1, header: 'field' as const, gauges: [{ mode: 'goal' as const, goal: 10 }] };
    const second = { ...PANEL, id: 'p2', complication: 1, header: 'field' as const, gauges: [{ mode: 'off' as const }] };
    const doc = { ...emptyDoc(), library: [first, second] };

    const result = applyChange(face, doc, { type: 'panelLook', id: 'p1', look: { header: 'off', border: false } }).doc.library;

    expect(result).toEqual([{ ...first, header: 'off', border: false }, second]);
  });
});

describe('one plugin panel a layout', () => {
  /** A layout with the Home plugin panel on it in the top left. */
  function withPanel(): PanelKitFace {
    return applyChange(face, { ...emptyDoc(), library: [PANEL] }, { type: 'place', layout: 0, tile: { kind: 'plugin', panel: 'p1' }, row: 0, col: 0 }).doc;
  }

  /**
   * A copy reads the same slots, so it only shows the same readings twice. A tap on the palette tile placed a
   * second and a third copy of one panel on a layout while its tile already said On.
   */
  test('refuses a second copy by tap', () => {
    const doc = withPanel();

    const result = applyChange(face, doc, { type: 'add', layout: 0, tile: { kind: 'plugin', panel: 'p1' } });

    expect([result.doc, result.note]).toEqual([doc, 'That panel is already on this layout.']);
  });

  /** Swapping some other panel for one already on the layout would put it on twice. */
  test('refuses a swap that would make a second copy', () => {
    const doc = applyChange(face, withPanel(), { type: 'place', layout: 0, tile: { kind: 'module', module: 3, size: '1x2' }, row: 1, col: 0 }).doc;
    const other = doc.layouts[0].blocks[1].id;

    const result = applyChange(face, doc, { type: 'swap', layout: 0, id: other, tile: { kind: 'plugin', panel: 'p1' } }).note;

    expect(result).toBe('That panel is already on this layout.');
  });
});

describe('one complication a layout', () => {
  /** A layout with Complication 1 on it at Small, in the top left. */
  function withComplication(): PanelKitFace {
    return applyChange(face, emptyDoc(), { type: 'place', layout: 0, tile: { kind: 'complication', complication: 1, size: '1x2' }, row: 0, col: 0 }).doc;
  }

  /** Every variation reads the one slot, so a second copy at another size would only show the same reading twice. */
  test('refuses a second copy at another size', () => {
    const doc = withComplication();

    const result = applyChange(face, doc, { type: 'place', layout: 0, tile: { kind: 'complication', complication: 1, size: '2x2' }, row: 2, col: 0 });

    expect([result.doc, result.note]).toEqual([doc, COMPLICATION_PLACED]);
  });

  /** A tap places through add, so it has to hold back the same second copy a drop does. */
  test('refuses a second copy by tap', () => {
    const doc = withComplication();

    const result = applyChange(face, doc, { type: 'add', layout: 0, tile: { kind: 'complication', complication: 1, size: '1x4' } }).note;

    expect(result).toBe(COMPLICATION_PLACED);
  });

  /** Swapping some other panel for a complication already on the layout would put it on twice. */
  test('refuses a swap that would make a second copy', () => {
    const doc = applyChange(face, withComplication(), { type: 'place', layout: 0, tile: { kind: 'module', module: 3, size: '1x2' }, row: 1, col: 0 }).doc;
    const other = doc.layouts[0].blocks[1].id;

    const result = applyChange(face, doc, { type: 'swap', layout: 0, id: other, tile: { kind: 'complication', complication: 1, size: '1x2' } }).note;

    expect(result).toBe(COMPLICATION_PLACED);
  });

  /** Swap on the complication's own panel is how the wearer trades one variation for another, so it must go through. */
  test('lets a swap trade one variation for another', () => {
    const doc = withComplication();
    const own = doc.layouts[0].blocks[0].id;

    const result = applyChange(face, doc, { type: 'swap', layout: 0, id: own, tile: { kind: 'complication', complication: 1, size: '1x4' } }).doc.layouts[0].blocks.map((block) => [block.w, block.h]);

    expect(result).toEqual([[4, 1]]);
  });

  /** The rule is per layout, so the night layout can show the same complication as the day. */
  test('lets another layout have the same complication', () => {
    const doc = withComplication();

    const result = applyChange(face, doc, { type: 'place', layout: 1, tile: { kind: 'complication', complication: 1, size: '2x2' }, row: 0, col: 0 }).doc.layouts[1].blocks.length;

    expect(result).toBe(1);
  });
});

describe('resizing a plugin panel in place', () => {
  const reduce = makeReducer(face);
  /** Complication 1 at Small with its own look and gauge, as the wearer styled it. */
  const STYLED = { ...PANEL, complication: 1, header: 'field' as const, colours: { accent: '#FF5500', value: 'theme', icon: 'theme', sub: '#AAAAAA', background: 'theme' }, border: false, gauges: [{ mode: 'goal' as const, goal: 10 }], number: 3 };

  /** A Doc whose first layout holds the styled complication in the top left, and the library these panels. */
  function placedWith(library: PanelDef[]): PanelKitFace {
    const doc = { ...emptyDoc(), library };

    return applyChange(face, doc, { type: 'place', layout: 0, tile: { kind: 'plugin', panel: library[0].id as string }, row: 0, col: 0 }).doc;
  }

  /** The first layout's first block after a resize, and the library panel it shows. */
  function resized(doc: PanelKitFace, size: '1x2' | '1x4' | '2x2' | '2x4') {
    const outcome = applyChange(face, doc, { type: 'resize', layout: 0, id: doc.layouts[0].blocks[0].id, size });
    const block = outcome.doc.layouts[0].blocks[0];

    return { outcome, block, panel: outcome.doc.library.find((each) => each.id === block.plugin) };
  }

  /** A styled variation at that size would be lost behind a fresh copy, and dropping the one it leaves would lose that styling too. */
  test('moves a complication to its variation at that size when there is one', () => {
    const wide = { ...PANEL, id: 'p2', size: '1x4' as const, complication: 1, colours: { accent: '#00AAFF', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' } };
    const doc = placedWith([STYLED, wide]);

    const result = resized(doc, '1x4');

    expect([result.block.plugin, result.block.w, result.outcome.doc.library]).toEqual(['p2', 4, [STYLED, wide]]);
  });

  /** Each size tried would leave its variation behind, and a few taps would fill the 48 the library holds. */
  test('drops the variation it leaves when nothing else places it', () => {
    let doc = placedWith([STYLED]);

    for (const size of ['2x2', '1x4', '2x4', '1x2'] as const) {
      doc = resized(doc, size).outcome.doc;
    }

    const result = doc.library.map((panel) => panel.size);

    expect(result).toEqual(['1x2']);
  });

  /** The night layout still shows the variation, so taking it out of the library would blank that slot. */
  test('keeps the variation it leaves while another layout places it', () => {
    const doc = applyChange(face, placedWith([STYLED]), { type: 'place', layout: 1, tile: { kind: 'plugin', panel: 'p1' }, row: 0, col: 0 }).doc;

    const result = resized(doc, '2x2').outcome.doc.library.map((panel) => panel.id);

    expect(result).toEqual(['p1', 'p2']);
  });

  /** Both two-row sizes draw Rows, so a move between them must leave the wearer's style as it is. */
  test('keeps Rows between two-row sizes', () => {
    const doc = placedWith([{ ...PANEL, size: '2x2', style: 'rows' }]);

    const result = resized(doc, '2x4').panel?.style;

    expect(result).toBe('rows');
  });

  /** The night layout keeps the old variation's number, so a copy past the sixteenth would leave a slot blank on the watch. */
  test('refuses a new variation that would need a seventeenth watch number', () => {
    const others = Array.from({ length: 15 }, (each, index) => ({ ...PANEL, id: 'q' + index }));
    const twice = applyChange(face, placedWith([STYLED, ...others]), { type: 'place', layout: 1, tile: { kind: 'plugin', panel: 'p1' }, row: 0, col: 0 }).doc;
    const doc = { ...twice, layouts: twice.layouts.map((layout, index) => (index === 2 ? { ...layout, blocks: others.map((panel) => ({ id: 'on-' + panel.id, module: 0, row: 0, col: 0, w: 2, h: 1, plugin: panel.id })) } : layout)) };

    const result = resized(doc, '2x2').outcome;

    expect([result.doc, result.note]).toEqual([doc, NUMBERS_FULL]);
  });

  /** A copy at the new size that dropped the look would undo the wearer's styling the moment they tapped a size. */
  test('copies the colours, border, and gauge into a new variation', () => {
    const doc = placedWith([STYLED]);

    const result = resized(doc, '2x2').panel;

    expect(result).toMatchObject({ size: '2x2', complication: 1, colours: STYLED.colours, border: false, gauges: STYLED.gauges });
  });

  /** A copy keeping the watch number would make two library panels claim one slot on the watch. */
  test('gives the new variation no watch number of its own yet', () => {
    const doc = placedWith([STYLED]);

    const result = resized(doc, '2x2').panel;

    expect([result?.id, result?.number]).toEqual(['p2', undefined]);
  });

  /** The swap and the new variation land as one change, so one Undo has to take both back. */
  test('takes back the block and the new variation with one undo', () => {
    const state = startState(docOf(placedWith([STYLED])));
    const tapped = reduce(state, { type: 'change', change: { type: 'resize', layout: 0, id: state.history.now.face.layouts[0].blocks[0].id, size: '2x2' } });

    const result = reduce(tapped, { type: 'undo' });

    expect([tapped.toast, result.history.now]).toEqual([{ text: 'Resized Home to Big', undo: true }, state.history.now]);
  });

  /** A size that runs into another panel would overlap two panels on the watch. */
  test('refuses a size that does not fit the slot', () => {
    const doc = applyChange(face, placedWith([STYLED]), { type: 'place', layout: 0, tile: { kind: 'module', module: 3, size: '1x2' }, row: 1, col: 0 }).doc;

    const result = resized(doc, '2x2').outcome;

    expect([result.doc, result.note]).toEqual([doc, 'No room for that size here. Move the panel or make room first.']);
  });

  /** A plugin panel placed once has only the one block following its size, so both can change together. */
  test('resizes a plugin panel placed in one slot', () => {
    const doc = placedWith([PANEL]);

    const result = resized(doc, '1x4');

    expect([result.block.w, result.panel?.size, result.outcome.doc.library.length]).toEqual([4, '1x4', 1]);
  });

  /** A second block would stay at the old size while the library panel moved, and the watch would draw it the wrong shape. */
  test('leaves a plugin panel placed in two slots at its size', () => {
    const doc = applyChange(face, placedWith([PANEL]), { type: 'place', layout: 1, tile: { kind: 'plugin', panel: 'p1' }, row: 0, col: 0 }).doc;

    const result = resized(doc, '1x4').outcome;

    expect([result.doc, panelSizes(doc, 'p1')]).toEqual([doc, ['1x2']]);
  });

  /** A smaller size would cut fields the wearer picked, so a size chip only offers sizes that hold them all. */
  test('offers a plugin panel only the sizes that hold all its fields', () => {
    const from = { plugin: { uuid: 'u', name: 'Home' }, source: 'home/sensor', instance: { id: '#0', label: 'Living Room' }, fields: ['temp', 'humidity'] };
    const doc = placedWith([{ ...PANEL, size: '1x4', from }]);

    const result = panelSizes(doc, 'p1');

    expect(result).toEqual(['1x4', '2x2', '2x4']);
  });
});

describe('colours', () => {
  /** An Apply in the picker that changes nothing made an undo step and closed the opening Bring Back for good. */
  test('leaves the PanelKitFace as it is when the colours match what the panel has', () => {
    const doc: PanelKitFace = { ...emptyDoc(), colors: { 2: { accent: 0xf0, value: null, icon: null, subtitle: null } } };

    const result = applyChange(face, doc, { type: 'colours', module: 2, record: { accent: 0xf0, value: null, icon: null, subtitle: null } }).doc;

    expect(result).toBe(doc);
  });
});

describe('sizeNote', () => {
  /** Three Rows fields from one room, placed once at Big. */
  const ROWS = { ...PANEL, size: '2x2' as const, style: 'rows' as const, from: { plugin: { uuid: 'u', name: 'Home' }, source: 'sensor/room', instance: { id: '#0', label: 'Lounge' }, fields: ['a', 'b', 'c'] } };

  /** A placed panel in one slot, as the editor sees it. */
  function placedOnce(onFace: typeof face): PanelKitFace {
    return applyChange(onFace, { ...emptyDoc(), library: [ROWS] }, { type: 'place', layout: 0, tile: { kind: 'plugin', panel: 'p1' }, row: 0, col: 0 }).doc;
  }

  /** Sidereel's sheet has no Size card for three fields, so pointing there sent the wearer looking for a control that is not drawn. */
  test('says to remove fields when no other size the face takes holds them', () => {
    const result = sizeNote(sidereel, placedOnce(sidereel), ROWS);

    expect(result).toBe('Remove fields to make it Small.');
  });

  /** Gridlock's Big Wide holds three fields, so its sheet does offer another size. */
  test('points to the sheet when another size holds the fields', () => {
    const result = sizeNote(face, placedOnce(face), ROWS);

    expect(result).toBe(SIZE_ON_WATCH);
  });
});
