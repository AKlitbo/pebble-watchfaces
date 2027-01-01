/**
 * Paints a laid out line into a picture, pixel for pixel as the watch draws it.
 *
 * The picture is indexed, each pixel a 6 bit colour, so a lit pixel takes the text's colour as its value. The
 * watch draws text in one colour with no smoothing, so a pixel is the text or is left alone.
 *
 * Nothing here touches node.
 */
import type { PlacedGlyph, TextBox } from './layout.ts';
import { glyphPixel, sheetGlyph, type GlyphSheet } from './sheet.ts';

/** A picture whose pixels each hold one value, the same shape as the page's own pictures. */
export interface IndexedTarget {
  width: number;
  height: number;
  indices: Uint8Array;
}

/**
 * Paints a line's glyphs into a picture as one value, clipped to a box and the picture's own edges.
 *
 * @param picture The picture, changed in place.
 * @param sheet The font's glyph sheet, the one the line was laid out against.
 * @param glyphs The line, from `layoutLine`, in the picture's pixels.
 * @param index The value each lit pixel takes.
 * @param clip The layer's clip box, which nothing is drawn outside.
 */
export function paintTextIndexed(picture: IndexedTarget, sheet: GlyphSheet, glyphs: PlacedGlyph[], index: number, clip: TextBox): void {
  const left = Math.max(0, clip.x);
  const top = Math.max(0, clip.y);
  const right = Math.min(picture.width, clip.x + clip.width);
  const bottom = Math.min(picture.height, clip.y + clip.height);

  for (const placed of glyphs) {
    const found = sheetGlyph(sheet, placed.codepoint);

    if (!found) {
      continue;
    }

    const { glyph } = found;
    const originX = placed.x + glyph.left;
    const originY = placed.y + glyph.top;

    for (let row = 0; row < glyph.height; row++) {
      const y = originY + row;

      if (y < top || y >= bottom) {
        continue;
      }

      for (let column = 0; column < glyph.width; column++) {
        const x = originX + column;

        if (x >= left && x < right && glyphPixel(glyph, column, row)) {
          picture.indices[y * picture.width + x] = index;
        }
      }
    }
  }
}
