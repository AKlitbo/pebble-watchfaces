/**
 * The grid the settings app draws: the four sizes, the first free spot for a tap, and where each cell
 * sits on the watch in emery's own pixels.
 *
 * Which cells a panel may take is the face's rule, from its builder's geometry.ts, so the app asks the
 * face rather than keeping a second copy of the rule.
 */

import type { Block, SizeKey } from '../../pkjs/types';
import { GRID_ROWS } from '../layout/grid';
import type { FaceSetup } from '../face';

/**
 * How many columns and rows a size covers.
 *
 * @param size The size key, such as `2x4`.
 * @return Its width in columns and height in rows.
 */
export function spanOf(size: SizeKey): { w: number; h: number } {
  const [rows, cols] = size.split('x').map((part) => parseInt(part, 10));

  return { w: cols, h: rows };
}

/**
 * Writes every size in a line the way the page shows sizes, `1×2` with the times sign, whether it came in
 * as a size key or in the capitals a Clay summary uses. Only a digit, an x, and a digit change, so a word
 * with an x in it stays as it is.
 *
 * @param text The line, such as `Time (1x2)` or `1X2 · 1 field`.
 * @return The line with each size written `1×2`.
 */
export function sizeText(text: string): string {
  return text.replace(/(\d)[xX](\d)/g, '$1×$2');
}

/**
 * The name a face gives a size, such as Small, or the key itself for a size the face does not list.
 *
 * @param face The face, for its sizes.
 * @param key The size key.
 * @return The name.
 */
export function sizeLabel(face: Pick<FaceSetup, 'sizes'>, key: string): string {
  return (face.sizes.find((size) => size.key === key) || { label: key }).label;
}

/**
 * The first spot a size fits, reading left to right and top to bottom, which is where a tap places a
 * panel.
 *
 * @param face The face, for its rule.
 * @param blocks The layout's blocks.
 * @param size The size to place.
 * @return The spot, or null when the layout has no room for it.
 */
export function firstSpot(face: FaceSetup, blocks: Block[], size: SizeKey): { row: number; col: number } | null {
  const span = spanOf(size);

  for (let row = 0; row < GRID_ROWS; row++) {
    for (const col of [0, 2]) {
      if (face.canPlace(blocks, row, col, span.w, span.h)) {
        return { row, col };
      }
    }
  }

  return null;
}

/**
 * Where a panel of a size goes for a tapped open spot. It takes the spot as its top left corner, or where the
 * face snaps a drop on that spot, as long as the snapped place still covers it. A swap keeps the old panel's
 * corner, since that is where the swap puts the new one.
 *
 * @param face The face, for its rule and its snap.
 * @param blocks The layout's blocks, without the panel being swapped.
 * @param at The tapped spot, or the swapped panel's corner.
 * @param size The size to place.
 * @param swap Whether it is a swap, which never snaps.
 * @return The spot, or null when it does not fit there.
 */
export function spotFor(face: FaceSetup, blocks: Block[], at: { row: number; col: number }, size: SizeKey, swap = false): { row: number; col: number } | null {
  const span = spanOf(size);

  if (face.canPlace(blocks, at.row, at.col, span.w, span.h)) {
    return { row: at.row, col: at.col };
  }

  if (swap) {
    return null;
  }

  const snapped = face.snapDrop({ r: at.row, c: at.col }, span.w, span.h);
  const covers = at.row >= snapped.row && at.row < snapped.row + span.h && at.col >= snapped.col && at.col < snapped.col + span.w;

  return covers && face.canPlace(blocks, snapped.row, snapped.col, span.w, span.h) ? snapped : null;
}

/**
 * The size a panel goes in at with a tap: the first of its sizes, in the face's tab order, that has a free
 * spot.
 *
 * @param face The face.
 * @param blocks The open layout's blocks.
 * @param sizes The sizes the panel comes in.
 * @return The size, or null when none has room.
 */
export function roomFor(face: FaceSetup, blocks: Block[], sizes: string[]): SizeKey | null {
  const order = face.sizes.map((size) => size.key).filter((key) => sizes.includes(key));

  return order.find((size) => firstSpot(face, blocks, size)) || null;
}

// emery's screen, in the watch's pixels
export const SCREEN_W = 200;
export const SCREEN_H = 228;
const GAP = 3;
const GUTTER = 4;
const FULL_W = 192;

/** Where a face has its panels on the square watch, in the watch's own pixels, as its layout.h has them. */
export interface Field {
  /** From the left edge of the watch to the panels. */
  edge: number;
  /** From the top of the watch to the first row. */
  top: number;
  /** How wide a panel two cells across is. */
  panel: number;
  /** How tall a small panel is. */
  row: number;
  /** How tall the middle row is, which a face can size. */
  middle: number;
}

// the watch centres the rows a layout uses. the builder shows all five, which puts the first one 8 px down
export const GRID_FIELD: Field = { edge: 4, top: 8, panel: 94, row: 40, middle: 40 };

const MIDDLE_ROW = 2;

/** How tall a row is on a field. */
function rowHeight(field: Field, row: number): number {
  return row === MIDDLE_ROW ? field.middle : field.row;
}

/** Where a row starts on a field. */
function rowTop(field: Field, row: number): number {
  let top = field.top;

  for (let each = 0; each < row; each++) {
    top += rowHeight(field, each) + GAP;
  }

  return top;
}

/** The picture size of each panel size, in the watch's pixels. */
export const SIZE_PX: Record<SizeKey, { width: number; height: number }> = {
  '1x2': { width: 94, height: 40 },
  '2x2': { width: 94, height: 83 },
  '1x4': { width: FULL_W, height: 40 },
  '2x4': { width: FULL_W, height: 83 },
};

/**
 * Where a block sits on the watch, in the watch's pixels.
 *
 * @param field Where the face has its panels.
 * @param row Its top row.
 * @param col Its left column, 0 or 2.
 * @param w How many columns it covers.
 * @param h How many rows.
 * @return Its box.
 */
export function cellRect(field: Field, row: number, col: number, w: number, h: number): { left: number; top: number; width: number; height: number } {
  const top = rowTop(field, row);
  const bottom = rowTop(field, row + h - 1) + rowHeight(field, row + h - 1);

  return {
    left: col === 0 ? field.edge : field.edge + field.panel + GUTTER,
    top,
    width: w === 4 ? field.panel * 2 + GUTTER : field.panel,
    height: bottom - top,
  };
}

/**
 * The cell under a point on the watch, in the watch's pixels. A point in a gap belongs to the cell
 * before it, and one past an edge to the nearest cell.
 *
 * @param field Where the face has its panels.
 * @param x Across, from the watch's left.
 * @param y Down, from its top.
 * @return The row and column, the column 0 or 2.
 */
export function cellAt(field: Field, x: number, y: number): { r: number; c: number } {
  let row = 0;

  while (row < GRID_ROWS - 1 && y >= rowTop(field, row + 1) - GAP) {
    row++;
  }

  return { r: row, c: x < field.edge + field.panel + GUTTER / 2 ? 0 : 2 };
}
