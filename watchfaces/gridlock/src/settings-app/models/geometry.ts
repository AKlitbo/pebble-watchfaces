/**
 * The grid rules for this face's layout builder: what sizes its panels come in, and
 * whether a block fits where the user wants to drop it.
 */

import { GRID_COLS, GRID_ROWS, occupancyGrid } from '../../../../../libs/panel-kit/src/settings-app/models/grid';
import type { Block, SizeKey } from '../../../../../libs/panel-kit/src/settings-app/models/panel.models';
import type { RoundRing } from '../../../../../libs/panel-kit/src/settings-app/models/round-grid';

// the ring the panels follow on a round watch, as the face's ring.h has it
export const ROUND_RING: RoundRing = { ring: 127, inner: 2 };

// the order is the order the palette's size tabs show
export const BLOCK_SIZES: Array<{ w: number; h: number; label: string; key: SizeKey }> = [
  { w: 2, h: 1, label: 'Small', key: '1x2' },
  { w: 4, h: 1, label: 'Wide', key: '1x4' },
  { w: 2, h: 2, label: 'Big', key: '2x2' },
  { w: 4, h: 2, label: 'Big Wide', key: '2x4' },
];

/**
 * Whether a block of this size can sit at row/col without falling off the
 * grid, starting mid row, or covering another block. ignoreIdx is how a move
 * ignores the block being moved.
 *
 * @param blocks The placed blocks.
 * @param row The top row it would take.
 * @param col The left column.
 * @param w How many columns it covers.
 * @param h How many rows.
 * @param ignoreIdx The index of a placed block to treat as empty.
 * @return True when it fits.
 */
export function canPlace(
  blocks: Block[],
  row: number,
  col: number,
  w: number,
  h: number,
  ignoreIdx?: number
): boolean {
  if (row < 0 || col < 0 || row + h > GRID_ROWS || col + w > GRID_COLS) {
    return false;
  }

  if (w === 2 && col !== 0 && col !== 2) {
    return false;
  }

  if (w === 4 && col !== 0) {
    return false;
  }

  const grid = occupancyGrid(blocks);

  for (let r = row; r < row + h; r++) {
    for (let c = col; c < col + w; c++) {
      if (grid[r][c] !== null && grid[r][c] !== ignoreIdx) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Snaps a raw drop cell to where a block of this size would actually land.
 * Half width blocks start at column 0 or 2, full width ones at 0, and the
 * row is pulled up so the block stays on the grid.
 *
 * @param target The cell under the pointer.
 * @param w How many columns the block covers.
 * @param h How many rows.
 * @return The cell its top left goes in. It can still be taken, which canPlace checks.
 */
export function snapDrop(target: { r: number; c: number }, w: number, h: number): { row: number; col: number } {
  let col = target.c < 2 ? 0 : 2;

  if (w === 4) {
    col = 0;
  }

  let row = target.r;

  if (row + h > GRID_ROWS) {
    row = GRID_ROWS - h;
  }

  return { row: row, col: col };
}
