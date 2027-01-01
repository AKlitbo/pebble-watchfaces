/**
 * Specs for Sketchbook Horizon's setup code.
 *
 * The code is the one format the phone and the watch share for the Night and Quiet Time setups. The phone writes it
 * and the watch's `look_code_parse` reads it, and nothing but a spec notices one side drifting. What is worth
 * pinning is the order of the eight numbers, each limit against the watch's own, and that every way a code goes
 * wrong is refused whole, exactly as the watch refuses it.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { CODE_LIMITS, decodeLook, encodeLook } from './codec';
import { SpotPick } from '../models/spots';

/** The watch's setup code header, where its limits are. */
const HEADER = fs.readFileSync(path.resolve(import.meta.dirname, '../../c/look/look_code.h'), 'utf8');

/** A limit the watch's header sets, by its name. */
function watchLimit(name: string): number {
  const match = new RegExp('#define ' + name + '\\s+(\\d+)').exec(HEADER);

  return match ? Number(match[1]) : NaN;
}

describe('encodeLook', () => {
  /** A number in the wrong place would put the Night setup on the wrong scene or a spot on the wrong reading. */
  test('writes the scene, the palette, Shuffle, the layout, the three spots, and Quick View in order', () => {
    const look = { scene: 10, palette: 7, shuffle: true, layout: 2, spots: [SpotPick.DayOfYear, SpotPick.Nothing, SpotPick.Complication2], quickView: 1 };

    const result = encodeLook(look);

    expect(result).toBe('10,7,1,2,27,0,7,1');
  });
});

describe('decodeLook', () => {
  /** The watch reads the same eight numbers back, so the phone has to read them the same way. */
  test('reads a code into its look', () => {
    const result = decodeLook('4,3,0,1,5,13,6,0');

    expect(result).toEqual({ scene: 4, palette: 3, shuffle: false, layout: 1, spots: [SpotPick.DistanceKilometres, SpotPick.FeelsLike, SpotPick.Complication1], quickView: 0 });
  });

  /** The last of each kind has to read, or Monument Valley, Neo Tokyo, or Day of Year could never be a Night look. */
  test('reads the last value of every number', () => {
    const result = decodeLook('10,7,1,2,27,27,27,1');

    expect(result).not.toBeNull();
  });

  /**
   * The watch refuses each of these whole and keeps the day look, so the page has to refuse them too, or it would
   * show a Night setup the watch never wears.
   */
  test.each([
    ['the marker for no setup', '-'],
    ['the watch own marker', '0'],
    ['a number missing', '0,0,0,0,1,2,3'],
    ['a number extra', '0,0,0,0,1,2,3,0,0'],
    ['a scene past the list', '11,0,0,0,1,2,3,0'],
    ['a palette past the list', '0,8,0,0,1,2,3,0'],
    ['a Shuffle past on', '0,0,2,0,1,2,3,0'],
    ['a layout past the list', '0,0,0,3,1,2,3,0'],
    ['a pick past the list', '0,0,0,0,1,28,3,0'],
    ['a Quick View past the list', '0,0,0,0,1,2,3,2'],
    ['a sign', '0,0,0,0,+1,2,3,0'],
    ['a space', '0,0,0,0, 1,2,3,0'],
    ['an empty number', '0,0,0,0,,2,3,0'],
  ])('refuses %s', (_case, code) => {
    const result = decodeLook(code);

    expect(result).toBeNull();
  });
});

describe('the limits', () => {
  /** The phone and the watch compile apart, so a pick added on one side alone would have one refuse what the other writes. */
  test('match the watch’s own, number for number', () => {
    const names = ['LOOK_CODE_SCENES', 'LOOK_CODE_PALETTES', 'LOOK_CODE_SHUFFLE', 'LOOK_CODE_LAYOUTS', 'LOOK_CODE_PICKS', 'LOOK_CODE_PICKS', 'LOOK_CODE_PICKS', 'LOOK_CODE_QUICK_VIEWS'];

    const result = names.map(watchLimit);

    expect(result).toEqual(CODE_LIMITS);
  });

  /** The watch keeps each code in 24 bytes, so the longest code the page can write has to fit with its end. */
  test('leave the longest code inside the watch’s field', () => {
    const longest = encodeLook({ scene: 10, palette: 7, shuffle: true, layout: 2, spots: [SpotPick.DayOfYear, SpotPick.DayOfYear, SpotPick.DayOfYear], quickView: 1 });

    const result = longest.length + 1 <= watchLimit('SKETCHBOOK_SETUP_LEN');

    expect(result).toBe(true);
  });
});
