/**
 * The watch the page draws, square or round: how big it is, where a panel sits on it, and which cell a
 * point is in. One build serves both watches, so the page picks the shape from the watch it opened from.
 *
 * The round sums come from layout/round.ts, which the panel pictures are cut by as well, so a panel and its
 * picture land on the same spot.
 */

import { ROUND_WATCH, roundCellAt, roundGrid, roundRect } from '../layout/round';
import type { RoundGrid } from '../layout/round';
import type { FaceSetup } from '../face';
import { GRID_FIELD, SCREEN_H, SCREEN_W, cellAt, cellRect } from './grid';

// a type rather than an interface, so a box can go straight into an element's style
/** A box in the watch's own pixels. */
export type Box = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export interface WatchShape {
  /** The round watch's grid, or null for the square watch. */
  round: RoundGrid | null;
  width: number;
  height: number;
  /** How much bigger than the watch the page draws it, and how big while it stays in view at the top. */
  scale: number;
  pinnedScale: number;
  /** Where a block sits, in the watch's pixels. */
  rect(row: number, col: number, w: number, h: number): Box;
  /** The cell under a point, in the watch's pixels. */
  cellAt(x: number, y: number): { r: number; c: number };
}

// the square watch at one and a half times keeps a watch pixel a whole number of phone pixels on most
// phones. the round watch is wider, so it starts smaller, and the card's width can bring either down
// further on a narrow phone. pinned, the square watch keeps a Small panel 44 px tall, a full tap target,
// and the round watch keeps its shortest rows 44 px tall
const SQUARE_SCALE = 1.5;
const SQUARE_PINNED = 1.1;
const ROUND_SCALE = 1.25;
const ROUND_PINNED = 1.05;

/**
 * The watch a face is drawn on, from the watch the page opened from.
 *
 * @param face The face.
 * @param platform The watch, such as emery or gabbro.
 * @return The shape.
 */
export function shapeOf(face: FaceSetup, platform: string): WatchShape {
  if (platform === 'gabbro') {
    const grid = roundGrid(face.round.ring);

    return {
      round: grid,
      width: ROUND_WATCH,
      height: ROUND_WATCH,
      scale: ROUND_SCALE,
      pinnedScale: ROUND_PINNED,
      rect: (row, col, w, h) => roundRect(grid, row, col, w, h),
      cellAt: (x, y) => roundCellAt(grid, x, y),
    };
  }

  const field = face.field || GRID_FIELD;

  return {
    round: null,
    width: SCREEN_W,
    height: SCREEN_H,
    scale: SQUARE_SCALE,
    pinnedScale: SQUARE_PINNED,
    rect: (row, col, w, h) => cellRect(field, row, col, w, h),
    cellAt: (x, y) => cellAt(field, x, y),
  };
}

/**
 * A box drawn to fit a room with its proportions kept: as big as the room allows and never bigger than a
 * scale. Each caller rounds the way its pictures always have, so the result is left unrounded unless a
 * rounding is given.
 *
 * @param box The box, in the watch's pixels.
 * @param room The most width it can take, and the most height when that is held too, in px.
 * @param most The largest scale.
 * @param round How to round each side, or nothing to leave them as worked out.
 * @return The width and height in px.
 */
export function fitBox(box: { width: number; height: number }, room: { width: number; height?: number }, most: number, round: (value: number) => number = (value) => value): { width: number; height: number } {
  const scale = Math.min(most, room.width / box.width, room.height === undefined ? most : room.height / box.height);

  return { width: round(box.width * scale), height: round(box.height * scale) };
}

/**
 * A box in the watch's pixels as the page draws it at a scale.
 *
 * @param box The box, in the watch's pixels.
 * @param scale How many page pixels to a watch pixel.
 * @return The box in page pixels.
 */
export function scaled(box: Box, scale: number): Box {
  return { left: box.left * scale, top: box.top * scale, width: box.width * scale, height: box.height * scale };
}
