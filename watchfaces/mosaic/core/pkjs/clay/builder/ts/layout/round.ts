/**
 * The round watch's grid: where its rows are, which cell a point is in, and the picture of a panel in the very
 * spot it is placed.
 *
 * The grid has the same rows and columns as the square one, so a layout means the same on both. Only the row
 * heights differ, since the rows at the top and bottom make up for what the ring cuts off them.
 *
 * This is a Clay builder piece. esbuild bundles it into the component's initialize, which runs in the config
 * webview, so it sticks to browser APIs.
 */

import { GRID_COLS, GRID_ROWS } from './grid';

/** The packed pictures, from round-panels.g.js. */
export interface RoundPanels {
  image: string;
  width: number;
  height: number;
  /** Where each panel's strip starts, as "x,y" by label and size. */
  at: Record<string, Record<string, string>>;
  /** Where the picture of the bare face starts, for a face that draws more than its panels. */
  face?: string;
  /** The bare face on the square watch, as a data URL, for the same faces. square.ts draws it. */
  square?: string;
}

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

/** The watch's own pixels, which the grid is drawn at one for one. layout.css has the same numbers. */
const END_ROW = 56;
const SIDE_ROW = 42;
const GAP = 4;
const WATCH = 260;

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
 * How big a panel is in one spot, for the one that follows the pointer.
 *
 * @param grid The face's ring.
 * @param row The row it starts on.
 * @param w How many columns it covers.
 * @param h How many rows.
 * @return Its size in pixels.
 */
export function roundSize(grid: RoundGrid, row: number, w: number, h: number): { width: number; height: number } {
  return { width: w === GRID_COLS ? WATCH : grid.left, height: panelHeight(grid, row, h) };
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

/**
 * Hands the page the packed image once, as a rule every picture shares. Naming it on each panel would write
 * its whole text into the page again for every one. The face's own numbers go on the element, where layout.css
 * reads them.
 *
 * @param root The component's element.
 * @param grid The face's ring.
 * @param panels The packed pictures.
 */
export function addRoundPictures(root: HTMLElement, grid: RoundGrid, panels: RoundPanels): void {
  const style = document.createElement('style');

  style.textContent = '.lb-round-pic,.lb-round.lb-face .lb-grid,.lb-round.lb-face .lb-pic{background:#000 url(' + panels.image + ') no-repeat;background-size:' + panels.width + 'px ' + panels.height + 'px}';

  // the bare face goes under the panels, so what the face draws itself looks as it does on the watch
  if (panels.face) {
    const corner = panels.face.split(',').map(Number);

    style.textContent += '.lb-round.lb-face .lb-grid,.lb-round.lb-face .lb-pic{background-position:' + -corner[0] + 'px ' + -corner[1] + 'px}';
    root.classList.add('lb-face');
  }

  root.appendChild(style);
  root.classList.add('lb-round');

  // each half of a column is two cells with a gap between them
  root.style.setProperty('--lb-top', grid.top + 'px');
  root.style.setProperty('--lb-middle', grid.middle + 'px');
  root.style.setProperty('--lb-left', (grid.left - GAP) / 2 + 'px');
  root.style.setProperty('--lb-right', (WATCH - grid.left - GAP * 2) / 2 + 'px');
}

/**
 * Draws a panel as it looks in one spot.
 *
 * @param el The block to draw on.
 * @param grid The face's ring.
 * @param strip Where the panel's strip starts, as "x,y".
 * @param spot The row, the column, and how many of each it covers.
 */
export function fillRoundVisual(el: HTMLElement, grid: RoundGrid, strip: string, spot: { row: number; col: number; w: number; h: number }): void {
  const corner = pictureAt(grid, strip, spot.row, spot.col, spot.w, spot.h);

  el.classList.add('lb-round-pic');
  el.style.backgroundPosition = -corner.x + 'px ' + -corner.y + 'px';
}
