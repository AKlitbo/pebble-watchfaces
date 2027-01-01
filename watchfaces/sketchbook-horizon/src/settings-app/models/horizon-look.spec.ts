/**
 * Specs for a Sketchbook Horizon look's names and starters.
 *
 * A setup with no name goes by its scene, and the Copy button by its scene and palette, so a name list out of step
 * with the Scene row would call a setup by a scene it does not show. A starter that handed out its own look, rather
 * than a copy, would let an edit to one setup reach every setup started from it.
 */

import { describe, expect, test } from 'vitest';
import { allItems } from '../../../paf/ts/clay/rows';
import config from '../../pkjs/config';
import { PALETTE_NAMES, SCENE_NAMES, lookName, starterLook } from './horizon-look';

/** A row's choices by value, from the Clay page's list of settings. */
function namesOf(key: string): string[] {
  const options = (allItems(config).find((item) => item.messageKey === key)?.options || []) as { label: string; value: number }[];

  return options
    .slice()
    .sort((one, other) => one.value - other.value)
    .map((option) => option.label);
}

describe('the names', () => {
  /** The pill names a setup by its scene, so each number has to name the scene the watch draws for it. */
  test('name every scene as the Scene row does', () => {
    const result = SCENE_NAMES;

    expect(result).toEqual(namesOf('APPEARANCE_SCENE'));
  });

  /** The Copy button names the palette, so each number has to name the palette the row offers, Mono without its note. */
  test('name every palette as the palette row does', () => {
    const result = namesOf('APPEARANCE_NIGHT_PALETTE').map((name) => name.replace(' (Black & White)', ''));

    expect(result).toEqual(PALETTE_NAMES);
  });

  /** A setup on Shuffle wears no one palette, so its name says Shuffle. */
  test('call a look on Shuffle by its scene and Shuffle', () => {
    const result = lookName({ scene: 5, palette: 3, shuffle: true, layout: 0, spots: [1, 2, 3], quickView: 0 });

    expect(result).toBe('Giza Shuffle');
  });
});

describe('starterLook', () => {
  /** Each setup started from a starter has to hold its own look, or an edit to one would change the others. */
  test('hands out a fresh copy each time', () => {
    const one = starterLook('big-clock');
    const other = starterLook('big-clock');

    one?.spots.splice(0, 1, 0);
    const result = other?.spots[0];

    expect(result).toBe(3);
  });

  /** An id that names no starter has to give nothing, or Replace With would fill a setup with a look nobody picked. */
  test('gives nothing for an id that is not a starter', () => {
    const result = starterLook('toString');

    expect(result).toBeNull();
  });
});
