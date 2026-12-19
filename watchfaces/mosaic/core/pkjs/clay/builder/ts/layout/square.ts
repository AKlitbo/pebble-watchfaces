/**
 * The square watch's grid drawn over a picture of the bare face, for a face that draws more than its panels.
 *
 * The cells sit where the watch has them, so what the face draws itself looks as it does on the watch. A face with no
 * such picture keeps the plain grid.
 *
 * This is a Clay builder piece. esbuild bundles it into the component's initialize, which runs in the config
 * webview, so it sticks to browser APIs.
 */

import { GRID_COLS, GRID_ROWS } from './grid';

/** Where a face has its panels on the square watch, in the watch's own pixels. Its layout.h has the same numbers. */
export interface SquareField {
  /** From the edge of the watch to the panels, left and top. */
  edge: number;
  /** How wide a panel two cells across is. */
  panel: number;
  /** How tall a small panel is. */
  row: number;
  /** How tall the middle row is. */
  middle: number;
}

const WATCH_W = 200;
const WATCH_H = 228;
const GAP = 3;

/** How much bigger than the watch the grid is drawn, which is a whole number of pixels on most phones. */
const SCALE = 4 / 3;

/** The row in the middle of the watch, which is the one a face can size. */
const MIDDLE_ROW = 2;

/** A length on the watch, as the page draws it. */
function px(length: number): string {
  return length * SCALE + 'px';
}

/**
 * The cell a point in the grid is in. A point in a gap belongs to the cell before it, and one past an edge to the
 * cell along it.
 *
 * @param field Where the face has its panels.
 * @param x Page pixels from the grid's left.
 * @param y Page pixels from its top.
 * @return The cell's row and column.
 */
export function squareCellAt(field: SquareField, x: number, y: number): { r: number; c: number } {
  let r = 0;
  let next = field.edge + field.row + GAP;

  while (r < GRID_ROWS - 1 && y / SCALE >= next) {
    r++;
    next += (r === MIDDLE_ROW ? field.middle : field.row) + GAP;
  }

  // the left half is the panels' and the right half is whatever is left over
  const half = field.edge + field.panel + GAP;
  const across = x / SCALE;
  const c = across < half ? (across - field.edge) / (field.panel / 2) : GRID_COLS / 2 + (across - half) / ((WATCH_W - half) / 2);

  return { r: r, c: Math.max(0, Math.min(GRID_COLS - 1, Math.floor(c))) };
}

/**
 * How big a panel is, for the one that follows the pointer.
 *
 * @param field Where the face has its panels.
 * @param h How many rows it covers.
 * @return Its size, as the page writes it.
 */
export function squareSize(field: SquareField, h: number): { width: string; height: string } {
  return { width: px(field.panel), height: px(field.row * h + GAP * (h - 1)) };
}

/**
 * Puts the picture under the grid and every layout's own picture, and gives them the watch's shape.
 *
 * @param root The component's element.
 * @param field Where the face has its panels.
 * @param picture The bare face, as a data URL.
 */
export function addSquareFace(root: HTMLElement, field: SquareField, picture: string): void {
  const style = document.createElement('style');
  const left = px((field.panel - GAP) / 2);
  const right = px((WATCH_W - field.edge - field.panel - GAP * 2) / 2);
  const row = px(field.row);

  style.textContent = '.lb-square .lb-grid,.lb-square .lb-pic{' + [
    'width:' + px(WATCH_W),
    'height:' + px(WATCH_H),
    'padding:' + px(field.edge) + ' 0 0 ' + px(field.edge),
    'gap:' + px(GAP),
    'grid-template-columns:' + [left, left, right, right].join(' '),
    'grid-template-rows:' + [row, row, px(field.middle), row, row].join(' '),
    'background:#000 url(' + picture + ') 0 0/100% 100% no-repeat',
  ].join(';') + '}';
  root.appendChild(style);
  root.classList.add('lb-square', 'lb-face');
}
