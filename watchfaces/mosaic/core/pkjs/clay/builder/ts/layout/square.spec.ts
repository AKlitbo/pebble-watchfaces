/**
 * Specs for the square watch's grid over its own picture.
 *
 * The pointer row is taller than the panels' rows and the two halves are not the same width, so a sum that takes every
 * cell as one size drops a panel a row off near the bottom.
 */
import { describe, expect, test } from 'vitest';
import { squareCellAt, squareSize } from './square';

/** Sidereel's numbers. */
const FIELD = { edge: 7, panel: 94, row: 40, middle: 42 };

describe('squareCellAt', () => {
  /** Each point is a line of the watch, drawn a third bigger on the page. */
  test.each([
    ['the last line of the top row', 10, 46, { r: 0, c: 0 }],
    ['the first line of the second row', 60, 50, { r: 1, c: 1 }],
    ['the pointer row', 10, 114, { r: 2, c: 0 }],
    ['the first line under the pointer', 10, 138, { r: 3, c: 0 }],
    ['the first line of the bottom row', 10, 181, { r: 4, c: 0 }],
    ['the near half of the reel', 110, 20, { r: 0, c: 2 }],
    ['the far edge of the reel', 199, 227, { r: 4, c: 3 }],
  ])('finds %s', (_, x, y, expected) => {
    const result = squareCellAt(FIELD, (x * 4) / 3 + 0.5, (y * 4) / 3 + 0.5);

    expect(result).toEqual(expected);
  });

  /** The drag engine allows 10 pixels past each edge, which must still be a real cell. */
  test.each([[-10, -10, { r: 0, c: 0 }], [276, 314, { r: 4, c: 3 }]])('keeps %d, %d on the grid', (x, y, expected) => {
    const result = squareCellAt(FIELD, x, y);

    expect(result).toEqual(expected);
  });
});

describe('squareSize', () => {
  /** A big panel takes the gap between its rows too, or it would not match the one it drops as. */
  test('counts the gap inside a big panel', () => {
    const result = parseFloat(squareSize(FIELD, 2).height);

    expect(result).toBeCloseTo((83 * 4) / 3);
  });
});
