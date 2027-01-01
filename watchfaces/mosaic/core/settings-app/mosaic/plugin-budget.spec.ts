/**
 * Specs for the Plugins tab's count on mosaic's grid.
 *
 * The framework counts the picked complications a layout lacks, and mosaic answers where its grid has room. The
 * tab only counts while the layout has room for one, so a full watch never asks for what the page would refuse,
 * and a badge that stays after a panel comes off gets ignored.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../gridlock/src/settings-app/main';
import type { PanelCatalogue } from '../../../paf/ts/readings/plugin-panels';
import { applyChange } from '../store/doc';
import { waitingPicks } from './plugin-budget';
import { emptyDoc } from '../testing/fixtures';

/** A catalogue with complications 1 and 2 picked and the rest not. */
const catalogue: PanelCatalogue = {
  plugins: [],
  copy: {},
  complications: [
    { number: 1, label: 'Complication 1', value: 'Steps' },
    { number: 2, label: 'Complication 2', value: 'Battery' },
    { number: 3, label: 'Complication 3', value: '' },
  ],
};

describe('waitingPicks', () => {
  /** A count on a full watch asks for a panel the page refuses, and a badge that never clears gets ignored. */
  test('counts nothing while the layout has no room at any size', () => {
    const full = applyChange(face, emptyDoc(), { type: 'start', layout: 0, starter: face.starters[0].id }).doc;

    const result = waitingPicks({ face, doc: full, catalogue }, 0);

    expect(result).toEqual([]);
  });

  /** One free spot is enough for a complication, so the count has to come back with it. */
  test('counts again once a panel comes off', () => {
    const full = applyChange(face, emptyDoc(), { type: 'start', layout: 0, starter: face.starters[0].id }).doc;
    const freed = applyChange(face, full, { type: 'remove', layout: 0, id: full.layouts[0].blocks[0].id }).doc;

    const result = waitingPicks({ face, doc: freed, catalogue }, 0);

    expect(result).toEqual([1, 2]);
  });
});
