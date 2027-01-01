/**
 * Specs for the stats spot picks.
 *
 * The phone and the page save a spot's pick as a number, and the watch reads it through its own copy of the list
 * in src/c/stats/spots.h. Both sides build on their own, so nothing but this compares the two. A number that
 * drifts on one side has a spot show the wrong reading, or nothing, once the wearer saves.
 */
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';

import { SPOT_COUNT, SPOT_DEFAULTS, SPOT_OPTIONS, SpotPick } from './spots';

const header = fs.readFileSync(path.resolve(import.meta.dirname, '../../c/stats/spots.h'), 'utf8');

/** The header's `SpotPick` entries that carry a number, by name. */
function headerPicks(): Record<string, number> {
  const body = /typedef enum\s*\{([\s\S]*?)\}\s*SpotPick;/.exec(header)?.[1] ?? '';

  return Object.fromEntries([...body.matchAll(/(SPOT_\w+)\s*=\s*(\d+)/g)].map((match) => [match[1], Number(match[2])]));
}

/** What a header `#define` is set to, a number or a pick's name. */
function headerDefine(name: string): string | undefined {
  return new RegExp('#define ' + name + '\\s+(\\w+)').exec(header)?.[1];
}

/** The watch's name for a pick, as SPOT_ and the name in capitals split at each word. */
function cName(name: string): string {
  return 'SPOT_' + name.replace(/([a-z])([A-Z0-9])/g, '$1_$2').toUpperCase();
}

/** A pick numbered differently on the watch reads as another pick, so a saved spot shows the wrong thing. */
test('numbers every pick as the watch does, and no more', () => {
  const expected = Object.fromEntries(Object.entries(SpotPick).map(([name, value]) => [cName(name), value]));

  const result = headerPicks();

  expect(result).toEqual(expected);
});

/** A pick left off the row is one the wearer cannot choose, and one listed twice saves the same number from two choices. */
test('offers every pick on the row once', () => {
  const result = SPOT_OPTIONS.map((option) => option.value);

  expect(result).toEqual(Object.values(SpotPick));
});

/** A default that differs from the watch's opens the page on one row while a fresh watch draws another. */
test('opens each spot on the pick the watch starts it on', () => {
  const picks = headerPicks();

  const result = [1, 2, 3].map((spot) => picks[headerDefine('SPOT_' + spot + '_DEFAULT') ?? '']);

  expect(result).toEqual([...SPOT_DEFAULTS]);
});

/** The watch and the page have to agree on how many spots there are, or a pick goes unsaved or unread. */
test('counts the spots as the watch does', () => {
  const result = Number(headerDefine('SPOT_COUNT'));

  expect(result).toBe(SPOT_COUNT);
});
