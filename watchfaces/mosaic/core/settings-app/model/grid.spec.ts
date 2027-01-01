/**
 * Specs for the grid geometry.
 *
 * Sidereel's middle row is taller than the rest, so a panel under the pointer sits lower than a plain
 * row count says. A drop has to find the cell under the pointer by the same numbers. Every page writes a
 * size the one way, `1×2`, so the pages never disagree on what one size is called.
 */

import { describe, expect, test } from 'vitest';
import { face as sidereel } from '../../../sidereel/src/settings-app/main';
import { face as gridlock } from '../../../gridlock/src/settings-app/main';
import { cellAt, cellRect, firstSpot, roomFor } from './grid';
import { sizeText } from '../../../paf/plugins/settings/app/plugins/model';

describe('cellRect and cellAt', () => {
  /** A panel under Sidereel's taller middle row would be drawn over the pointer if the row were taken as 40. */
  test('puts a row past the middle below its taller row', () => {
    const field = sidereel.field as NonNullable<typeof sidereel.field>;

    const result = cellRect(field, 3, 0, 2, 1).top;

    expect(result).toBe(7 + 40 + 3 + 40 + 3 + 42 + 3);
  });

  /** The cell under the pointer has to be the one the panel lands in. */
  test('finds the cell back from a point inside it', () => {
    const field = sidereel.field as NonNullable<typeof sidereel.field>;
    const box = cellRect(field, 3, 0, 2, 1);

    const result = cellAt(field, box.left + 10, box.top + 10);

    expect(result).toEqual({ r: 3, c: 0 });
  });
});

describe('firstSpot', () => {
  /** Sidereel keeps the right half and the pointer row for itself, so a tap must never place a panel there. */
  test('skips the cells Sidereel draws itself', () => {
    const blocks = [{ module: 2, row: 0, col: 0, w: 2, h: 1 }, { module: 3, row: 1, col: 0, w: 2, h: 1 }];

    const result = firstSpot(sidereel, blocks, '1x2');

    expect(result).toEqual({ row: 3, col: 0 });
  });

  /** A full width panel only starts at the left edge on Gridlock. */
  test('starts a full width panel at the left', () => {
    const result = firstSpot(gridlock, [{ module: 2, row: 0, col: 0, w: 2, h: 1 }], '1x4');

    expect(result).toEqual({ row: 1, col: 0 });
  });
});

describe('roomFor', () => {
  /** A tap has to go in at the first size with room, or a layout with only a small spot left takes nothing. */
  test('falls back to a smaller size when the bigger one has no room', () => {
    const blocks = [
      { module: 2, row: 0, col: 0, w: 4, h: 2 },
      { module: 3, row: 2, col: 0, w: 4, h: 2 },
      { module: 4, row: 4, col: 0, w: 2, h: 1 },
    ];

    const result = roomFor(gridlock, blocks, ['2x2', '1x2']);

    expect(result).toBe('1x2');
  });

  /** A panel whose only size has no room must not be placed at all. */
  test('finds no room when none of the sizes fits', () => {
    const blocks = [
      { module: 2, row: 0, col: 0, w: 4, h: 2 },
      { module: 3, row: 2, col: 0, w: 4, h: 2 },
      { module: 4, row: 4, col: 0, w: 2, h: 1 },
    ];

    const result = roomFor(gridlock, blocks, ['2x2']);

    expect(result).toBeNull();
  });
});

describe('sizeText', () => {
  /** A summary in the Clay page's capitals has to read 1×2 like the size tabs, or the pages disagree on one size. */
  test('writes a capital size key with the times sign', () => {
    const result = sizeText('1X2 · 1 field · on Day');

    expect(result).toBe('1×2 · 1 field · on Day');
  });

  /** A panel's own name carries its size, so the picker has to show it the same way and leave the words alone. */
  test('changes only a size inside a name', () => {
    const result = sizeText('Time (1x2) Box');

    expect(result).toBe('Time (1×2) Box');
  });
});
