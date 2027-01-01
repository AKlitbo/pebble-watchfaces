/**
 * A glyph sheet: the glyphs of one of the face's fonts, cut from the face's build by `npm run gen:glyphs`, so the
 * settings page sets a slot's words in the watch's own pixels. A pixel font drawn as CSS text comes out smoothed
 * and a pixel or two off on most letters, so a page that has to match the watch reads the glyphs from here
 * instead.
 *
 * The generated `glyphs.g.ts` holds one sheet a font, by its resource name. Nothing here touches node, so the
 * page imports it as it is.
 */

/**
 * One glyph as a sheet keeps it: how far it moves the pen, where its pixels start against the pen and the top of
 * the line, its size, and its pixels as base64, a bit each, row after row, first pixel in the lowest bit.
 */
export type GlyphEntry = readonly [advance: number, left: number, top: number, width: number, height: number, bits: string];

/** One font's glyphs. */
export interface GlyphSheet {
  /** The line height, the pixel size the font was made at. */
  readonly height: number;
  /** The codepoint the watch draws for a character the font lacks. */
  readonly wildcard: number;
  /** The glyphs the sheet keeps, by codepoint. */
  readonly glyphs: Readonly<Record<number, GlyphEntry>>;
}

/** A glyph the way the painter draws it, with its pixels unpacked to bytes. */
export interface SheetGlyph {
  advance: number;
  left: number;
  top: number;
  width: number;
  height: number;
  bits: Uint8Array;
}

// each entry's pixels, unpacked once however often the page paints it
const unpacked = new WeakMap<GlyphEntry, SheetGlyph>();

/** Unpacks an entry's base64 pixels. */
function unpack(entry: GlyphEntry): SheetGlyph {
  let glyph = unpacked.get(entry);

  if (!glyph) {
    const text = atob(entry[5]);
    const bits = new Uint8Array(text.length);

    for (let at = 0; at < text.length; at++) {
      bits[at] = text.charCodeAt(at);
    }

    glyph = { advance: entry[0], left: entry[1], top: entry[2], width: entry[3], height: entry[4], bits };
    unpacked.set(entry, glyph);
  }

  return glyph;
}

/**
 * The glyph the watch draws for a codepoint: the font's own, else the font's box, else its space, as the watch
 * falls back.
 *
 * Watch firmware since 4.13 tries its own system font for a character the face's font lacks before the box.
 * A sheet only holds the face's fonts, so a page sets the box there. Keep the words a page shows to characters
 * the font holds, as the face's `characterRegex` allows them.
 *
 * @param sheet The font's sheet.
 * @param codepoint The character.
 * @return The glyph, and whether it stands in for a character the sheet lacks. Null when the sheet has neither
 *   the character nor the box nor a space.
 */
export function sheetGlyph(sheet: GlyphSheet, codepoint: number): { glyph: SheetGlyph; standIn: boolean } | null {
  const own = sheet.glyphs[codepoint];

  if (own) {
    return { glyph: unpack(own), standIn: false };
  }

  const standIn = sheet.glyphs[sheet.wildcard] ?? sheet.glyphs[0x20];

  return standIn ? { glyph: unpack(standIn), standIn: true } : null;
}

/**
 * Whether a glyph lights a pixel.
 *
 * @param glyph The glyph.
 * @param x Across, from the glyph's left edge.
 * @param y Down, from the glyph's top edge.
 * @return True when the watch draws that pixel in the text colour.
 */
export function glyphPixel(glyph: SheetGlyph, x: number, y: number): boolean {
  const bit = y * glyph.width + x;

  return ((glyph.bits[bit >> 3] >> (bit & 7)) & 1) === 1;
}
