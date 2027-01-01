/**
 * Specs for writing the LAYOUT wire string and reading it back.
 *
 * This string is the contract between the builder and the watch's layout parser, so these pin its exact text.
 * Reading it is also the repair step for a hand edited import. The reading here runs on Gridlock's grid, and each
 * face's geometry.spec.ts covers what its own sizes and snapDrop do to a block.
 */

import { describe, expect, test } from 'vitest';
import { EMPTY_LAYOUT, parseLayoutString, serializeLayout } from './layout-wire';
import { face as gridlock } from '../../../../../../watchfaces/gridlock/src/settings-app/face';

describe('serializeLayout', () => {
  /** An unsorted wire string would make the same layout save as different texts. */
  test('writes blocks sorted by row then column', () => {
    const blocks = [
      { module: 1, row: 2, col: 0, w: 4, h: 1 },
      { module: 3, row: 0, col: 2, w: 2, h: 1 },
      { module: 2, row: 0, col: 0, w: 2, h: 2 },
    ];

    const result = serializeLayout(blocks);

    expect(result).toBe('2,0,0,2,2;3,0,2,2,1;1,2,0,4,1');
  });

  /**
   * An empty grid has to write something, not nothing.
   *
   * settings_apply_inbox on the watch skips an empty cstring rather than storing it, so a cleared
   * grid that serialized to '' would leave the old layout in place forever. The marker is the
   * only way "I cleared this" survives the trip.
   */
  test('writes the marker for no blocks, not an empty string', () => {
    const result = serializeLayout([]);

    expect(result).toBe('0');
  });
});

describe('parseLayoutString', () => {
  /** The marker for an empty grid has to read back as nothing, or clearing would place a phantom block. */
  test('the empty marker parses back to no blocks', () => {
    const result = parseLayoutString(EMPTY_LAYOUT, gridlock);

    expect(result).toEqual([]);
  });

  /** A round trip that mutates would corrupt the saved layout on every settings open. */
  test('round trips what serializeLayout wrote', () => {
    const text = '2,0,0,2,2;3,0,2,2,1;1,2,0,4,1';

    const result = serializeLayout(parseLayoutString(text, gridlock));

    expect(result).toBe(text);
  });

  /** Junk from a hand edited import must not take the good blocks down with it. */
  test('skips empty segments, short segments and module 0', () => {
    const result = parseLayoutString('banana;;0,0,0,2,1;3,1;2,0,0,2,1', gridlock);

    expect(result).toEqual([{ module: 2, row: 0, col: 0, w: 2, h: 1 }]);
  });

  /** A block hanging off the top or bottom row would render half a panel on the watch. */
  test('clamps rows so the block stays on the grid', () => {
    const result = parseLayoutString('2,9,0,2,2;3,-1,0,2,1', gridlock);

    expect(result).toEqual([
      { module: 2, row: 3, col: 0, w: 2, h: 2 },
      { module: 3, row: 0, col: 0, w: 2, h: 1 },
    ]);
  });

  /** A column that does not read as a number would otherwise reach snapDrop as NaN and land in the right half. */
  test('reads a column that is not a number as the first column', () => {
    const result = parseLayoutString('2,0,x,2,1', gridlock);

    expect(result).toEqual([{ module: 2, row: 0, col: 0, w: 2, h: 1 }]);
  });
});
