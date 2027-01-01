/**
 * Specs for the round watch's grid.
 *
 * The rows are not all the same height, so the sums the square grid uses would drop a panel a row off, and the
 * pictures are cut out of one tall image, so a wrong sum shows a panel as it looks somewhere else.
 */
import { describe, expect, test } from 'vitest';
import { pictureAt, roundCellAt, roundGrid, roundRect } from './round-grid';

/** A ring with rows of one height between the ends, and one drawn in from the rim with a shorter middle row. */
const FULL = roundGrid({ ring: 127, inner: 2 });
const INSET = roundGrid({ ring: 123, inner: -2 });

describe('roundGrid', () => {
  /** The pictures are cut on these lines, so one a pixel out shows a sliver of the next panel in every spot. */
  test('works the rows and columns out from the ring', () => {
    const result = [FULL, INSET];

    expect(result).toEqual([{ top: 3, middle: 42, left: 128 }, { top: 7, middle: 34, left: 132 }]);
  });
});

describe('roundCellAt', () => {
  /** The outer rows are taller, so reading every row at one height puts a drop by the edge in the row beside it. */
  test.each([
    ['the last line of the top row', 10, 58, { r: 0, c: 0 }],
    ['the first line of the second row', 10, 63, { r: 1, c: 0 }],
    ['the middle row', 70, 130, { r: 2, c: 1 }],
    ['the gap before the bottom row', 140, 199, { r: 3, c: 2 }],
    ['the bottom row', 250, 201, { r: 4, c: 3 }],
  ])('finds %s', (_, x, y, expected) => {
    const result = roundCellAt(FULL, x, y);

    expect(result).toEqual(expected);
  });

  /** The drag engine allows 10 pixels past each edge, which must still be a real cell. */
  test.each([[-10, -10, { r: 0, c: 0 }], [270, 270, { r: 4, c: 3 }]])('keeps %d, %d on the grid', (x, y, expected) => {
    const result = roundCellAt(FULL, x, y);

    expect(result).toEqual(expected);
  });
});

describe('a ring drawn in from the rim', () => {
  /** Its middle row is shorter, so the other ring's sums would drop a panel a row off below it. */
  test.each([
    ['the last line of the middle row', 146, 2],
    ['the first line of the row under it', 151, 3],
    ['the first line of the bottom row', 197, 4],
  ])('finds %s', (_, y, row) => {
    const result = roundCellAt(INSET, 10, y);

    expect(result.r).toBe(row);
  });

  /** A strip keeps a place for the middle row, so the pictures under it start by its own height. */
  test('finds a picture under the middle row', () => {
    const result = pictureAt(INSET, '0,0', 3, 0, 2, 1);

    expect(result).toEqual({ x: 0, y: 132 });
  });
});

describe('pictureAt', () => {
  /** Every strip stacks the rows it can start in, so each row's picture starts under the heights of those above. */
  test.each([
    ['a small panel in the top left', 0, 0, 2, 1, { x: 260, y: 1000 }],
    ['a small panel in the bottom right', 4, 2, 2, 1, { x: 392, y: 1182 }],
    ['a big panel in the second row', 1, 0, 2, 2, { x: 260, y: 1102 }],
    ['a big panel at the bottom', 3, 2, 2, 2, { x: 392, y: 1278 }],
    ['a wide panel in the middle', 2, 0, 4, 1, { x: 260, y: 1098 }],
  ])('finds %s', (_, row, col, w, h, expected) => {
    const result = pictureAt(FULL, '260,1000', row, col, w, h);

    expect(result).toEqual(expected);
  });
});

describe('roundRect', () => {
  /** The settings app lays each strip picture over this box, so a box a row off shows the panel as it looks in another spot. */
  test.each([
    ['a small panel in the top left', 0, 0, 2, 1, { left: 0, top: 3, width: 128, height: 56 }],
    ['a small panel in the bottom right', 4, 2, 2, 1, { left: 132, top: 201, width: 128, height: 56 }],
    ['a big panel in the second row', 1, 0, 2, 2, { left: 0, top: 63, width: 128, height: 88 }],
    ['a wide panel in the middle', 2, 0, 4, 1, { left: 0, top: 109, width: 260, height: 42 }],
  ])('places %s', (_, row, col, w, h, expected) => {
    const result = roundRect(FULL, row, col, w, h);

    expect(result).toEqual(expected);
  });

  /** A ring drawn in from the rim has a wider left column, so its right column starts further over and is narrower. */
  test('narrows the right column on a ring with a wider left one', () => {
    const result = roundRect(INSET, 0, 2, 2, 1);

    expect(result).toEqual({ left: 136, top: 7, width: 124, height: 56 });
  });
});
