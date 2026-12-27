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
import modulePanels from '../../pkjs/module-panels.ts';
import { OUT_H, readPalettes, renderHeader } from './generate-probes.ts';
import { collisions, dropAliases, palettesToFile, rgbFromHex, searchPalettes } from './probes.ts';
import { formatFormula, parseFormula } from './roles.ts';

describe('the committed palettes', () => {
  /** A pair that reads the same under every probe decodes as whichever comes first, painting the other's pixels in its colour. */
  test('tell every guaranteed formula apart', () => {
    const result = collisions(readPalettes());

    expect(result).toEqual([]);
  });
});

describe('searchPalettes', () => {
  /** A change to the search that finds other palettes would make the next --search shoot every mask wrong without a word. */
  test('finds the committed palettes from the committed seed', () => {
    const result = palettesToFile(searchPalettes(1).palettes);

    expect(result).toEqual(palettesToFile(readPalettes()));
  });
});

describe('rgbFromHex', () => {
  /** A hand edit to a colour the watch does not have would be shot as its nearest, and every mask would decode wrong. */
  test('refuses a colour outside the Pebble 64', () => {
    const call = () => rgbFromHex('#ff5400');

    expect(call).toThrow('"#ff5400" is not a Pebble 64 colour');
  });
});

describe('dropAliases', () => {
  /**
   * The background over itself is the background, and lit then a third over the background is the same as
   * bright a third over it. A band can take its dimmed branch, so it stays apart from the step 1 blend it
   * matches on its halfway branch.
   */
  test('drops only the formulas that paint the same as an earlier one everywhere', () => {
    const formulas = ['bg', 'a0/bg@1', 'n:a0', 'bg/bg@1', 'B/bg@1', 'l:a0/bg@1'].map(parseFormula);

    const result = dropAliases(formulas).map(formatFormula);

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
