/**
 * Specs for the readout sheet's chips and tiles.
 *
 * The sheet opens on Runtime's first own group, since no complication can go in a slot yet. What is worth
 * pinning is that a chip name the sheet does not offer still lands on tiles, that All offers every reading but
 * leaves Default and Nothing to Put Back, and that Show All counts them.
 */

import { describe, expect, test } from 'vitest';
import { ALL, chipFor, showAllText, tilesFor } from './palette';

describe('chipFor', () => {
  /** A sheet opening on Complications would show an empty box while no complication can go in a slot. */
  test('opens on Weather when nothing was picked', () => {
    const result = chipFor(null);

    expect(result).toBe('Weather');
  });

  /** A chip name kept from somewhere else must still land on tiles rather than an empty box. */
  test('falls back to Weather for a chip the sheet does not offer', () => {
    const result = chipFor('Status');

    expect(result).toBe('Weather');
  });
});

describe('tilesFor', () => {
  /** Default and Nothing put a slot back, so All lists only the readings, every one of them. */
  test('offers every reading under All and leaves Default and Nothing out', () => {
    const ids = tilesFor(ALL).map((readout) => readout.id);

    const result = [ids.length, ids.includes(0), ids.includes(21)];

    expect(result).toEqual([22, false, false]);
  });
});

describe('showAllText', () => {
  /** The button says how many All would show, so a count that missed a reading would promise the wrong list. */
  test('counts every reading under a group chip', () => {
    const result = showAllText('Health');

    expect(result).toBe('Show All 22 Readouts');
  });

  /** Under All every reading already shows, so a button back to All would do nothing. */
  test('offers no button under All', () => {
    const result = showAllText(ALL);

    expect(result).toBeNull();
  });
});
