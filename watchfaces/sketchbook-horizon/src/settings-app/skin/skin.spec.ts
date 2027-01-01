/**
 * Specs for Sketchbook Horizon's sketchbook skin.
 *
 * The skin sets the shell's colours twice, warm paper and ink by day and night blue after dark, following the
 * phone's own setting. A colour moved too close to its ground leaves a help line, a row's name, or a field's
 * edge hard to read on a phone in the sun or in bed, and nothing but the contrast check notices. The colours
 * are read out of the stylesheet itself, one block for each mode, so the check always holds the colours the
 * page wears. No other face's skin has two modes, so a token set in one block and missed in the other is the
 * mistake most worth catching.
 *
 * The font is checked against the file on disk, since a family whose file is missing or renamed falls back to
 * the phone's plain sans with no error anywhere.
 */

import fs from 'node:fs';
import path from 'node:path';
import * as sass from 'sass';
import { describe, expect, test } from 'vitest';
import { checkSkin, defaultTokens } from '../../../paf/plugins/settings/app/testing/skin';
import type { ContrastPair } from '../../../paf/plugins/settings/app/testing/skin';
import { HAND_FAMILY, HORIZON_SKIN } from './skin';

const TEXT = fs.readFileSync(path.join(import.meta.dirname, 'skin.scss'), 'utf8');

/** The dark mode's query, which holds the night block. */
const DARK = '@media (prefers-color-scheme: dark)';

/** The day block, the first :root block before the dark mode's query, and the night block inside it. */
function blocks(): { day: string; night: string } {
  const split = TEXT.indexOf(DARK);
  const day = /:root\s*\{([\s\S]*?)\n\}/.exec(TEXT.slice(0, split));
  const night = /:root\s*\{([\s\S]*?)\n {2}\}/.exec(TEXT.slice(split));

  return { day: day ? day[1] : '', night: night ? night[1] : '' };
}

/** Each custom property a block sets whose name starts with the prefix, by the rest of its name. */
function propertiesOf(block: string, prefix: string): Record<string, string> {
  const found: Record<string, string> = {};

  for (const match of block.matchAll(new RegExp(`--${prefix}([a-z0-9-]+):\\s*([^;]+);`, 'g'))) {
    found[match[1]] = match[2].trim();
  }

  return found;
}

const { day, night } = blocks();

/** Each mode's shell tokens and the skin's own, named for the test titles. */
const MODES = [
  { mode: 'day', tokens: propertiesOf(day, 'sa-'), own: propertiesOf(day, 'hz-') },
  { mode: 'night', tokens: { ...propertiesOf(day, 'sa-'), ...propertiesOf(night, 'sa-') }, own: { ...propertiesOf(day, 'hz-'), ...propertiesOf(night, 'hz-') } },
];

/** The skin as the page loads it, compiled with the shell's styles it uses. */
const COMPILED = sass.compile(path.join(import.meta.dirname, 'skin.scss'), {
  loadPaths: [path.join(import.meta.dirname, '../../../paf/plugins/settings/app/styles')],
}).css;

/** The colour tokens the shell has, which are the ones a mode has to set. */
const COLOUR_TOKENS = Object.entries(defaultTokens())
  .filter(([, value]) => /^(#|rgba?\()/.test(value))
  .map(([name]) => name);

describe.each(MODES)('the sketchbook skin by $mode', ({ tokens, own }) => {
  /** Words the skin sets on its own grounds: a picked tab on the band, and the ink on a switch turned on in the sun. */
  const OWN_PAIRS: ContrastPair[] = [
    { ink: 'ink', ground: own.band },
    { ink: own['on-sun'], ground: own.sun },
    { ink: 'ink-off', ground: 'card' },
    { ink: 'ink-off', ground: 'inset' },
    { ink: 'picked', ground: 'inset' },
    { ink: 'ink', ground: 'inset' },
    { ink: 'warn', ground: 'card' },
  ];

  /** Help, row text, and the picked fill all read at 4.5 to 1, and every field's edge stands out at 3 to 1. */
  test('passes every pair the shell draws', () => {
    const result = checkSkin(tokens);

    expect(result).toEqual([]);
  });

  /** A pair of the skin's own, such as the tab showing on the band, reads at 4.5 to 1. */
  test('passes every pair of its own', () => {
    const result = checkSkin(tokens, OWN_PAIRS);

    expect(result).toEqual([]);
  });
});

describe('the sketchbook skin', () => {
  /**
   * A token the day leaves out falls back on the shell's dark blue look, which would show as a stray patch on the
   * paper. One the night leaves out keeps the day's paper colour after dark.
   */
  test.each([
    ['day', day],
    ['night', night],
  ])('sets every colour token the shell has by %s', (_mode, block) => {
    const set = propertiesOf(block, 'sa-');

    const result = COLOUR_TOKENS.filter((name) => !(name in set));

    expect(result).toEqual([]);
  });

  /** A colour of the skin's own set by day but not by night would keep its daytime ink on the night blue. */
  test('sets every colour of its own in both modes', () => {
    const result = Object.keys(propertiesOf(day, 'hz-')).filter((name) => !(name in propertiesOf(night, 'hz-')));

    expect(result).toEqual([]);
  });

  /** A font whose file is not in resources/settings never loads, and the page quietly draws in the phone's own sans. */
  test.each(HORIZON_SKIN.fonts || [])('finds the file for $family', ({ asset }) => {
    const result = fs.existsSync(path.join(import.meta.dirname, '../../../resources/settings', asset));

    expect(result).toBe(true);
  });

  /** A family the stylesheet asks for first that the skin never loads draws every word in the next one down. */
  test('loads the family the stylesheet asks for first', () => {
    const asked = [...COMPILED.matchAll(/--sa-font:\s*['"]([^'"]+)['"]/g)].map((match) => match[1]);

    const result = asked.filter((family) => family !== HAND_FAMILY);

    expect(asked.length).toBeGreaterThan(0);
    expect(result).toEqual([]);
  });
});
