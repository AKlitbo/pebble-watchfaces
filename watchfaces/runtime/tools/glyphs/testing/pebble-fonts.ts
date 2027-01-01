/**
 * Made-up Pebble fonts for the glyph sheet specs, written byte for byte the way the SDK's font generator writes
 * them, so a spec can hand the reader a font small enough to check by eye.
 *
 * A glyph is drawn as rows of `#` and `.`, each row the same length.
 */

/** One made-up glyph. */
export interface FontGlyph {
  codepoint: number;
  advance: number;
  left: number;
  top: number;
  /** The pixels, `#` lit and `.` not, one string a row. */
  rows: string[];
}

/** How to write the font. */
export interface FontOptions {
  height: number;
  /** The codepoint of the box, the box wildcard the generator uses when left out. */
  wildcard?: number;
  /** Keep the pixels as RLE4 runs. */
  rle?: boolean;
  /** Write four byte offsets rather than two. */
  wideOffsets?: boolean;
}

/** The generator's hash table size. */
const HASH_SIZE = 255;

/** A glyph's pixels in reading order. */
function pixelsOf(glyph: FontGlyph): number[] {
  return glyph.rows.flatMap((row) => [...row].map((char) => (char === '#' ? 1 : 0)));
}

/** Pixels packed a bit each, first pixel in the lowest bit, padded to whole four byte blocks. */
function packBits(pixels: number[]): number[] {
  const bytes = new Array<number>(Math.ceil(pixels.length / 32) * 4).fill(0);

  pixels.forEach((pixel, at) => {
    bytes[at >> 3] |= pixel << (at & 7);
  });

  return bytes;
}

/** Pixels packed as RLE4 runs of up to eight, two runs a byte, padded to whole four byte blocks. */
function packRuns(pixels: number[]): { bytes: number[]; runs: number } {
  const runs: Array<[number, number]> = [];

  for (const pixel of pixels) {
    const last = runs[runs.length - 1];

    if (last && last[0] === pixel && last[1] < 8) {
      last[1]++;
    } else {
      runs.push([pixel, 1]);
    }
  }

  const count = runs.length;

  if (runs.length % 2 === 1) {
    runs.push([0, 1]);
  }

  const bytes: number[] = [];

  for (let at = 0; at < runs.length; at += 2) {
    const [first, second] = [runs[at], runs[at + 1]];

    bytes.push((first[0] << 3) | (first[1] - 1) | (second[0] << 7) | ((second[1] - 1) << 4));
  }

  while (bytes.length % 4 !== 0) {
    bytes.push(0);
  }

  return { bytes, runs: count };
}

/**
 * A version 3 Pebble font holding the glyphs given.
 *
 * @param glyphs The glyphs.
 * @param options The line height, the box's codepoint, and how the pixels and offsets are kept.
 * @return The font's bytes.
 */
export function fontBytes(glyphs: FontGlyph[], options: FontOptions): Uint8Array {
  const offsetBytes = options.wideOffsets ? 4 : 2;
  const features = (options.wideOffsets ? 0 : 0x01) | (options.rle ? 0x02 : 0);
  const glyphTable: number[] = [0, 0, 0, 0];
  const entries: Array<{ codepoint: number; offset: number }> = [];

  for (const glyph of glyphs) {
    const pixels = pixelsOf(glyph);
    const width = glyph.rows[0]?.length ?? 0;
    const packed = options.rle ? packRuns(pixels) : { bytes: packBits(pixels), runs: glyph.rows.length };

    entries.push({ codepoint: glyph.codepoint, offset: glyphTable.length });
    glyphTable.push(width, packed.runs, glyph.left & 255, glyph.top & 255, glyph.advance & 255, ...packed.bytes);
  }

  entries.sort((first, second) => first.codepoint - second.codepoint);

  const buckets: Array<typeof entries> = Array.from({ length: HASH_SIZE }, () => []);

  for (const entry of entries) {
    buckets[entry.codepoint % HASH_SIZE].push(entry);
  }

  const header = [3, options.height, entries.length & 255, entries.length >> 8, 0, 0, HASH_SIZE, 2, 10, features];
  const wildcard = options.wildcard ?? 0x25af;

  header[4] = wildcard & 255;
  header[5] = wildcard >> 8;

  const hash: number[] = [];
  const tables: number[] = [];

  buckets.forEach((bucket, index) => {
    hash.push(index, bucket.length, tables.length & 255, tables.length >> 8);

    for (const entry of bucket) {
      tables.push(entry.codepoint & 255, entry.codepoint >> 8);

      for (let step = 0; step < offsetBytes; step++) {
        tables.push((entry.offset >> (step * 8)) & 255);
      }
    }
  });

  return new Uint8Array([...header, ...hash, ...tables, ...glyphTable]);
}

/**
 * A build's pickled `.reso` file holding some bytes under `data`, with enough around it to look like one.
 *
 * @param data The resource's bytes.
 * @param short Store them as SHORT_BINBYTES, which takes a one byte length, rather than BINBYTES.
 * @return The file's bytes.
 */
export function resoBytes(data: Uint8Array, short = false): Uint8Array {
  const lead = [0x80, 0x05, 0x8c, 0x04, ...Buffer.from('name'), 0x94, 0x8c, 0x07, ...Buffer.from('FONT_14'), 0x94];
  const key = [0x8c, 0x04, ...Buffer.from('data'), 0x94];
  const length = short ? [0x43, data.length] : [0x42, data.length & 255, (data.length >> 8) & 255, (data.length >> 16) & 255, data.length >>> 24];

  return new Uint8Array([...lead, ...key, ...length, ...data, 0x75, 0x62, 0x2e]);
}

/**
 * A glyph sheet holding the glyphs given, as the glyphs tool would write it from a font holding them.
 *
 * @param height The line height.
 * @param glyphs The glyphs.
 * @param wildcard The box's codepoint, the generator's when left out.
 * @return The sheet.
 */
export function glyphSheet(height: number, glyphs: FontGlyph[], wildcard = 0x25af): { height: number; wildcard: number; glyphs: Record<number, readonly [number, number, number, number, number, string]> } {
  const entries: Record<number, readonly [number, number, number, number, number, string]> = {};

  for (const glyph of glyphs) {
    const pixels = pixelsOf(glyph);
    const bits = packBits(pixels).slice(0, Math.ceil(pixels.length / 8));

    entries[glyph.codepoint] = [glyph.advance, glyph.left, glyph.top, glyph.rows[0]?.length ?? 0, glyph.rows.length, Buffer.from(bits).toString('base64')];
  }

  return { height, wildcard, glyphs: entries };
}
