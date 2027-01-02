/**
 * Specs for moving a Doc read with an older Look string onto each panel's own colours.
 *
 * An older string keeps a colour group's colours on its head, and every panel in the group wore them, so each
 * panel has to take its group's or the wearer's grouped panels go plain. A ~3 or ~4 string's colours only showed
 * under the old Custom theme, so a panel no Custom layout showed has to come off Look once another layout draws it,
 * or that layout turns up in colours the watch never painted there, and the page has to hand those back for Bring
 * Back. A panel a Custom layout draws has to keep the wearer's colours, and so does a panel no layout draws. A part
 * drawn inside a panel counts as drawn, and a second open has to move nothing.
 *
 * The case where the watch is updated and the page never opened is the watch's, and look_string.spec.c pins it.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../../../../watchfaces/gridlock/src/settings-app/face';
import config from '../../../../../../watchfaces/gridlock/src/pkjs/config';
import type { ClayConfigItem } from '../../../../paf/ts/clay/types';
import { readPage } from '../../../../paf/plugins/settings/app/rows/page';
import { KEPT_TYPES } from '../../app.sections';
import type { ColorMap, ColorRecord } from '../../models/panel.models';
import { openDoc } from './settings-codec';
import { applyChange, placedFrom } from '../store/doc';
import type { PanelKitDoc } from '../store/doc';
import { BRING_BACK, SPREAD_NOTE, migrateLook, openingToast } from './look-migrate';
import { emptyDoc, writeValues } from '../../testing/fixtures';

const page = readPage(config as ClayConfigItem[], 'emery', KEPT_TYPES);

/** A colour record with an accent and the rest kept. */
function colours(accent: number): ColorRecord {
  return { accent, value: null, icon: null, subtitle: null };
}

const RED = colours(240);
const BLUE = colours(195);
const GREEN = colours(204);

/** A Doc with these layouts in its first places, each a layout string and whether it was on Custom. */
function layoutsDoc(layouts: Array<[string, boolean]>, colors: ColorMap, more: Partial<PanelKitDoc['face']> = {}): PanelKitDoc {
  const doc = emptyDoc();

  layouts.forEach(([text, custom], index) => {
    doc.layouts[index] = { blocks: placedFrom(face.parse(text)), name: '', theme: custom ? 0 : 1, style: 0, ...(custom ? { fromCustom: true } : {}) };
  });

  return { settings: {}, face: { ...doc, colors, ...more } };
}

describe('migrateLook', () => {
  /** Nothing to move has to stay nothing, with no toast over a page that changed nothing. */
  test('moves nothing when no colours were saved', () => {
    const result = migrateLook(face, layoutsDoc([['2,0,0,2,1', true]], {}), '4');

    expect([result.doc.face.colors, result.leftOff, result.note]).toEqual([{}, {}, null]);
  });

  /** Every layout on Custom showed every colour already, so each group lands on all its panels and nothing comes off. */
  test('splits every group onto its panels when every layout with panels is on Custom', () => {
    const doc = layoutsDoc([['2,0,0,2,1', true], ['3,0,0,2,1', true]], { 2: RED, 3: BLUE });

    const result = migrateLook(face, doc, '4');

    expect([result.doc.face.colors, result.leftOff, result.note]).toEqual([{ 2: RED, 52: RED, 76: RED, 3: BLUE, 27: BLUE }, {}, null]);
  });

  /** No layout showed the colours, so they come off every placed panel, and a panel on no layout keeps its own picks. */
  test('leaves off every drawn panel\'s colours when no layout is on Custom', () => {
    const doc = layoutsDoc([['2,0,0,2,1;9,0,2,2,1', false]], { 2: RED, 9: BLUE, 10: GREEN });

    const result = migrateLook(face, doc, '4');

    expect([result.doc.face.colors, result.leftOff, result.note]).toEqual([{ 52: RED, 76: RED, 65: BLUE, 10: GREEN }, { 2: RED, 9: BLUE }, '2 panels had Custom colours your watch never showed.']);
  });

  /** A panel only a Custom layout draws showed its colours there, so they stay with nothing to say. */
  test('keeps a coloured panel that only Custom layouts draw', () => {
    const doc = layoutsDoc([['2,0,0,2,1', true], ['3,0,0,2,1', false]], { 2: RED });

    const result = migrateLook(face, doc, '4');

    expect([result.doc.face.colors, result.note]).toEqual([{ 2: RED, 52: RED, 76: RED }, null]);
  });

  /** The wearer saw these colours on their Custom layout, so the layout beside it drawing the same panel must not take them away. */
  test('keeps a panel a Custom layout and another both draw, and says it now shows on both', () => {
    const doc = layoutsDoc([['2,0,0,2,1', true], ['2,0,0,2,1', false]], { 2: RED });

    const result = migrateLook(face, doc, '4');

    expect([result.doc.face.colors, result.leftOff, result.note]).toEqual([{ 2: RED, 52: RED, 76: RED }, {}, SPREAD_NOTE]);
  });

  /** Big Hour on Custom showed the Digital Clock group's colours, and the Digital Clock on Vibrant never did. */
  test('keeps a grouped panel on Custom and leaves off its head drawn elsewhere', () => {
    const doc = layoutsDoc([['53,0,0,2,2', true], ['1,0,0,4,1', false]], { 1: RED });

    const result = migrateLook(face, doc, '4');

    expect([result.doc.face.colors, result.leftOff, result.note]).toEqual([{ 53: RED, 54: RED, 55: RED, 78: RED }, { 1: RED }, '1 panel had Custom colours your watch never showed.']);
  });

  /** Weather Now draws the UV index inside it, so a Custom Weather Now showed the UV colours even with UV placed only on Vibrant. */
  test('keeps the colours of a part drawn inside a Custom layout\'s panel', () => {
    const doc = layoutsDoc([['27,0,0,4,2', true], ['21,0,0,2,1', false]], { 21: RED });

    const result = migrateLook(face, doc, '4');

    expect([result.doc.face.colors, result.note]).toEqual([{ 21: RED }, SPREAD_NOTE]);
  });

  /** The released watch read a member's colours on its head, so a stray member record never showed and has to lose. */
  test('gives a member its head\'s colours over a record of its own', () => {
    const doc = layoutsDoc([['2,0,0,2,1', true]], { 2: RED, 76: BLUE });

    const result = migrateLook(face, doc, '4');

    expect(result.doc.face.colors).toEqual({ 2: RED, 52: RED, 76: RED });
  });

  /** Header and border always showed in every theme, so the move leaves them alone. */
  test('leaves the header and border switches alone', () => {
    const doc = layoutsDoc([['2,0,0,2,1', false]], {}, { headerless: { 2: { '1x2': true } }, borderless: { 76: { '1x2': true } } });

    const result = migrateLook(face, doc, '4');

    expect([result.doc.face.headerless, result.doc.face.borderless]).toEqual([{ 2: { '1x2': true } }, { 76: { '1x2': true } }]);
  });

  /** A spare layout on Custom becomes a worn one later, so it counts the same as the worn ones. */
  test('counts a spare layout on Custom', () => {
    const doc = layoutsDoc([['3,0,0,2,1', false], ['', false], ['', false], ['3,0,0,2,1', true]], { 3: RED }, { night: -1 });

    const result = migrateLook(face, doc, '3');

    expect(result.doc.face.colors).toEqual({ 3: RED, 27: RED });
  });

  /** A ~5 string's colours already showed on every layout, so leaving any off would take away what the wearer saw. */
  test('splits a ~5 string with nothing left off', () => {
    const doc = layoutsDoc([['2,0,0,2,1', false]], { 2: RED });

    const result = migrateLook(face, doc, '5');

    expect([result.doc.face.colors, result.leftOff, result.note]).toEqual([{ 2: RED, 52: RED, 76: RED }, {}, null]);
  });
});

describe('openingToast', () => {
  /** Colours taken off without a way back would be lost the moment the page saves. */
  test('offers Bring Back, which puts the left off colours back on Look as one change', () => {
    const doc = layoutsDoc([['2,0,0,2,1', false]], { 2: RED, 10: GREEN });
    const moved = migrateLook(face, doc, '4');
    const toast = openingToast(moved);
    const action = toast && toast.action;

    const result = action ? applyChange(face, moved.doc.face, action.change).doc.colors : null;

    expect([toast && toast.text, action && action.label, result]).toEqual(['1 panel had Custom colours your watch never showed.', BRING_BACK, { 2: RED, 10: GREEN, 52: RED, 76: RED }]);
  });

  /** Colours kept everywhere leave nothing to bring back, so the toast only says so. */
  test('says the colours now show everywhere with no button', () => {
    const toast = openingToast(migrateLook(face, layoutsDoc([['2,0,0,2,1', true], ['2,0,0,2,1', false]], { 2: RED }), '4'));

    expect(toast).toEqual({ text: SPREAD_NOTE, undo: false });
  });
});

describe('the move through the codec', () => {
  /** The watch draws an untagged or bare ~ string as nothing, so reading its colours would turn on colours it has not shown. */
  test.each([
    ['an untagged string', '.....CA...'],
    ['a bare ~ string', '~......CA....'],
  ])('drops %s to nothing', (_name, text) => {
    const result = openDoc(face, page, { APPEARANCE_CUSTOM_COLORS: text });

    expect([result.doc.face.colors, result.note]).toEqual([{}, null]);
  });

  /** A second open finds the colours already moved, and moving them again would take off ones that belong there. */
  test('moves nothing on a second open', () => {
    const kept = { LAYOUT_SLOTS: '', LAYOUT: '27,0,0,4,2', APPEARANCE_THEME: '2', LAYOUT_NIGHT: '2,0,0,2,1;21,0,2,2,1', LAYOUT_NIGHT_THEME: '1', APPEARANCE_CUSTOM_COLORS: '~4CA...Dw...VD...|' };
    const first = openDoc(face, page, kept);
    const saved = writeValues(face, first.doc).values;

    const result = openDoc(face, page, { ...kept, ...saved });

    expect([result.doc.face.colors, result.leftOff, result.note, first.note]).toEqual([first.doc.face.colors, {}, null, '1 panel had Custom colours your watch never showed.']);
  });
});
