/**
 * Specs for the probe palettes and the header the dev build shoots masks with.
 *
 * Every committed mask was shot under the committed palettes, so the check that matters is that they still tell
 * every formula apart. A formula added to the list later that reads the same as another under the probes fails
 * here, before a mask names its pixels wrong. The alias drop is pinned too, since dropping too much loses a
 * colour the watch paints and dropping too little asks the probes to split one colour in two. The header is
 * checked against its sources like every generated file.
 */
import fs from 'node:fs';
import { describe, expect, test } from 'vitest';
import modulePanels from '../../pkjs/panels/module-panels.ts';
import { OUT_H, renderHeader } from './generate-probes.ts';
import { collisions, searchPalettes } from '../../../paf/plugins/thumbnails/masks/probes.ts';
import { probeFileText } from '../../../paf/plugins/thumbnails/masks/probe-file.ts';
import { PANEL_KIT_PROBES, PROBE_FILE, dropPanelKitAliases, readPalettes } from './probes.ts';
import { formatFormula, parseFormula } from './roles.ts';

describe('the committed palettes', () => {
  /** A pair that reads the same under every probe decodes as whichever comes first, painting the other's pixels in its colour. */
  test('tell every guaranteed formula apart', () => {
    const result = collisions(PANEL_KIT_PROBES, readPalettes());

    expect(result).toEqual([]);
  });
});

describe('searchPalettes', () => {
  /** A change to the search that finds other palettes would make the next --search shoot every mask wrong without a word. */
  test('finds the committed palettes from the committed seed', () => {
    const result = probeFileText(PROBE_FILE, searchPalettes(PANEL_KIT_PROBES, 1).palettes);

    expect(result).toBe(fs.readFileSync(PROBE_FILE.file, 'utf8'));
  });
});

describe('dropPanelKitAliases', () => {
  /**
   * The background over itself is the background, and lit then a third over the background is the same as
   * bright a third over it. A band can take its dimmed branch, so it stays apart from the step 1 blend it
   * matches on its halfway branch.
   */
  test('drops only the formulas that paint the same as an earlier one everywhere', () => {
    const formulas = ['bg', 'a0/bg@1', 'n:a0', 'bg/bg@1', 'B/bg@1', 'l:a0/bg@1'].map(parseFormula);

    const result = dropPanelKitAliases(formulas).map(formatFormula);

    expect(result).toEqual(['bg', 'a0/bg@1', 'n:a0', 'B/bg@1']);
  });
});

describe('mask_probes.g.h', () => {
  /** A stale header shoots masks under palettes the decoder no longer reads them with. */
  test('matches the generator output', () => {
    const result = renderHeader(readPalettes(), modulePanels);

    expect(result).toBe(fs.readFileSync(OUT_H, 'utf8'));
  });
});
