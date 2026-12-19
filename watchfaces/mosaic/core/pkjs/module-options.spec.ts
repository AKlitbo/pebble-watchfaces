/**
 * Specs for picking a face's panels out of the family's list.
 *
 * Both faces share one list, and a face says what it has by the names and sizes in its module-meta.ts. Taking too
 * much offers the wearer a panel or a size the watch draws nothing for.
 */

import { describe, expect, test } from 'vitest';
import { moduleOptions } from './module-options';

/** A face with three of the family's panels at the two half widths. */
const META = {
  'Battery': { icon: 'b', blockColor: '#111111', slug: 'battery' },
  'Steps': { icon: 's', blockColor: '#222222', slug: 'steps' },
  'Step Goal': { icon: 'g', blockColor: '#333333', slug: 'step-goal' },
};

describe('moduleOptions', () => {
  /** A panel the face can't draw would leave a blank tile where the wearer placed it. */
  test('leaves out the panels the face does not name', () => {
    const result = moduleOptions(META, ['1x2', '2x2'], {});

    expect(result.map((panel) => panel.label)).toEqual(['Empty', 'Steps', 'Step Goal', 'Battery']);
  });

  /** The Step Goal also comes in 1x4, which the watch drops from a layout on a face with no room for it. */
  test('leaves out the sizes the face has no room for', () => {
    const result = moduleOptions(META, ['1x2', '2x2'], {}).find((panel) => panel.label === 'Step Goal');

    expect(result?.sizes).toEqual(['1x2']);
  });

  /** A row for a missing panel or size would put header and border switches in the editor that change nothing. */
  test('leaves out the rows for both under another panel', () => {
    const result = moduleOptions(META, ['1x2', '2x2'], {}).find((panel) => panel.label === 'Steps');

    expect(result?.themeRows).toEqual([
      { size: '1x2', thumb: 'Steps' },
      { size: '2x2', thumb: 'Steps' },
      { size: '1x2', thumb: 'Step Goal' },
    ]);
  });
});
