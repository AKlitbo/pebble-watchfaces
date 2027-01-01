/**
 * The LAYOUT wire string the watch reads: one "module,row,col,w,h" entry per placed block, joined with
 * semicolons. It is a free grid so each block keeps its own position and nothing has to collapse into a fixed
 * row shape.
 *
 * Every panel-kit face writes it and reads it back the same way. Reading it moves a block onto the face's own
 * grid by the face's sizes and its snapDrop, the rule a drop follows.
 */

import type { Block } from '../../models/panel.models';
import type { FaceSetup } from '../../models/face.models';

/**
 * What an empty grid sends instead of an empty string.
 *
 * The watch keeps an empty string only for a setting whose default is empty, and
 * every layout has a default, so "" would leave the old layout in place. A single
 * character that parses to no blocks clears it.
 */
export const EMPTY_LAYOUT = '0';

/**
 * Dumps the placed blocks to the wire string, sorted by row then column so
 * the same layout always writes the same text. An empty grid writes the
 * marker, which is the only form of "nothing" that survives the trip.
 *
 * @param blocks The placed blocks, in any order.
 * @return The wire string.
 */
export function serializeLayout(blocks: Block[]): string {
  const sorted = blocks.slice().sort(function (a, b) {
    return a.row - b.row || a.col - b.col;
  });

  const out = sorted.map(function (block) {
    return [block.module, block.row, block.col, block.w, block.h].join(',');
  });

  return out.join(';') || EMPTY_LAYOUT;
}

/** The largest of a face's sizes along one side that is no bigger than the one asked for, or its smallest. */
function snapTo(sides: number[], asked: number): number {
  const fits = sides.filter((side) => side <= asked);

  return fits.length > 0 ? Math.max(...fits) : Math.min(...sides);
}

/**
 * Reads a wire string back into a fresh blocks array. Junk segments and module 0 are skipped. The width and
 * height each snap to the face's sizes, and the face's snapDrop moves the block onto a spot its grid has, so an
 * edited import or a layout from a face with a wider grid cannot draw a block off the watch screen.
 *
 * @param text The wire string.
 * @param face The face's sizes and its rule for where a drop lands.
 * @return The blocks, in the order the string has them.
 */
export function parseLayoutString(text: string, face: Pick<FaceSetup, 'sizes' | 'snapDrop'>): Block[] {
  const blocks: Block[] = [];
  const widths = face.sizes.map((size) => size.w);
  const heights = face.sizes.map((size) => size.h);

  (text || '').split(';').forEach((segment) => {
    const parts = segment.split(',');
    const module = parseInt(parts[0], 10) || 0;

    // a segment short of five numbers, or module 0, is not a real block
    if (parts.length < 5 || !module) {
      return;
    }

    const w = snapTo(widths, parseInt(parts[3], 10));
    const h = snapTo(heights, parseInt(parts[4], 10));
    // snapDrop pulls a row back up off the bottom, so only the top is clamped here
    const spot = face.snapDrop({ r: Math.max(0, parseInt(parts[1], 10) || 0), c: parseInt(parts[2], 10) || 0 }, w, h);

    blocks.push({ module: module, row: spot.row, col: spot.col, w: w, h: h });
  });

  return blocks;
}
