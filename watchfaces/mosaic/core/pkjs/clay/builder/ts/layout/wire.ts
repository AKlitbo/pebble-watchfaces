/**
 * The LAYOUT wire string the watch reads: one "module,row,col,w,h" entry per placed block, joined with
 * semicolons. It is a free grid so each block keeps its own position and nothing has to collapse into a fixed
 * row shape.
 *
 * Every mosaic face writes it the same way. Each reads it back with its own codec.ts, which moves a block its
 * grid has no room for.
 *
 * This is a Clay builder piece. esbuild bundles it into the component's initialize, which runs in the config
 * webview, so it sticks to browser APIs.
 */

import type { Block } from '../types';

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
