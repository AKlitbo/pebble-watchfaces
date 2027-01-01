/**
 * Sets one line of text in a box the way the watch's `graphics_draw_text` does, from a glyph sheet's advances,
 * so the page cuts and places a slot's words where the watch does.
 *
 * Every slot draws one line, left aligned, cut with the trailing ellipsis or the fill mode, so that is all this
 * covers. The two modes only part ways at a newline, and the page's names and readings hold none. None of them
ends in a space either, which the watch cuts by its own rule. It follows
 * PebbleOS's text layout for that line rather than a tidier version of it, since the page has to agree with the
 * watch on every pixel, quirks included:
 *
 * - Text that fits is drawn whole, each glyph one advance on from the last with no kerning.
 * - Text that does not fit loses characters from its end until the ellipsis fits after them, and then drops a
 *   trailing space. It takes off the width of a space it stopped at without drawing too, and the draw then
 *   loses the letter before that space, so room for `ABC…` shows `AB…`.
 * - A box narrower than the ellipsis draws nothing once the text overflows it.
 *
 * Nothing here touches node.
 */
import { sheetGlyph, type GlyphSheet } from './sheet.ts';

/** A box in watch pixels, where a face would hand `graphics_draw_text` a GRect. */
export interface TextBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** One glyph placed on the page: its character, and the pen's spot at the top of the line. */
export interface PlacedGlyph {
  codepoint: number;
  x: number;
  y: number;
}

const SPACE = 0x20;
const ELLIPSIS = 0x2026;

/** How far a character moves the pen, through the same fallback the painter draws. */
function advance(sheet: GlyphSheet, codepoint: number): number {
  return Math.max(sheetGlyph(sheet, codepoint)?.glyph.advance ?? 0, 0);
}

/**
 * How far a line's characters move the pen, as the watch measures a line that fits.
 *
 * @param sheet The font's glyph sheet.
 * @param text The text.
 * @return The width in watch pixels.
 */
export function lineWidth(sheet: GlyphSheet, text: string): number {
  return [...text].reduce((sum, char) => sum + advance(sheet, char.codePointAt(0) as number), 0);
}

/**
 * Walks the characters from the start that fit in a width with the ellipsis after them, as the watch's
 * walk_line does. Gives how far they reach once trailing spaces come off, a space the walk stopped at without
 * drawing included, and the characters it drew on the way.
 */
function walkToEllipsis(sheet: GlyphSheet, codepoints: number[], available: number): { reach: number; drawn: Array<{ codepoint: number; x: number }> } {
  const suffix = advance(sheet, ELLIPSIS);
  const drawn: Array<{ codepoint: number; x: number }> = [];
  let walked = 0;
  let at = 0;

  while (at < codepoints.length && walked + advance(sheet, codepoints[at]) + suffix <= available) {
    drawn.push({ codepoint: codepoints[at], x: walked });
    walked += advance(sheet, codepoints[at]);
    at++;
  }

  // the walk stands on the character it stopped at, or on the last one when the text ran out
  let back = Math.min(at, codepoints.length - 1);

  if (drawn.length > 0) {
    while (back >= 0 && codepoints[back] === SPACE && walked >= advance(sheet, SPACE)) {
      walked -= advance(sheet, SPACE);
      back--;
    }
  }

  return { reach: walked, drawn };
}

/**
 * Lays one line of text out as `graphics_draw_text` draws it in a box, left aligned with the trailing ellipsis.
 *
 * @param sheet The font's glyph sheet.
 * @param text The text, one line with no newline.
 * @param box The box, in watch pixels.
 * @return Each glyph with its pen spot, the ellipsis included when the text is cut.
 */
export function layoutLine(sheet: GlyphSheet, text: string, box: TextBox): PlacedGlyph[] {
  const codepoints = [...text].map((char) => char.codePointAt(0) as number);

  if (box.width <= 0 || box.height <= 0 || codepoints.length === 0) {
    return [];
  }

  if (lineWidth(sheet, text) <= box.width) {
    let x = box.x;

    return codepoints.map((codepoint) => {
      const placed = { codepoint, x, y: box.y };

      x += advance(sheet, codepoint);

      return placed;
    });
  }

  if (box.width < advance(sheet, ELLIPSIS)) {
    return [];
  }

  // the watch measures the cut line first, then draws again within the width it measured, which is the pass
  // that loses a letter before a space the measure stopped at
  const measured = walkToEllipsis(sheet, codepoints, box.width).reach + advance(sheet, ELLIPSIS);
  const draw = walkToEllipsis(sheet, codepoints, measured);

  return [...draw.drawn.map((glyph) => ({ codepoint: glyph.codepoint, x: box.x + glyph.x, y: box.y })), { codepoint: ELLIPSIS, x: box.x + draw.reach, y: box.y }];
}
