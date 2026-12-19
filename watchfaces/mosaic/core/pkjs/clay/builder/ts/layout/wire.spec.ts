/**
 * Specs for writing the LAYOUT wire string.
 *
 * This string is the contract between the builder and the watch's layout parser, so these pin its exact text.
 * Each face's own codec.spec.ts covers reading it back.
 */

import { describe, expect, test } from 'vitest';
import { serializeLayout } from './wire';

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
