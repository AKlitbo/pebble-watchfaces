/**
 * Specs for the watch shape.
 *
 * One build serves both watches, so the page has to pick the round sums on the round watch. The square
 * sums there would light one cell and drop the panel in another, since the round rows are not all one
 * height.
 */

import { describe, expect, test } from 'vitest';
import { face as gridlock } from '../../../../../watchfaces/gridlock/src/settings-app/face';
import { shapeOf } from './watch-shape';

describe('shapeOf', () => {
  /** The round watch's bottom row starts at 201 of its pixels, where the square sums say row 4 is already past the end. */
  test('reads a point on the round watch by its own rows', () => {
    const shape = shapeOf(gridlock, 'gabbro');

    const result = shape.cellAt(10, 205);

    expect(result).toEqual({ r: 4, c: 0 });
  });

  /** The square watch keeps its own sums, so a drop on Pebble Time 2 lands where it did before the round watch came in. */
  test('keeps the square sums on the square watch', () => {
    const shape = shapeOf(gridlock, 'emery');

    const result = [shape.round, shape.rect(4, 2, 2, 1)];

    expect(result).toEqual([null, { left: 102, top: 180, width: 94, height: 40 }]);
  });
});

