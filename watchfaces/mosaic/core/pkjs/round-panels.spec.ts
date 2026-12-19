/**
 * Specs for putting the round pictures on the settings page.
 *
 * They are about half as big again as the rest of the page, so the watch that has no use for them must never
 * get them, and a Round 2 without them falls back to a square grid that shows its layout wrong.
 */
import { describe, expect, test } from 'vitest';
import type { ClayConfigItem } from '../../paf/ts/clay/types';
import { withRoundPanels } from './round-panels';

const PICTURES = { image: 'data:image/webp;base64,AA', width: 520, height: 400, at: {} };

/** A page with the builder inside a section, as the face's own has it. */
function page(): ClayConfigItem[] {
  return [{ type: 'section', items: [{ type: 'heading' }, { type: 'layoutBuilder' }] }] as ClayConfigItem[];
}

/** The builder's row out of a page. */
function builder(config: ClayConfigItem[]): { roundPanels?: { image: string } } {
  return (config[0].items as unknown[])[1] as { roundPanels?: { image: string } };
}

describe('withRoundPanels', () => {
  /** The builder sits inside a section, so a look at the top level alone would never find it. */
  test('gives the builder its pictures on a Round 2', () => {
    const result = withRoundPanels(page(), PICTURES, 'gabbro');

    expect(builder(result).roundPanels?.image).toBe(PICTURES.image);
  });

  /** The square watch's own picture is a few KB, so it is the only part the other page takes. */
  test.each(['emery', undefined])('gives a face with one its square picture for %s', (platform) => {
    const result = withRoundPanels(page(), { ...PICTURES, square: 'data:image/png;base64,AA' }, platform);

    expect(builder(result)).toEqual({ type: 'layoutBuilder', squareFace: 'data:image/png;base64,AA' });
  });

  /** A phone that can't say which watch it has gets the smaller page, which works on both. */
  test.each(['emery', undefined])('leaves the page as it is for %s', (platform) => {
    const result = withRoundPanels(page(), PICTURES, platform);

    expect(result).toEqual(page());
  });
});
