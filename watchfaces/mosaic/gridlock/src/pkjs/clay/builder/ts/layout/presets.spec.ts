/**
 * Specs for the preset layouts.
 *
 * The presets are hand written wire strings, so nothing else guarantees they
 * are actually placeable. These specs prove each one survives the parser
 * untouched, lays out without overlaps, and only names panels its watch can show.
 */

import { describe, test, expect } from 'vitest';
import { LAYOUT_PRESETS, ROUND_PRESETS, STARTERS } from './presets';
import { serializeLayout, parseLayoutString } from './codec';
import { canPlace, sizeKey } from './geometry';
import clayConfig from '../../../../config';
import { panelsFor } from '../../../../../../../core/pkjs/clay/builder/ts/layout/watch';

/** One of the page's panels, as far as these specs read it. */
interface Panel {
  label: string;
  value: number;
  sizes: string[];
}

/** Every panel on the settings page, out of the layout builder's row. */
function pagePanels(): Panel[] {
  const rows = clayConfig.flatMap((section) => (section.items as Array<{ type: string; moduleOptions?: Panel[] }>) || []);

  return rows.find((row) => row.type === 'layoutBuilder').moduleOptions;
}

const SETS: Array<[string, Record<string, string>, string]> = [['square', LAYOUT_PRESETS, 'emery'], ['round', ROUND_PRESETS, 'gabbro']];

describe.each(SETS)('the %s presets', (_, presets, platform) => {
  /** The buttons are the same on both watches, so a set short of one would break the builder on a tap. */
  test('cover every button', () => {
    const result = Object.keys(presets).sort();

    expect(result).toEqual(STARTERS.map((starter) => starter.id).sort());
  });

  /** A preset the parser has to fix up would load differently than its author intended. */
  test.each(Object.keys(presets))('"%s" parses back without corrections', (presetId) => {
    const blocks = parseLayoutString(presets[presetId]);

    const result = serializeLayout(blocks);

    expect(result.split(';').sort()).toEqual(presets[presetId].split(';').sort());
  });

  /** An overlapping preset would stack two panels on the same cells with one tap. */
  test.each(Object.keys(presets))('"%s" places every block without overlap', (presetId) => {
    const blocks = parseLayoutString(presets[presetId]);

    const result = blocks.filter((block, index) => {
      const others = blocks.filter((candidate, otherIndex) => otherIndex !== index);

      return !canPlace(others, block.row, block.col, block.w, block.h);
    });

    expect(result).toEqual([]);
  });

  /** The watch drops a panel it can't show or can't draw at that size, which leaves a hole in a starter layout. */
  test.each(Object.keys(presets))('"%s" only has panels its watch can show', (presetId) => {
    const panels = panelsFor(pagePanels(), platform);

    const result = parseLayoutString(presets[presetId]).filter((block) => {
      const panel = panels.find((candidate) => candidate.value === block.module);

      return !panel || !panel.sizes.includes(sizeKey(block.w, block.h));
    });

    expect(result).toEqual([]);
  });
});
