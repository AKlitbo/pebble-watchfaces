/**
 * Specs for setting one line of text as the watch's `graphics_draw_text` does.
 *
 * The page draws a slot's words where the watch draws them only if every cut lands on the same pixel, so these
 * pin the arithmetic against literal spots worked out by hand from PebbleOS's text layout, quirks included: the
 * ellipsis that drops a letter when a space would not fit, and the space kept before an ellipsis when it does.
 * The Build page's own spec holds the real fonts to the watch's screens. The font here is a small made-up one
 * with a line height of 10.
 */
import { describe, expect, test } from 'vitest';
import { glyphSheet, type FontGlyph } from '../../../tools/glyphs/testing/pebble-fonts.ts';
import { layoutLine, lineWidth, type PlacedGlyph } from './layout.ts';

/** A glyph one pixel big that moves the pen on by its advance. */
function plain(char: string, advance: number): FontGlyph {
  return { codepoint: char.codePointAt(0)!, advance, left: 0, top: 0, rows: ['#'] };
}

/** Letters four wide, a space two, an ellipsis five, and the box six. */
const SHEET = glyphSheet(10, [...[...'ABCDEF'].map((char) => plain(char, 4)), { codepoint: 0x20, advance: 2, left: 0, top: 0, rows: [] }, plain('\u2026', 5), plain('\u25af', 6)]);

/** The line's glyphs, each a character followed by its pen's x. Spaces draw no pixels, so they are left out. */
function drawn(glyphs: PlacedGlyph[]): string {
  return glyphs
    .filter((glyph) => glyph.codepoint !== 0x20)
    .map((glyph) => String.fromCodePoint(glyph.codepoint) + glyph.x)
    .join(' ');
}

describe('layoutLine', () => {
  /** The pen moves on by each advance with no kerning, which is every glyph's spot on the watch. */
  test("sets glyphs one advance apart from the box's left", () => {
    const result = drawn(layoutLine(SHEET, 'ABC', { x: 10, y: 5, width: 40, height: 10 }));

    expect(result).toBe('A10 B14 C18');
  });

  /** A character the sheet lacks is drawn as the box, which takes the box's advance too. */
  test('draws a missing character as the box', () => {
    const result = layoutLine(SHEET, 'A?B', { x: 0, y: 0, width: 40, height: 10 }).map((glyph) => glyph.x);

    expect(result).toEqual([0, 4, 10]);
  });

  /** Text that fits takes no ellipsis, or every short reading would end in one. */
  test('adds no ellipsis when the text fits', () => {
    const result = drawn(layoutLine(SHEET, 'AB CD', { x: 0, y: 0, width: 18, height: 10 }));

    expect(result).toBe('A0 B4 C10 D14');
  });

  /** A word too long for the box loses letters from its end until the ellipsis fits after them. */
  test('cuts a long word until the ellipsis fits', () => {
    const result = drawn(layoutLine(SHEET, 'ABCDEF', { x: 0, y: 0, width: 15, height: 10 }));

    expect(result).toBe('A0 B4 \u20268');
  });

  /**
   * The watch takes a space's width off where it stopped at a space it never drew, so the ellipsis lands inside
   * the last letter and the draw pass then drops that letter. Room for ABC and the ellipsis shows AB and the
   * ellipsis.
   */
  test('drops the last letter when the space after it does not fit', () => {
    const result = drawn(layoutLine(SHEET, 'ABC DEF', { x: 0, y: 0, width: 18, height: 10 }));

    expect(result).toBe('A0 B4 \u20268');
  });

  /** With room for the space, the space stays and the ellipsis sits a space after the word. */
  test('leaves a gap before the ellipsis when the space fits', () => {
    const result = drawn(layoutLine(SHEET, 'ABC DEF', { x: 0, y: 0, width: 19, height: 10 }));

    expect(result).toBe('A0 B4 C8 \u202614');
  });

  /** A box too narrow for the ellipsis draws nothing rather than a letter the watch would not show. */
  test('draws nothing in a box narrower than the ellipsis', () => {
    const result = layoutLine(SHEET, 'ABC', { x: 0, y: 0, width: 4, height: 10 });

    expect(result).toEqual([]);
  });
});

describe('lineWidth', () => {
  /** A slot picks its font by this width, so a slip here sets a reading a size too big or too small. */
  test('adds each advance, the box standing in for a missing character', () => {
    const result = lineWidth(SHEET, 'AB ?');

    expect(result).toBe(16);
  });
});
