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

import { GRID_COLS, GRID_ROWS } from './geometry';

/** The packed pictures, from round-panels.g.js. */
export interface RoundPanels {
  image: string;
  width: number;
  height: number;
  /** Where each panel's strip starts, as "x,y" by label and size. */
  at: Record<string, Record<string, string>>;
}

/** The watch's own pixels, which the grid is drawn at one for one. layout.css has the same numbers. */
const ROW_TOPS = [3, 63, 109, 155, 201];
const ROW_HEIGHTS = [56, 42, 42, 42, 56];
const GAP = 4;
const WATCH = 260;

/** Where the right column starts. */
const RIGHT = 132;

/** How tall a panel is that starts on this row. */
function panelHeight(row: number, h: number): number {
  return h === 1 ? ROW_HEIGHTS[row] : ROW_HEIGHTS[row] + GAP + ROW_HEIGHTS[row + 1];
}

/**
 * The cell a point in the grid is in. A point in a gap belongs to the cell before it, and one past an edge to
 * the cell along it.
 *
 * @param x Pixels from the grid's left.
 * @param y Pixels from its top.
 * @return The cell's row and column.
 */
export function roundCellAt(x: number, y: number): { r: number; c: number } {
  let r = 0;

  while (r < GRID_ROWS - 1 && y >= ROW_TOPS[r + 1]) {
    r++;
  }

  const c = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(x / (WATCH / GRID_COLS))));

  return { r: r, c: c };
}

/**
 * How big a panel is in the middle of the watch, for the one that follows the pointer.
 *
 * @param w How many columns it covers.
 * @param h How many rows.
 * @return Its size in pixels.
 */
export function roundSize(w: number, h: number): { width: number; height: number } {
  return { width: w === GRID_COLS ? WATCH : RIGHT - GAP, height: panelHeight(1, h) };
}

/**
 * Where a placed panel's picture starts in the packed image.
 *
 * A strip has the panel in each row it can start in from the top down, with the left and right columns side by
 * side as they are on the watch.
 *
 * @param strip Where the panel's strip starts, as "x,y".
 * @param row The row the panel starts on.
 * @param col The column it starts on.
 * @param w How many columns it covers.
 * @param h How many rows.
 * @return The picture's corner in the image.
 */
export function pictureAt(strip: string, row: number, col: number, w: number, h: number): { x: number; y: number } {
  const corner = strip.split(',').map(Number);
  let y = corner[1];

  for (let above = 0; above < row; above++) {
    y += panelHeight(above, h);
  }

  return { x: corner[0] + (w < GRID_COLS && col >= GRID_COLS / 2 ? RIGHT : 0), y: y };
}

/**
 * Hands the page the packed image once, as a rule every picture shares. Naming it on each panel would write
 * its whole text into the page again for every one.
 *
 * @param root The component's element.
 * @param panels The packed pictures.
 */
export function addRoundPictures(root: HTMLElement, panels: RoundPanels): void {
  const style = document.createElement('style');

  style.textContent = '.lb-round-pic{background:#000 url(' + panels.image + ') no-repeat;background-size:' + panels.width + 'px ' + panels.height + 'px}';
  root.appendChild(style);
  root.classList.add('lb-round');
}

/**
 * Draws a panel as it looks in one spot.
 *
 * @param el The block to draw on.
 * @param strip Where the panel's strip starts, as "x,y".
 * @param spot The row, the column, and how many of each it covers.
 */
export function fillRoundVisual(el: HTMLElement, strip: string, spot: { row: number; col: number; w: number; h: number }): void {
  const corner = pictureAt(strip, spot.row, spot.col, spot.w, spot.h);

  el.classList.add('lb-round-pic');
  el.style.backgroundPosition = -corner.x + 'px ' + -corner.y + 'px';
}
