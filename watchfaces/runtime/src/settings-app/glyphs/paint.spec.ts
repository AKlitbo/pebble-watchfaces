/**
 * Specs for painting a laid out line into a picture.
 *
 * The painter is what puts the watch's pixels on the page, so what is worth pinning is that each glyph lands at
 * the pen plus its left and top, that its rows come out the right way round, and that the clip box and the
 * picture's edges cut it as the watch's clip does. The font is a small made-up one.
 */
import { describe, expect, test } from 'vitest';
import { glyphSheet } from '../../../tools/glyphs/testing/pebble-fonts.ts';
import { layoutLine } from './layout.ts';
import { paintTextIndexed } from './paint.ts';

/** A lopsided glyph that starts one pixel right of the pen and two down from the top of the line. */
const SHEET = glyphSheet(6, [{ codepoint: 0x41, advance: 4, left: 1, top: 2, rows: ['##.', '..#'] }]);

/** The whole of a picture, for a clip box that cuts nothing. */
const WHOLE = { x: 0, y: 0, width: 100, height: 100 };

/** An indexed picture's pixels as rows of digits. */
function rowsOf(picture: { width: number; indices: Uint8Array }): string[] {
  const rows: string[] = [];

  for (let at = 0; at < picture.indices.length; at += picture.width) {
    rows.push([...picture.indices.subarray(at, at + picture.width)].join(''));
  }

  return rows;
}

describe('paintTextIndexed', () => {
  /** The pen spot plus the glyph's left and top is where the watch draws it, and every other pixel keeps its value. */
  test("paints each lit pixel at the pen plus the glyph's left and top", () => {
    const picture = { width: 6, height: 5, indices: new Uint8Array(30).fill(1) };

    paintTextIndexed(picture, SHEET, layoutLine(SHEET, 'A', { x: 1, y: 0, width: 5, height: 6 }), 7, WHOLE);

    const result = rowsOf(picture);

    expect(result).toEqual(['111111', '111111', '117711', '111171', '111111']);
  });

  /** The watch clips glyphs to the layer, not the text box, so a clip box has to cut a glyph partway. */
  test('cuts a glyph at the clip box', () => {
    const picture = { width: 6, height: 4, indices: new Uint8Array(24) };

    paintTextIndexed(picture, SHEET, layoutLine(SHEET, 'A', { x: 0, y: 0, width: 5, height: 6 }), 9, { x: 0, y: 0, width: 2, height: 6 });

    const result = rowsOf(picture);

    expect(result).toEqual(['000000', '000000', '090000', '000000']);
  });

  /** A glyph hanging off the picture's edge must not write past the row into the next one. */
  test("cuts a glyph at the picture's right edge", () => {
    const picture = { width: 3, height: 4, indices: new Uint8Array(12) };

    paintTextIndexed(picture, SHEET, layoutLine(SHEET, 'A', { x: 0, y: 0, width: 5, height: 6 }), 5, WHOLE);

    const result = rowsOf(picture);

    expect(result).toEqual(['000', '000', '055', '000']);
  });
});
