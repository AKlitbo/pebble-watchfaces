/**
 * Specs for the grid every panel-kit face shares. Each face's own geometry.spec.ts covers where its panels may sit.
 */

import { describe, expect, test } from 'vitest';
import { occupancyGrid, sizeKey } from './grid';

describe('occupancyGrid', () => {
  /** A block marked on the wrong cells would let overlapping drops through. */
  test('marks every cell a block spans with its index', () => {
    const blocks = [
      { module: 2, row: 0, col: 2, w: 2, h: 2 },
      { module: 1, row: 4, col: 0, w: 4, h: 1 },
    ];

    const result = occupancyGrid(blocks);

    expect(result).toEqual([
      [null, null, 0, 0],
      [null, null, 0, 0],
      [null, null, null, null],
      [null, null, null, null],
      [1, 1, 1, 1],
    ]);
  });
});

describe('sizeKey', () => {
  /** The key names the rows first, so one the other way round would find no screenshot for the block. */
  test.each([[2, 1, '1x2'], [2, 2, '2x2'], [4, 1, '1x4'], [4, 2, '2x4']])('keys a block %d wide and %d tall', (w, h, expected) => {
    const result = sizeKey(w, h);

    expect(result).toBe(expected);
  });
});
