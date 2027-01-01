/**
 * Specs for the store's reducer, the part that keeps the page honest around undo.
 *
 * A toast's Undo has to take back the change it names and nothing later, an undo that takes a panel away
 * has to take its editor with it, and keeping the watch in view is no undo step. Look opened at a panel has
 * to know which panel's card to bring into view, with the sheet that sent it there gone. The opening line with
 * Bring Back is the only way back for colours an older Look string left off, so it has to stay up through a refused
 * drop or a header switch, and give way to a change that takes something away, whose own Undo has to show.
 * Undoing that change has to bring the offer back and redoing it has to take it away again, and a plain line over
 * it has to give it back once the line goes. Only its own close turns it down for good.
 *
 * A Reset to Theme, a card's Reset Colours, and a header or border switch wipe a pick the wearer made, so each is one
 * undo step whose toast names it and offers Undo, and so is Bring Back.
 *
 * The card the plugin editor closes on wears a tint for a moment. It has to go once the wearer leaves Plugins or taps a
 * tab, or it greets a later visit, and go as the editor opens again, or a card edited twice never tints the second time.
 *
 * An undo or a redo on another layout than the open one has to open that layout, or the step looks like it did
 * nothing.
 *
 * Undo rests while the plugin editor is open, since its draft is not in the history. A complication variation
 * deleted from the editor's menu leaves the editor open on the next one, so that delete is the one step Undo
 * still takes back there, and the editor goes back to the variation it brings back.
 *
 * A tile tapped on Build rings the panel where it lands, once. The ring has to let go on the next step, or the
 * panel rings again whenever its layout draws it anew.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../gridlock/src/settings-app/main';
import { placedFrom } from './doc';
import { TOAST_MS, makeReducer, pinned, startState, toastLasts } from './store';
import { migrateLook, openingToast } from './migrate';
import type { State } from './store';
import { docOf, emptyDoc } from '../testing/fixtures';

const reduce = makeReducer(face);

/** Red on an accent, as the appearance string keeps it. */
const RED = { accent: 0xf0, value: null, icon: null, subtitle: null };

/** Big Hour's id. */
const BIG_HOUR = 53;

/** A state whose first layout holds these blocks. */
function stateWith(text: string): State {
  const doc = emptyDoc();

  doc.layouts[0] = { ...doc.layouts[0], blocks: placedFrom(face.parse(text)) };

  return startState(docOf(doc));
}

describe('makeReducer', () => {
  /** A toast left up through a later change would undo that later change while naming the earlier one. */
  test('clears the toast on a later change', () => {
    const start = stateWith('2,0,0,2,1');
    const removed = reduce(start, { type: 'change', change: { type: 'remove', layout: 0, id: start.history.now.face.layouts[0].blocks[0].id } });

    const result = reduce(removed, { type: 'change', change: { type: 'rename', layout: 0, name: 'Work' } }).toast;

    expect(result).toBe(null);
  });

  /** A starter wipes the layout the wearer built, so without Undo one stray tap in the Layouts sheet loses it. */
  test('offers Undo after a starter replaces the layout', () => {
    const start = stateWith('2,0,0,2,1');

    const result = reduce(start, { type: 'change', change: { type: 'start', layout: 0, starter: face.starters[0].id } }).toast;

    expect(result).toEqual({ text: 'Started from ' + face.starters[0].name, undo: true });
  });

  /** A copy from another layout wipes the open one, so its toast's single Undo has to bring the whole layout back. */
  test('takes back a copy from another layout in one undo', () => {
    const start = stateWith('2,0,0,2,1');
    const before = start.history.now.face.layouts[1].blocks;
    const copied = reduce(start, { type: 'change', change: { type: 'importLayout', layout: 1, blocks: placedFrom(start.history.now.face.layouts[0].blocks), note: 'Copied from Layout 1' } });

    const result = reduce(copied, { type: 'undo' }).history.now.face.layouts[1].blocks;

    expect([copied.toast, copied.history.now.face.layouts[1].blocks.length, result]).toEqual([{ text: 'Copied from Layout 1', undo: true }, 1, before]);
  });

  /** A plugin panel import replaces the whole panel list, so without Undo one wrong paste loses every panel. */
  test('offers Undo after a plugin panel import', () => {
    const start = stateWith('');

    const result = reduce(start, { type: 'change', change: { type: 'library', library: [], note: 'Imported 0 panels' } }).toast;

    expect(result).toEqual({ text: 'Imported 0 panels', undo: true });
  });

  /** The editor's draft is not in the history, so an undo from the toast while it is open took back a change the draft was built on. */
  test('rests undo while the plugin editor is open', () => {
    const start = stateWith('2,0,0,2,1');
    const removed = reduce(start, { type: 'change', change: { type: 'remove', layout: 0, id: start.history.now.face.layouts[0].blocks[0].id } });
    const editing = { ...removed, editing: 'new:1x2' };

    const result = reduce(editing, { type: 'undo' });

    expect(result).toBe(editing);
  });

  /** Undo rests while the editor is open, so a toast left up with Undo showed a button that did nothing. */
  test('drops a toast offering Undo when the plugin editor opens', () => {
    const start = stateWith('2,0,0,2,1');
    const removed = reduce(start, { type: 'change', change: { type: 'remove', layout: 0, id: start.history.now.face.layouts[0].blocks[0].id } });

    const result = reduce(removed, { type: 'edit', id: 'new:1x2' }).toast;

    expect(result).toBe(null);
  });

  /** A sheet left open on a panel an undo took away would draw nothing and change nothing. */
  test('lets go of a selected panel once an undo takes it away', () => {
    const added = reduce(startState(docOf(emptyDoc())), { type: 'change', change: { type: 'add', layout: 0, tile: { kind: 'module', module: 2, size: '1x2' } } });
    const selected = reduce(added, { type: 'select', id: added.history.now.face.layouts[0].blocks[0].id });

    const result = reduce(selected, { type: 'undo' }).selected;

    expect(result).toBe(null);
  });

  /** Keeping the watch in view is how the page looks, so Undo has to skip it and take back the last real change. */
  test('keeps the pin out of the undo history', () => {
    const renamed = reduce(startState(docOf(emptyDoc())), { type: 'change', change: { type: 'rename', layout: 0, name: 'Work' } });
    const pin = reduce(renamed, { type: 'set', update: pinned(true) });

    const result = reduce(pin, { type: 'undo' }).history.now.face;

    expect([result.layouts[0].name, result.pin]).toEqual(['', true]);
  });

  /** The plugin editor holds a draft, so tapping a panel on the pinned watch must not close it and lose the draft. */
  test('keeps the plugin editor open when a panel on the watch is picked', () => {
    const start = { ...stateWith('2,0,0,2,1'), editing: 'new:1x2' };

    const result = reduce(start, { type: 'select', id: start.history.now.face.layouts[0].blocks[0].id }).editing;

    expect(result).toBe('new:1x2');
  });

  /** Back from an editor opened on the builder has to go straight to the builder, which needs to know where it opened. */
  test('opens the plugin editor on its page and says where it came from', () => {
    const fromBuilder = reduce(stateWith(''), { type: 'edit', id: 'new:1x2' });
    const fromArea = reduce({ ...stateWith(''), page: 'plugins' }, { type: 'edit', id: 'new:1x2' });

    const result = [fromBuilder.page, fromBuilder.editFrom, fromArea.editFrom];

    expect(result).toEqual(['plugins', 'builder', 'area']);
  });

  /** A complication's size tab moves the editor on the Plugins page, so an editor opened on Build would then go back to Plugins. */
  test('keeps where the editor was opened from when it moves to another panel', () => {
    const open = reduce(stateWith(''), { type: 'edit', id: 'new:1x2:c1' });

    const result = reduce(open, { type: 'edit', id: 'new:2x2:c1' }).editFrom;

    expect(result).toBe('builder');
  });

  /** A page closing with its editor left open would bring the editor back the next time the page opens. */
  test('closes the editor with its page', () => {
    const open = reduce(stateWith(''), { type: 'edit', id: 'new:1x2' });

    const result = reduce(open, { type: 'page', page: null }).editing;

    expect(result).toBe(null);
  });

  /** Done in an editor opened from a panel on the watch has to land back on the builder, as its back arrow does. */
  test('closes an editor opened from the builder back to the builder', () => {
    const open = reduce(stateWith(''), { type: 'edit', id: 'new:1x2' });

    const result = reduce(open, { type: 'edit', id: null }).page;

    expect(result).toBe(null);
  });

  /** A placed panel's sheet left open under Look would come back over Build with the wearer's attention elsewhere. */
  test('opening Look closes the placed panel sheet', () => {
    const start = stateWith('2,0,0,2,1');
    const selected = reduce(start, { type: 'select', id: start.history.now.face.layouts[0].blocks[0].id });

    const result = reduce(selected, { type: 'page', page: 'appearance' });

    expect([result.page, result.selected]).toEqual(['appearance', null]);
  });
});

describe('the edited card tint', () => {
  /** A Plugins page with an editor just closed on one of its cards, which wears the tint. */
  function tinted(): State {
    const plugins = reduce(stateWith(''), { type: 'page', page: 'plugins' });
    const open = reduce(plugins, { type: 'edit', id: 'p1' });
    const kept = reduce(open, { type: 'areaTab', tab: 'plugins', focus: 'p1' });

    return reduce(kept, { type: 'edit', id: null });
  }

  /** The tint stayed for the rest of the visit, so every return to Plugins pointed at an edit long done. */
  test('goes when the wearer leaves Plugins', () => {
    const start = tinted();

    const result = [start.focusPanel, reduce(start, { type: 'page', page: null }).focusPanel, reduce(start, { type: 'page', page: 'settings' }).focusPanel];

    expect(result).toEqual(['p1', null, null]);
  });

  /** A card edited twice kept the tint it had, so it never tinted again as the second edit closed. */
  test('goes as the editor opens again, and comes back as it closes', () => {
    const open = reduce(tinted(), { type: 'edit', id: 'p1' });
    const kept = reduce(open, { type: 'areaTab', tab: 'plugins', focus: 'p1' });

    const result = [open.focusPanel, reduce(kept, { type: 'edit', id: null }).focusPanel];

    expect(result).toEqual([null, 'p1']);
  });

  /** The list is drawn anew on a tab tap, so a tint left on would play again on a card the wearer saw already. */
  test('goes on a plain tab tap', () => {
    const result = reduce(tinted(), { type: 'areaTab', tab: 'complications' }).focusPanel;

    expect(result).toBe(null);
  });
});

describe('the opening toast', () => {
  /** Battery coloured under the old Custom theme and only placed on a Vibrant layout, as a released wearer could leave it. */
  function opened(): State {
    const doc = emptyDoc();

    doc.layouts[0] = { ...doc.layouts[0], theme: 1, blocks: placedFrom(face.parse('2,0,0,2,1')) };

    const moved = migrateLook(face, docOf({ ...doc, colors: { 2: RED } }), '4');

    return startState(moved.doc, openingToast(moved));
  }

  /** Gone after four seconds, the wearer could lose their old colours before they read the line. */
  test('stays up with Bring Back while a plain line goes by itself', () => {
    const result = [toastLasts(opened().toast), toastLasts({ text: 'Removed Battery', undo: true })];

    expect(result).toEqual([null, TOAST_MS]);
  });

  /** A wearer who moves a panel or picks a theme first would lose the only way back to their old colours. */
  test('stays through a change and an undo that leave the colours alone', () => {
    const start = opened();
    const moved = reduce(start, { type: 'change', change: { type: 'move', layout: 0, id: start.history.now.face.layouts[0].blocks[0].id, row: 1, col: 0 } });
    const themed = reduce(moved, { type: 'change', change: { type: 'theme', layout: 0, theme: 3 } });

    const result = [moved.toast, themed.toast, reduce(themed, { type: 'undo' }).toast];

    expect(result).toEqual([start.toast, start.toast, start.toast]);
  });

  /** A colour the wearer picks is theirs to undo, so Bring Back would lay the old colours over it from beside it. */
  test('goes on a colour change', () => {
    const result = reduce(opened(), { type: 'change', change: { type: 'colours', module: 3, record: { accent: 0xc3, value: null, icon: null, subtitle: null } } }).toast;

    expect(result).toBe(null);
  });

  /** A drop the face refuses changes nothing, so it must not cost the wearer the only way back to their old colours. */
  test('stays through a refused drop', () => {
    const result = reduce(opened(), { type: 'change', change: { type: 'place', layout: 0, tile: { kind: 'module', module: 2, size: '1x2' }, row: 1, col: 0 } }).toast;

    expect(result).toEqual(opened().toast);
  });

  /** A header switch is a first-visit tweak the status bar's Undo still takes back, so the Bring Back offer stays. */
  test('stays through a header switch', () => {
    const result = reduce(opened(), { type: 'change', change: { type: 'flag', module: 2, size: '1x2', flag: 'header', on: false } }).toast;

    expect(result).toEqual(opened().toast);
  });

  /** Clearing a layout under the opening line would lose its Undo, and that clear takes a whole layout away. */
  test('gives way to a change that takes something away, with its Undo', () => {
    const result = reduce(opened(), { type: 'change', change: { type: 'clear', layout: 0 } }).toast;

    expect(result).toEqual({ text: 'Cleared the layout', undo: true });
  });

  /** A stray Remove and its Undo would otherwise cost the wearer the only way back to their old colours. */
  test('comes back on an undo of the change that took it down, and still brings the colours back', () => {
    const start = opened();
    const removed = reduce(start, { type: 'change', change: { type: 'remove', layout: 0, id: start.history.now.face.layouts[0].blocks[0].id } });
    const undone = reduce(removed, { type: 'undo' });
    const action = undone.toast && undone.toast.action;

    const result = action ? reduce(undone, { type: 'change', change: action.change }).history.now.face.colors[2] : undefined;

    expect([undone.toast, result]).toEqual([start.toast, RED]);
  });

  /** A redo puts back the change that takes something away, so the offer has to give way to it again. */
  test('goes again on a redo of the change that took it down', () => {
    const start = opened();
    const removed = reduce(start, { type: 'change', change: { type: 'remove', layout: 0, id: start.history.now.face.layouts[0].blocks[0].id } });

    const result = reduce(reduce(removed, { type: 'undo' }), { type: 'redo' }).toast;

    expect(result).toBe(null);
  });

  /** Bring Back tapped by mistake and undone would take the old colours off with no way to bring them back. */
  test('comes back on an undo of Bring Back', () => {
    const start = opened();
    const action = start.toast && start.toast.action;
    const brought = action ? reduce(start, { type: 'change', change: action.change }) : start;

    const result = reduce(brought, { type: 'undo' }).toast;

    expect(result).toEqual(start.toast);
  });

  /** The pin swaps every Doc in the history, so an Undo after it would lose the offer it should bring back. */
  test('comes back on an undo after the watch is pinned', () => {
    const start = opened();
    const removed = reduce(start, { type: 'change', change: { type: 'remove', layout: 0, id: start.history.now.face.layouts[0].blocks[0].id } });
    const pin = reduce(removed, { type: 'set', update: pinned(true) });

    const result = reduce(pin, { type: 'undo' }).toast;

    expect(result).toEqual(start.toast);
  });

  /** A later change on top must not stop two undos from bringing the offer back once they reach its step. */
  test('comes back only on the undo that reaches the change that took it down', () => {
    const start = opened();
    const removed = reduce(start, { type: 'change', change: { type: 'remove', layout: 0, id: start.history.now.face.layouts[0].blocks[0].id } });
    const renamed = reduce(removed, { type: 'change', change: { type: 'rename', layout: 0, name: 'Work' } });
    const once = reduce(renamed, { type: 'undo' });

    const result = [once.toast, reduce(once, { type: 'undo' }).toast];

    expect(result).toEqual([null, start.toast]);
  });

  /** An offer the wearer closed must stay closed, so a later undo must not bring back what they turned down. */
  test('stays down once closed, through a redo and an undo', () => {
    const start = opened();
    const removed = reduce(start, { type: 'change', change: { type: 'remove', layout: 0, id: start.history.now.face.layouts[0].blocks[0].id } });
    const closed = reduce(reduce(removed, { type: 'undo' }), { type: 'toast', text: null });

    const result = reduce(reduce(closed, { type: 'redo' }), { type: 'undo' }).toast;

    expect(result).toBe(null);
  });

  /** A refused drag's line would otherwise take the offer down for good when it went by itself. */
  test('comes back once a plain line over it goes by itself', () => {
    const covered = reduce(opened(), { type: 'toast', text: 'No room here. Drag the panel there off the watch first.' });

    const result = reduce(covered, { type: 'toast', text: null }).toast;

    expect(result).toEqual(opened().toast);
  });

  /** A panel moved while a refused drag's line still covers the offer would otherwise lose it with the line. */
  test('stays through a move made while a plain line covers it', () => {
    const start = opened();
    const covered = reduce(start, { type: 'toast', text: 'No room here. Drag the panel there off the watch first.' });

    const result = reduce(covered, { type: 'change', change: { type: 'move', layout: 0, id: start.history.now.face.layouts[0].blocks[0].id, row: 1, col: 0 } }).toast;

    expect(result).toEqual(start.toast);
  });

  /** A Settings import brings no colours and takes nothing away, so it must not cost the wearer the way back to their old ones. */
  test('stays through a Settings import', () => {
    const start = opened();
    const doc = start.history.now;
    const next = { ...doc, settings: { ...doc.settings, CLOCK_TIME_FORMAT: '1' } };

    const result = reduce(start, { type: 'importBackup', doc: next, note: 'Imported Settings', fresh: false }).toast;

    expect(result).toEqual(start.toast);
  });

  /** A backup's layouts replace the wearer's, so hiding the import's Undo behind the offer would leave no clear way back. */
  test('gives way to an import with layouts, and comes back on its undo', () => {
    const start = opened();
    const next = { ...start.history.now, face: { ...start.history.now.face, layouts: start.history.now.face.layouts.map((layout) => ({ ...layout, blocks: [] })) } };
    const imported = reduce(start, { type: 'importBackup', doc: next, note: 'Imported Layouts', fresh: true });

    const result = [imported.toast, reduce(imported, { type: 'undo' }).toast];

    expect(result).toEqual([{ text: 'Imported Layouts', undo: true }, start.toast]);
  });

  /** A Look import brings its own colours, so Bring Back would lay the old ones over them until the import is undone. */
  test('gives way to an import that changes Look, and comes back on its undo', () => {
    const start = opened();
    const imported = reduce(start, { type: 'importBackup', doc: { ...start.history.now, face: { ...start.history.now.face, colors: {} } }, note: 'Imported Look', fresh: false });

    const result = [imported.toast, reduce(imported, { type: 'undo' }).toast];

    expect(result).toEqual([{ text: 'Imported Look', undo: true }, start.toast]);
  });

  /** The close button is how the wearer turns down Bring Back. */
  test('goes when the wearer closes it', () => {
    const result = reduce(opened(), { type: 'toast', text: null }).toast;

    expect(result).toBe(null);
  });
});

describe('Undo on a colour reset', () => {
  /** A state with Big Hour placed and coloured red on its accent and blue on its value. */
  function coloured(): State {
    const start = stateWith('53,0,0,2,2');

    return startState({ ...start.history.now, face: { ...start.history.now.face, colors: { [BIG_HOUR]: { accent: 0xf0, value: 0xc3, icon: null, subtitle: null } } } });
  }

  /** Reset to Theme in the picker wipes a colour the wearer picked, so one stray tap would lose it with no way back. */
  test('makes a Reset to Theme on one channel one undo step, with a toast whose Undo brings it back', () => {
    const reset = reduce(coloured(), { type: 'change', change: { type: 'colours', module: BIG_HOUR, record: { accent: null, value: 0xc3, icon: null, subtitle: null } } });
    const undone = reduce(reset, { type: 'undo' });

    const result = [reset.toast, reset.history.past.length, undone.history.now.face.colors[BIG_HOUR].accent];

    expect(result).toEqual([{ text: 'Reset accent on Big Hour', undo: true }, 1, 0xf0]);
  });

  /** Reset Colours on a Look card wipes every colour the wearer picked on the panel, so it needs one Undo that brings them all back. */
  test('makes Reset Colours one undo step, with a toast whose Undo brings every channel back', () => {
    const reset = reduce(coloured(), { type: 'change', change: { type: 'colours', module: BIG_HOUR, record: { accent: null, value: null, icon: null, subtitle: null } } });
    const undone = reduce(reset, { type: 'undo' });

    const result = [reset.toast, reset.history.past.length, undone.history.now.face.colors[BIG_HOUR]];

    expect(result).toEqual([{ text: 'Reset colours on Big Hour', undo: true }, 1, { accent: 0xf0, value: 0xc3, icon: null, subtitle: null }]);
  });

  /** A colour change that only picks a colour takes nothing away, so a toast over it would only get in the way. */
  test('says nothing for a colour change that clears no channel', () => {
    const result = reduce(coloured(), { type: 'change', change: { type: 'colours', module: BIG_HOUR, record: { accent: 0xf0, value: 0xc3, icon: 0xcc, subtitle: null } } }).toast;

    expect(result).toBe(null);
  });

  /** A header switched off on Look changes the panel on every layout, so it needs the same way back. */
  test('makes a Header change one undo step, with a toast whose Undo brings it back', () => {
    const off = reduce(coloured(), { type: 'change', change: { type: 'flag', module: BIG_HOUR, size: '2x2', flag: 'header', on: false } });
    const undone = reduce(off, { type: 'undo' });

    const result = [off.toast, off.history.past.length, undone.history.now.face.headerless];

    expect(result).toEqual([{ text: 'Turned header off for Big Hour at 2×2', undo: true }, 1, {}]);
  });

  /** Bring Back is the wearer's choice, so it has to be one step they can take back, and say what it did. */
  test('puts the left off colours on Look as one undo step with Bring Back', () => {
    const doc = emptyDoc();

    doc.layouts[0] = { ...doc.layouts[0], theme: 1, blocks: placedFrom(face.parse('2,0,0,2,1')) };

    const moved = migrateLook(face, docOf({ ...doc, colors: { 2: RED } }), '4');
    const start = startState(moved.doc, openingToast(moved));
    const action = start.toast && start.toast.action;
    const brought = action ? reduce(start, { type: 'change', change: action.change }) : start;
    const undone = reduce(brought, { type: 'undo' });

    const result = [brought.history.now.face.colors[2], brought.history.past.length, brought.toast, undone.history.now.face.colors[2]];

    expect(result).toEqual([RED, 1, { text: 'Brought back colours on 1 panel', undo: true }, undefined]);
  });
});

describe('the landing ring', () => {
  /** A tile tapped beside the watch, which places Battery at the first free spot. */
  const tap = { type: 'change', change: { type: 'add', layout: 0, tile: { kind: 'module', module: 2, size: '1x2' } } } as const;

  /** A tap lands the panel wherever the first free spot is, so without the ring the wearer hunts for it. */
  test('rings the panel a tile tapped on Build adds', () => {
    const tapped = reduce(startState(docOf(emptyDoc())), tap);

    const result = tapped.landed;

    expect(result).toBe(tapped.history.now.face.layouts[0].blocks[0].id);
  });

  /** A dropped panel is already where the wearer let go, so a ring there is noise. */
  test('leaves a dropped panel without a ring', () => {
    const result = reduce(startState(docOf(emptyDoc())), { type: 'change', change: { type: 'place', layout: 0, tile: { kind: 'module', module: 2, size: '1x2' }, row: 0, col: 0 } }).landed;

    expect(result).toBe(null);
  });

  /** A ring left on plays again when the panel is drawn anew, as on a switch back to its layout. */
  test.each([
    ['a later change', { type: 'change', change: { type: 'rename', layout: 0, name: 'Work' } }],
    ['an undo', { type: 'undo' }],
    ['a layout switch', { type: 'open', layout: 1 }],
  ] as const)('lets the ring go on %s', (_name, action) => {
    const tapped = reduce(startState(docOf(emptyDoc())), tap);

    const result = reduce(tapped, action).landed;

    expect(result).toBe(null);
  });
});

describe('undo across layouts', () => {
  /** The wearer's own layout has a panel removed, then they move to layout 2. Undo puts the panel back out of sight. */
  function removedThenMoved(): State {
    const start = stateWith('2,0,0,2,1');
    const removed = reduce(start, { type: 'change', change: { type: 'remove', layout: 0, id: start.history.now.face.layouts[0].blocks[0].id } });

    return reduce(removed, { type: 'open', layout: 1 });
  }

  /** An undo that put a panel back on a layout out of view looked like it did nothing. */
  test('opens the layout an undo changes', () => {
    const moved = removedThenMoved();

    const result = reduce(moved, { type: 'undo' }).open;

    expect(result).toBe(0);
  });

  /** A redo has the same trouble, taking the panel off a layout the wearer cannot see. */
  test('opens the layout a redo changes', () => {
    const undone = reduce(removedThenMoved(), { type: 'undo' });

    const result = reduce({ ...undone, open: 1 }, { type: 'redo' }).open;

    expect(result).toBe(0);
  });

  /** A step on no layout, such as a colour, would throw the wearer off the layout they are looking at. */
  test('stays on the open layout for a step that changes no layout', () => {
    const coloured = reduce({ ...stateWith('2,0,0,2,1'), open: 2 }, { type: 'change', change: { type: 'colours', module: BIG_HOUR, record: RED } });

    const result = reduce(coloured, { type: 'undo' }).open;

    expect(result).toBe(2);
  });
});

describe('undo in the plugin editor', () => {
  const COLOURS = { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' };
  const SMALL = { id: 'c1', name: 'Complication 1', size: '1x2' as const, style: 'big' as const, header: 'name' as const, ownText: '', colours: COLOURS, complication: 1 };
  const BIG = { ...SMALL, id: 'c2', size: '2x2' as const };

  /** The editor open on the Small variation, after its menu's Delete moved it on to the Big one and deleted Small. */
  function deletedInEditor(): State {
    const open = reduce(startState(docOf({ ...emptyDoc(), library: [SMALL, BIG] })), { type: 'edit', id: 'c1' });
    const moved = reduce(open, { type: 'edit', id: 'c2' });

    return reduce(moved, { type: 'change', change: { type: 'deletePanel', id: 'c1' } });
  }

  /** Deleting a variation from the editor's menu said Deleted with no Undo, so a wrong tap lost the variation for good. */
  test('takes back a variation deleted from the editor and opens it again', () => {
    const undone = reduce(deletedInEditor(), { type: 'undo' });

    const result = [undone.history.now.face.library.map((panel) => panel.id), undone.editing];

    expect(result).toEqual([['c1', 'c2'], 'c1']);
  });

  /** A panel deleted from its own editor closes it, and an Undo kept for the editor would later swap out another panel's draft. */
  test('gives a panel deleted from its own editor an ordinary line', () => {
    const open = reduce(startState(docOf({ ...emptyDoc(), library: [{ ...SMALL, complication: undefined }] })), { type: 'edit', id: 'c1' });

    const result = reduce(open, { type: 'change', change: { type: 'deletePanel', id: 'c1' } });

    expect([result.editing, result.toast && result.toast.editorUndo]).toEqual([null, undefined]);
  });

  /** Any other change made with the editor open would undo under a draft the history knows nothing about. */
  test('still rests for another change made with the editor open', () => {
    const open = reduce(startState(docOf({ ...emptyDoc(), library: [SMALL, BIG] })), { type: 'edit', id: 'c1' });
    const renamed = reduce(open, { type: 'change', change: { type: 'rename', layout: 0, name: 'Work' } });

    const result = reduce(renamed, { type: 'undo' }).history.now.face.layouts[0].name;

    expect(result).toBe('Work');
  });
});

describe('Undo on a settings reset', () => {
  /** Reset Face Colours wiped the wearer's picks with no toast, so there was no quick way back. */
  test('gives a reset a toast whose Undo puts the old values back', () => {
    const doc = docOf(emptyDoc(), { FACE_COLOUR: 12 });
    const reset = reduce(startState(doc), { type: 'change', change: { type: 'reset', values: { FACE_COLOUR: 0 }, note: 'Reset face colours' } });
    const undone = reduce(reset, { type: 'undo' });

    const result = [reset.toast, undone.history.now.settings.FACE_COLOUR];

    expect(result).toEqual([{ text: 'Reset face colours', undo: true }, 12]);
  });

  /** A reset with nothing to reset would leave an undo step that changes nothing. */
  test('leaves the history alone when every value is already its default', () => {
    const doc = docOf(emptyDoc(), { FACE_COLOUR: 0 });

    const result = reduce(startState(doc), { type: 'change', change: { type: 'reset', values: { FACE_COLOUR: 0 }, note: 'Reset face colours' } }).history.past.length;

    expect(result).toBe(0);
  });
});
