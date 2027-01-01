/**
 * Reads a Pebble font resource, the file the SDK's font generator makes from a face's TTF at one pixel size.
 *
 * The build keeps each font twice. The resource pack the watch reads holds the bare font, and the build folder
 * keeps a pickled copy of each resource as `<file>.<NAME>.reso` beside it, with the same bytes stored under
 * `data`. Either way the font is version 3: a header, a hash table of four bytes a bucket, the offset tables of
 * a codepoint and an offset each, then the glyphs. Each glyph opens with its width, height, left, top, and
 * advance, then its pixels a bit each, row after row with no padding between rows, first pixel in the lowest
 * bit. A font built with RLE4 keeps its pixels as runs instead, and its height byte counts the runs.
 *
 * The watch draws a glyph with its top left corner at the pen plus left and top, and moves the pen on by the
 * advance. There is no kerning. The line height is the header's height, which is the size the font was made at.
 *
 * Nothing here touches node, so a spec can hand it bytes it made up.
 */

/** One glyph: where it sits against the pen, how far it moves the pen, and its pixels. */
export interface PebbleGlyph {
  /** How far the pen moves on after it, in pixels. */
  advance: number;
  /** Where its pixels start across from the pen. */
  left: number;
  /** Where its pixels start down from the top of the line. */
  top: number;
  width: number;
  height: number;
  /** Its pixels a bit each, row after row, first pixel in the lowest bit of the first byte. */
  bits: Uint8Array;
}

/** A whole font. */
export interface PebbleFont {
  /** The line height, which is the pixel size the font was made at. */
  height: number;
  /** The codepoint the watch draws for a character the font lacks, a box. */
  wildcard: number;
  /** Every glyph the font holds, by codepoint. */
  glyphs: Map<number, PebbleGlyph>;
}

/** Font version 3, which every SDK since 3.0 writes. */
const FONT_VERSION = 3;

/** The feature bit for two byte offsets in the offset tables. Without it they take four. */
const FEATURE_OFFSET_16 = 0x01;

/** The feature bit for glyph pixels kept as RLE4 runs. */
const FEATURE_RLE4 = 0x02;

/** The five bytes in front of each glyph's pixels. */
const GLYPH_HEADER = 5;

/** How many bytes a glyph's pixels take, a bit each. */
function bitBytes(width: number, height: number): number {
  return Math.ceil((width * height) / 8);
}

/**
 * Unpacks RLE4 runs into plain pixels. Each byte holds two runs, the low four bits first. A run's top bit is its
 * colour and its low three bits one less than its length.
 */
function unpackRuns(bytes: Uint8Array, start: number, runs: number): { bits: Uint8Array; pixels: number } {
  // a run is at most eight pixels
  const bits = new Uint8Array(runs);
  let pixels = 0;

  for (let run = 0; run < runs; run++) {
    const nibble = (bytes[start + (run >> 1)] >> ((run & 1) * 4)) & 0x0f;
    const length = (nibble & 0x07) + 1;

    for (let step = 0; step < length; step++) {
      if (nibble & 0x08) {
        bits[pixels >> 3] |= 1 << (pixels & 7);
      }

      pixels++;
    }
  }

  return { bits, pixels };
}

/**
 * Reads a version 3 Pebble font.
 *
 * It walks the hash table the way the watch looks a glyph up, so a glyph the watch could never find is never
 * read either.
 *
 * @param bytes The font's bytes, as the resource pack holds them.
 * @return The font. Bytes that are not a version 3 font, or that stop partway through, throw.
 */
export function readPebbleFont(bytes: Uint8Array): PebbleFont {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  if (bytes.length < 10 || bytes[0] !== FONT_VERSION) {
    throw new Error(`not a version ${FONT_VERSION} Pebble font`);
  }

  const height = bytes[1];
  const wildcard = view.getUint16(4, true);
  const hashSize = bytes[6];
  const pointBytes = bytes[7];
  const headerSize = bytes[8];
  const features = bytes[9];
  const offsetBytes = features & FEATURE_OFFSET_16 ? 2 : 4;
  const tables = headerSize + hashSize * 4;
  const entrySize = pointBytes + offsetBytes;
  const glyphs = new Map<number, PebbleGlyph>();
  let entries = 0;

  for (let bucket = 0; bucket < hashSize; bucket++) {
    entries += bytes[headerSize + bucket * 4 + 1];
  }

  const glyphTable = tables + entries * entrySize;

  for (let bucket = 0; bucket < hashSize; bucket++) {
    const count = bytes[headerSize + bucket * 4 + 1];
    const first = tables + view.getUint16(headerSize + bucket * 4 + 2, true);

    for (let index = 0; index < count; index++) {
      const entry = first + index * entrySize;
      const point = pointBytes === 4 ? view.getUint32(entry, true) : view.getUint16(entry, true);
      const offset = offsetBytes === 4 ? view.getUint32(entry + pointBytes, true) : view.getUint16(entry + pointBytes, true);

      // offset 0 is the zeroed block the table opens with, which marks a codepoint the font leaves out
      if (offset === 0) {
        continue;
      }

      const at = glyphTable + offset;

      if (at + GLYPH_HEADER > bytes.length) {
        throw new Error(`the font stops partway through the glyph for ${point}`);
      }

      const width = bytes[at];
      const stored = bytes[at + 1];
      const glyph = { advance: view.getInt8(at + 4), left: view.getInt8(at + 2), top: view.getInt8(at + 3), width, height: stored, bits: new Uint8Array(0) };

      if (features & FEATURE_RLE4 && width > 0) {
        if (at + GLYPH_HEADER + Math.ceil(stored / 2) > bytes.length) {
          throw new Error(`the font stops partway through the glyph for ${point}`);
        }

        const unpacked = unpackRuns(bytes, at + GLYPH_HEADER, stored);

        glyph.height = Math.floor(unpacked.pixels / width);
        glyph.bits = unpacked.bits.slice(0, bitBytes(width, glyph.height));
      } else if (!(features & FEATURE_RLE4)) {
        glyph.bits = bytes.slice(at + GLYPH_HEADER, at + GLYPH_HEADER + bitBytes(width, stored));
      } else {
        glyph.height = 0;
      }

      if (glyph.bits.length < bitBytes(glyph.width, glyph.height)) {
        throw new Error(`the font stops partway through the glyph for ${point}`);
      }

      glyphs.set(point, glyph);
    }
  }

  return { height, wildcard, glyphs };
}

/** The bytes of a pickle's `data` key, as a short string, with or without the memo that may follow. */
const DATA_KEY = [0x8c, 0x04, 0x64, 0x61, 0x74, 0x61];

/** Where a run of bytes first sits in a buffer, or -1. */
function indexOfBytes(bytes: Uint8Array, wanted: number[]): number {
  for (let at = 0; at + wanted.length <= bytes.length; at++) {
    if (wanted.every((byte, step) => bytes[at + step] === byte)) {
      return at;
    }
  }

  return -1;
}

/**
 * The font's bytes inside a build's pickled `.reso` file: the bytes stored under its `data` key.
 *
 * The pickle stores the key as a short string and the bytes straight after it, as BINBYTES with a four byte
 * length or SHORT_BINBYTES with a one byte length, sometimes with a memo between.
 *
 * @param pickle The `.reso` file's bytes.
 * @return The resource's bytes. A file with no `data` key, or one whose bytes run past its end, throws.
 */
export function resoData(pickle: Uint8Array): Uint8Array {
  const key = indexOfBytes(pickle, DATA_KEY);

  if (key < 0) {
    throw new Error('no data key in the resource file');
  }

  const view = new DataView(pickle.buffer, pickle.byteOffset, pickle.byteLength);
  let at = key + DATA_KEY.length;

  // MEMOIZE
  if (pickle[at] === 0x94) {
    at++;
  }

  let start = -1;
  let length = 0;

  // BINBYTES
  if (pickle[at] === 0x42) {
    start = at + 5;
    length = view.getUint32(at + 1, true);
  }

  // SHORT_BINBYTES
  if (pickle[at] === 0x43) {
    start = at + 2;
    length = pickle[at + 1];
  }

  if (start < 0 || start + length > pickle.length) {
    throw new Error('the resource file\'s data is not a run of bytes it holds');
  }

  return pickle.subarray(start, start + length);
}
