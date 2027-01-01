/**
 * The round watch's grid: where its rows are, which cell a point is in, and the picture of a panel in the very
 * spot it is placed.
 *
 * The grid has the same rows and columns as the square one, so a layout means the same on both. Only the row
 * heights differ, since the rows at the top and bottom make up for what the ring cuts off them.
 */

import { GRID_COLS, GRID_ROWS } from './grid';

/** The ring a face's panels follow, in the watch's own pixels. Its ring.h has the same two numbers. */
export interface RoundRing {
  /** The ring's radius. */
  ring: number;
  /** From the middle of the watch to a half width panel's inner edge, below zero for past the middle. */
  inner: number;
}

/** The parts of the grid that follow from the ring. */
export interface RoundGrid {
  /** Where the top row starts. */
  top: number;
  /** How tall the middle row is. A smaller ring takes its lost height from this one. */
  middle: number;
  /** How wide the left column is, from the edge of the watch. */
  left: number;
}

/** The watch's own pixels, which the grid is drawn at one for one. */
const END_ROW = 56;
const SIDE_ROW = 42;
const GAP = 4;

/** How wide and tall the round watch is, in its own pixels. */
export const ROUND_WATCH = 260;

/**
 * How far a circle round the watch's middle reaches either side of it on one line, the watch's round_reach_at. It
 * works at twice the size, since a line's own middle sits half a pixel down, and rounds down the way the watch
 * does.
 *
 * @param radius The circle's radius.
 * @param line The line, from the top of the watch.
 * @return The reach in pixels, or 0 above and below the circle.
 */
export function ringReach(radius: number, line: number): number {
  const down = 2 * (line - ROUND_WATCH / 2) + 1;
  const room = 4 * radius * radius - down * down;

  return room <= 0 ? 0 : Math.floor(Math.floor(Math.sqrt(room)) / 2);
}

const WATCH = ROUND_WATCH;

/** The row in the middle of the watch, which is the one a face can size. */
const MIDDLE_ROW = 2;

/**
 * Works out where a ring puts the grid's rows and columns.
 *
 * @param face The face's ring.
 * @return The grid to draw.
 */
export function roundGrid(face: RoundRing): RoundGrid {
  return {
    top: WATCH / 2 - face.ring,
    middle: face.ring * 2 - (END_ROW + SIDE_ROW + GAP * 2) * 2,
    left: WATCH / 2 - face.inner,
  };
}

/** How tall one row is. */
function rowHeight(grid: RoundGrid, row: number): number {
  if (row === MIDDLE_ROW) {
    return grid.middle;
  }

  return row === 0 || row === GRID_ROWS - 1 ? END_ROW : SIDE_ROW;
}

/** How tall a panel is that starts on this row. */
function panelHeight(grid: RoundGrid, row: number, h: number): number {
  return h === 1 ? rowHeight(grid, row) : rowHeight(grid, row) + GAP + rowHeight(grid, row + 1);
}

/**
 * The cell a point in the grid is in. A point in a gap belongs to the cell before it, and one past an edge to
 * the cell along it.
 *
 * @param grid The face's ring.
 * @param x Pixels from the grid's left.
 * @param y Pixels from its top.
 * @return The cell's row and column.
 */
export function roundCellAt(grid: RoundGrid, x: number, y: number): { r: number; c: number } {
  let r = 0;
  let next = grid.top + rowHeight(grid, 0) + GAP;

  while (r < GRID_ROWS - 1 && y >= next) {
    r++;
    next += rowHeight(grid, r) + GAP;
  }

  const c = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(x / (WATCH / GRID_COLS))));

  return { r: r, c: c };
}

/**
 * Where a panel sits on the round watch, in the watch's pixels, which is the box its strip picture fills.
 *
 * @param grid The face's ring.
 * @param row The row it starts on.
 * @param col The column it starts on.
 * @param w How many columns it covers.
 * @param h How many rows.
 * @return Its box.
 */
export function roundRect(grid: RoundGrid, row: number, col: number, w: number, h: number): { left: number; top: number; width: number; height: number } {
  const right = w < GRID_COLS && col >= GRID_COLS / 2;
  let top = grid.top;

  for (let above = 0; above < row; above++) {
    top += rowHeight(grid, above) + GAP;
  }

  return {
    left: right ? grid.left + GAP : 0,
    top: top,
    width: w === GRID_COLS ? WATCH : right ? WATCH - grid.left - GAP : grid.left,
    height: panelHeight(grid, row, h),
  };
}

/**
 * Whether a middle row panel wears its header along its bottom edge, the watch's round_header_below. Every
 * header faces the bar row, such as a wide clock, from both sides. With no bar row the headers face the middle
 * of the watch, so none is squeezed against the narrow end.
 *
 * @param row The row the panel starts on.
 * @param rows How many rows it covers.
 * @param bar The row the headers face, or -1 for none.
 * @return True for a header along the bottom.
 */
export function roundHeaderBelow(row: number, rows: number, bar: number): boolean {
  if (bar >= 0) {
    return row + rows <= bar;
  }

  return (row + rows) * 2 < GRID_ROWS;
}

/**
 * Where a placed panel's picture starts in the packed image.
 *
 * A strip has the panel in each row it can start in from the top down, with the left and right columns side by
 * side as they are on the watch.
 *
 * @param grid The face's ring.
 * @param strip Where the panel's strip starts, as "x,y".
 * @param row The row the panel starts on.
 * @param col The column it starts on.
 * @param w How many columns it covers.
 * @param h How many rows.
 * @return The picture's corner in the image.
 */
export function pictureAt(grid: RoundGrid, strip: string, row: number, col: number, w: number, h: number): { x: number; y: number } {
  const corner = strip.split(',').map(Number);
  let y = corner[1];

  for (let above = 0; above < row; above++) {
    y += panelHeight(grid, above, h);
  }

  return { x: corner[0] + (w < GRID_COLS && col >= GRID_COLS / 2 ? grid.left + GAP : 0), y: y };
}
