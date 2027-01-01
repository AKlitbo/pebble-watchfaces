/**
 * Specs for painting a panel's mask on the settings page.
 *
 * The page paints every built-in panel's picture from its mask, so a slip here shows the wearer colours the
 * watch never paints. Each pixel goes out through pebble-tool's screenshot table, so a painted panel matches the
 * face's plain shots and round strips beside it. These paint through placedPaint, as the watch preview does.
 *
 * A round strip has the panel in every spot it can sit in, so a spot paints only its own piece. The wrong piece
 * shows the panel as it looks somewhere else on the watch.
 */

import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, test } from 'vitest';
import { face } from '../../../../../../watchfaces/gridlock/src/settings-app/face';
import { placedFrom } from '../../services/store/doc';
import type { PanelKitFace, Placed } from '../../services/store/doc';
import type { ColorRecord } from '../../models/panel.models';
import { THEME_MONO } from '../../models/panel-colours';
import { roundGrid } from '../../models/round-grid';
import { placedPaint, roundPicture } from './panel-picture.ts';
import { maskLook, paintPanel } from './paint.ts';
import { cropIndexed as cropMask } from '../../../../paf/plugins/settings/app/pictures/indexed';
import { emptyDoc } from '../../testing/fixtures';

const WHITE = [0xff, 0xff, 0xff, 255];
const BLACK = [0, 0, 0, 255];
// red and blue as a screenshot shows them
const RED = [0xe3, 0x54, 0x62, 255];
const BLUE = [0x00, 0x68, 0xca, 255];

/** Watch & Phone Battery, which draws the Phone Battery inside it, alone on a Mono layout. */
function batteryDoc(): PanelKitFace {
  const doc = emptyDoc();

  doc.layouts[0] = { ...doc.layouts[0], theme: THEME_MONO, blocks: placedFrom(face.parse('76,0,0,2,1')) };

  return doc;
}

const RED_RECORD: ColorRecord = { accent: 0xf0, value: null, icon: null, subtitle: null };

/** The Doc with Look colours on a panel. */
function coloured(doc: PanelKitFace, module: number, record: ColorRecord): PanelKitFace {
  return { ...doc, colors: { ...doc.colors, [module]: record } };
}

/** A row of pixels, one formula each, painted for a placed panel. */
function paintRow(doc: PanelKitFace, block: Placed, formulas: string[]): number[] | null {
  const look = maskLook(placedPaint(face.data, doc, 0, block));
  const pixels = { width: formulas.length, height: 1, indices: Uint8Array.from(formulas, (_formula, index) => index) };
  const painted = paintPanel(pixels, formulas, look);

  return painted ? Array.from(painted) : null;
}

describe('paintPanel', () => {
  /** A pick, the label worked out over it, and the background each land on the colour a screenshot shows for them. */
  test('paints each pixel as a screenshot shows its colour', () => {
    const doc = coloured(batteryDoc(), 76, RED_RECORD);

    const result = paintRow(doc, doc.layouts[0].blocks[0], ['a0', 'L0', 'bg']);

    expect(result).toEqual([...RED, ...WHITE, ...BLACK]);
  });

  /** A value left unset on Look has to keep the theme's, or the picture shows a colour the watch never paints. */
  test('keeps what is under a channel the panel leaves unset', () => {
    const doc = coloured(batteryDoc(), 76, { accent: 0xc3, value: null, icon: null, subtitle: null });

    const result = paintRow(doc, doc.layouts[0].blocks[0], ['a0', 'v0']);

    expect(result).toEqual([...BLUE, ...WHITE]);
  });

  /** The Phone Battery inside Watch & Phone Battery wears its own Look colours, so painting it in the panel's shows the wrong battery's colour. */
  test('paints a part inside the panel in the part\'s own colours', () => {
    const doc = { ...batteryDoc(), colors: { 75: { accent: 0xf0, value: null, icon: null, subtitle: null } } };

    const result = paintRow(doc, doc.layouts[0].blocks[0], ['a0', 'a1']);

    expect(result).toEqual([...WHITE, ...RED]);
  });

  /** Watch & Phone Battery has its own colours, so a colour on Battery beside it must not show on its picture. */
  test('paints a panel in the theme when only its group\'s head is coloured', () => {
    const doc = coloured(batteryDoc(), 2, RED_RECORD);

    const result = paintRow(doc, doc.layouts[0].blocks[0], ['a0']);

    expect(result).toEqual(WHITE);
  });

  /** With Border off the watch skips the border, so its pixels show the background and nothing else moves. */
  test('paints the border\'s pixels as the background with Border off', () => {
    const doc = { ...batteryDoc(), borderless: { 76: { '1x2': true } } };

    const result = paintRow(doc, doc.layouts[0].blocks[0], ['a0!', 'a0']);

    expect(result).toEqual([...BLACK, ...WHITE]);
  });

  /** The watch fills the panel with its own background, so the background and every blend toward it have to take that colour. */
  test('paints the background and a blend toward it from the panel\'s own background', () => {
    const doc = coloured(batteryDoc(), 76, { accent: null, value: null, icon: null, subtitle: null, background: 0xf0 });

    const result = paintRow(doc, doc.layouts[0].blocks[0], ['bg', 'd:a0']);

    expect(result).toEqual([...RED, 0xef, 0xb5, 0xb8, 255]);
  });

  /** A part drawn inside a panel sits on the outer panel's fill on the watch, so its own background never shows. */
  test('keeps the outer panel\'s background under a part with one of its own', () => {
    const doc = coloured(batteryDoc(), 75, { accent: null, value: null, icon: null, subtitle: null, background: 0xc3 });

    const result = paintRow(doc, doc.layouts[0].blocks[0], ['bg']);

    expect(result).toEqual(BLACK);
  });

  /**
   * The watch fills a round panel only inside the ring, so a strip's background past the ring has to stay the
   * theme's. The first pixel here is one past the curve on the top line and the second is on it.
   */
  test('paints a round spot\'s background past the ring in the theme\'s', () => {
    const look = { ...maskLook({ theme: THEME_MONO, slots: [{ accent: '#FFFFFF', value: '#FFFFFF', icon: '#FFFFFF', subtitle: '#AAAAAA', background: '#FF0000' }], border: true, header: true }), ring: { left: 118, top: 0, radius: 130, background: 0 } };

    const result = paintPanel({ width: 2, height: 1, indices: Uint8Array.from([0, 0]) }, ['bg'], look);

    expect(Array.from(result ?? [])).toEqual([...BLACK, ...RED]);
  });

  /**
   * The watch keeps a panel's background inside the border's line. A red panel with its border off that painted
   * the border's pixels red looked like it had a red border, so they take the theme's background instead.
   */
  test('paints a border pixel in the theme\'s background with the border off', () => {
    const look = maskLook({ theme: THEME_MONO, slots: [{ accent: '#FFFFFF', value: '#FFFFFF', icon: '#FFFFFF', subtitle: '#AAAAAA', background: '#FF0000' }], border: false, header: true });

    const result = paintPanel({ width: 2, height: 1, indices: Uint8Array.from([0, 1]) }, ['a0!', 'bg'], look);

    expect(Array.from(result ?? [])).toEqual([...BLACK, ...RED]);
  });

  /** With the border on, its pixels keep the border's own colour. */
  test('paints a border pixel in the border\'s colour with the border on', () => {
    const look = maskLook({ theme: THEME_MONO, slots: [{ accent: '#FFFFFF', value: '#FFFFFF', icon: '#FFFFFF', subtitle: '#AAAAAA', background: '#FF0000' }], border: true, header: true });

    const result = paintPanel({ width: 1, height: 1, indices: Uint8Array.from([0]) }, ['a0!'], look);

    expect(Array.from(result ?? [])).toEqual(WHITE);
  });

  /** A canvas that hands back other pixels than the file's own reads indices past the table, and painting those would show garbage. */
  test('refuses a mask with an index its table lacks', () => {
    const look = maskLook({ theme: THEME_MONO, slots: [{ accent: '#FFFFFF', value: '#FFFFFF', icon: '#FFFFFF', subtitle: '#AAAAAA', background: '#000000' }], border: true, header: true });

    const result = paintPanel({ width: 2, height: 1, indices: Uint8Array.from([0, 3]) }, ['a0', 'bg'], look);

    expect(result).toBeNull();
  });
});

describe('cropMask', () => {
  /** Battery alone in a spot on the round watch, given as `row,col`, on a Mono layout. */
  function roundBatteryDoc(spot: string): PanelKitFace {
    const doc = emptyDoc();

    doc.layouts[0] = { ...doc.layouts[0], theme: THEME_MONO, blocks: placedFrom(face.parse('2,' + spot + ',2,1')) };

    return doc;
  }

  /** Gridlock's round Battery strip, read back the way the page reads a mask, each index the red channel. */
  async function batteryStrip(): Promise<{ width: number; height: number; indices: Uint8Array }> {
    const file = path.resolve(import.meta.dirname, '../../../../../../watchfaces/gridlock/resources/gabbro/mask/battery-1x2.png');
    const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });

    return { width: info.width, height: info.height, indices: Uint8Array.from({ length: info.width * info.height }, (_unused, pixel) => data[pixel * 3]) };
  }

  /**
   * A round spot painted from the whole strip would show every spot the panel can sit in, squashed into one.
   * In the right column of row 1 the spot's top left corner is the border, and its top right is past the ring.
   */
  test('paints a round panel from its own spot of the strip', async () => {
    const doc = coloured(roundBatteryDoc('1,2'), 2, RED_RECORD);
    const block = doc.layouts[0].blocks[0];
    const picture = roundPicture(face.data, roundGrid(face.round.ring), block, placedPaint(face.data, doc, 0, block));
    const strip = await batteryStrip();
    const spot = picture.kind === 'mask' && picture.area ? cropMask(strip, picture.area) : null;
    const painted = spot && picture.kind === 'mask' ? paintPanel(spot, picture.formulas, picture.look) : null;

    const result = painted ? [0, 127].map((x) => Array.from(painted.slice(x * 4, x * 4 + 4))) : null;

    expect(result).toEqual([RED, BLACK]);
  });

  /** The bottom row's spot ends on the strip's last line, so a box worked out a line too low cut the panel short at the screen's edge. */
  test('crops a panel in the bottom row to its whole spot', async () => {
    const doc = roundBatteryDoc('4,0');
    const block = doc.layouts[0].blocks[0];
    const picture = roundPicture(face.data, roundGrid(face.round.ring), block, placedPaint(face.data, doc, 0, block));
    const strip = await batteryStrip();

    const result = picture.kind === 'mask' && picture.area ? cropMask(strip, picture.area) : null;

    expect(result && { width: result.width, height: result.height }).toEqual({ width: 128, height: 56 });
  });
});
