/**
 * Specs for what the placed complications take.
 *
 * The picked complications a layout lacks drive the count on the Plugins tab and the Complications chip,
 * and which chip the palette opens on. A count that goes wrong either nags about panels already placed or
 * stays quiet about ones that are not. The Plugins tab only counts while the layout has room for one, so
 * a full watch never asks for what the page would refuse.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../gridlock/src/settings-app/main';
import type { PanelCatalogue } from '../../../paf/ts/readings/plugin-panels';
import { applyChange } from '../store/doc';
import type { MosaicFace } from '../store/doc';
import { standInCatalogue } from '../../../paf/plugins/settings/app/host/browser-host';
import { unplacedPicks, waitingPicks } from './plugin-budget';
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

/** A Doc with complication 1 placed on one layout. */
function placedOn(layout: number): MosaicFace {
  return applyChange(face, emptyDoc(), { type: 'place', layout, tile: { kind: 'complication', complication: 1, size: '1x2' }, row: 0, col: 0 }).doc;
}

describe('unplacedPicks', () => {
  /** An unassigned complication would count, though placing it shows only a blank panel. */
  test('counts only the picked complications', () => {
    const result = unplacedPicks({ face, doc: emptyDoc(), catalogue }, 0);

    expect(result).toEqual([1, 2]);
  });

  /** A placed complication still counted would keep the badge on after the wearer placed it. */
  test('leaves out a complication placed on the layout', () => {
    const result = unplacedPicks({ face, doc: placedOn(0), catalogue }, 0);

    expect(result).toEqual([2]);
  });

  /** The settings site showed "5 complications to place" for stand ins the wearer never picked. */
  test('leaves out the stand ins a browser has', () => {
    const site = { face, doc: emptyDoc(), catalogue: standInCatalogue() };

    const result = unplacedPicks(site, 0);

    expect(result).toEqual([]);
  });

  /** A complication on another layout is not on the watch the wearer is building, so it still counts. */
  test('still counts a complication placed only on another layout', () => {
    const result = unplacedPicks({ face, doc: placedOn(1), catalogue }, 0);

    expect(result).toEqual([1, 2]);
  });
});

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
