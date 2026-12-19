/**
 * The grid every mosaic face's layout builder draws, four columns by five rows. Each face keeps its own rules
 * for which cells a panel may sit on.
 *
 * This is a Clay builder piece. esbuild bundles it into the component's initialize, which runs in the config
 * webview, so it sticks to browser APIs.
 */

import type { Block, SizeKey } from '../types';

export const GRID_ROWS = 5;
export const GRID_COLS = 4;

/**
 * The size key for a block's size. Every block is one of the four sizes, since a face's parser snaps to them.
 *
 * @param w How many columns it covers.
 * @param h How many rows.
 * @return The key, rows first, such as "1x2".
 */
export function sizeKey(w: number, h: number): SizeKey {
  return (h + 'x' + w) as SizeKey;
}

/**
 * A row by column map of which block index covers each cell, null for empty.
 *
 * @param blocks The placed blocks.
 * @return The map, read as grid[row][col].
 */
export function occupancyGrid(blocks: Block[]): Array<Array<number | null>> {
  const grid: Array<Array<number | null>> = [];

  for (let r = 0; r < GRID_ROWS; r++) {
    grid[r] = [null, null, null, null];
  }

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];

    for (let row = block.row; row < block.row + block.h; row++) {
      for (let col = block.col; col < block.col + block.w; col++) {
        if (row < GRID_ROWS && col < GRID_COLS) {
          grid[row][col] = i;
        }
      }
    }
  }

  return grid;
}
