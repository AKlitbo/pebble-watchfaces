/**
 * Specs for reading a Pebble font out of a build.
 *
 * A misread byte here moves a glyph a pixel, swaps its rows, or drops it, and the settings page then sets
 * words the watch never draws. What is worth pinning is where each glyph sits against the pen, its pixels in
 * the order the watch reads them, the RLE4 runs some fonts keep, both offset widths, and the font's bytes
 * coming out of the build's pickled resource whole. The fonts here are small made-up ones.
 */
import { describe, expect, test } from 'vitest';
import { fontBytes, resoBytes, type FontGlyph } from './testing/pebble-fonts.ts';
import { readPebbleFont, resoData } from './pebble-font.ts';

/** A lopsided glyph, so a row or a bit read the wrong way round shows. */
const ARROW: FontGlyph = { codepoint: 0x41, advance: 5, left: 1, top: 2, rows: ['##.', '#..', '.##'] };

/** A glyph with a negative left, which the font keeps as a signed byte. */
const HOOK: FontGlyph = { codepoint: 0x6a, advance: 3, left: -1, top: 4, rows: ['.#', '.#', '#.'] };

/** A space, which has an advance and no pixels. */
const SPACE: FontGlyph = { codepoint: 0x20, advance: 2, left: 0, top: 0, rows: [] };

/** The rows a read glyph draws, as `#` and `.`. */
function rowsOf(glyph: { width: number; height: number; bits: Uint8Array }): string[] {
  return Array.from({ length: glyph.height }, (unused, row) =>
    Array.from({ length: glyph.width }, (blank, column) => {
      const bit = row * glyph.width + column;

      return (glyph.bits[bit >> 3] >> (bit & 7)) & 1 ? '#' : '.';
    }).join('')
  );
}

describe('readPebbleFont', () => {
  /** The line height and the box are what the layout and the fallback read, so a slip there moves every line. */
  test('reads the height and the box codepoint', () => {
    const font = readPebbleFont(fontBytes([ARROW], { height: 14, wildcard: 0x3f }));

    const result = { height: font.height, wildcard: font.wildcard };

    expect(result).toEqual({ height: 14, wildcard: 0x3f });
  });

  /** A glyph's spot and advance place every letter after it, and its rows have to come out the right way round. */
  test('reads a glyph\'s spot, advance, and pixels', () => {
    const font = readPebbleFont(fontBytes([ARROW, SPACE], { height: 10 }));
    const glyph = font.glyphs.get(0x41)!;

    const result = { advance: glyph.advance, left: glyph.left, top: glyph.top, rows: rowsOf(glyph) };

    expect(result).toEqual({ advance: 5, left: 1, top: 2, rows: ['##.', '#..', '.##'] });
  });

  /** A hanging letter starts left of the pen, so its left has to read as negative rather than 255. */
  test('reads a negative left as negative', () => {
    const font = readPebbleFont(fontBytes([HOOK], { height: 10 }));

    const result = font.glyphs.get(0x6a)!.left;

    expect(result).toBe(-1);
  });

  /** A font built with RLE4 has to draw the same pixels as one without, or those faces' words come out as noise. */
  test('unpacks RLE4 runs to the same pixels', () => {
    const long: FontGlyph = { codepoint: 0x42, advance: 12, left: 0, top: 0, rows: ['##########..', '..##########'] };
    const font = readPebbleFont(fontBytes([ARROW, long], { height: 10, rle: true }));

    const result = [rowsOf(font.glyphs.get(0x41)!), rowsOf(font.glyphs.get(0x42)!)];

    expect(result).toEqual([['##.', '#..', '.##'], ['##########..', '..##########']]);
  });

  /** A big font's glyph table passes 64 KB and takes four byte offsets, which shift every entry after the first. */
  test('reads four byte offsets', () => {
    const font = readPebbleFont(fontBytes([ARROW, HOOK, SPACE], { height: 10, wideOffsets: true }));

    const result = [...font.glyphs.keys()].sort((first, second) => first - second);

    expect(result).toEqual([0x20, 0x41, 0x6a]);
  });

  /** An older font version lays its tables out differently, so reading one would give the page wrong glyphs. */
  test('refuses a font that is not version 3', () => {
    const bytes = fontBytes([ARROW], { height: 10 });

    bytes[0] = 2;

    expect(() => readPebbleFont(bytes)).toThrow('not a version 3 Pebble font');
  });

  /** A font cut short partway would hand back a glyph with pixels from past its end. */
  test('refuses a font that stops partway through a glyph', () => {
    const bytes = fontBytes([ARROW], { height: 10 });

    expect(() => readPebbleFont(bytes.subarray(0, bytes.length - 6))).toThrow('stops partway');
  });
});

describe('resoData', () => {
  /** The build pickles each font with its bytes under data, and the reader needs exactly those bytes. */
  test('finds bytes stored as BINBYTES', () => {
    const data = fontBytes([ARROW], { height: 10 });

    const result = resoData(resoBytes(data));

    expect(Array.from(result)).toEqual(Array.from(data));
  });

  /** A resource under 256 bytes is pickled with a one byte length, which sits one byte closer to the data. */
  test('finds bytes stored as SHORT_BINBYTES', () => {
    const data = new Uint8Array([3, 10, 0, 0]);

    const result = resoData(resoBytes(data, true));

    expect(Array.from(result)).toEqual([3, 10, 0, 0]);
  });

  /** A length that runs past the file would read whatever follows as font. */
  test('refuses a length that runs past the file', () => {
    const file = resoBytes(new Uint8Array(40));

    expect(() => resoData(file.subarray(0, 50))).toThrow('not a run of bytes');
  });
});
