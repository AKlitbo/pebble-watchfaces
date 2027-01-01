/**
 * Specs for the readout sheet's chips and tiles.
 *
 * The sheet opens on Complications while a picked complication waits for a slot, and on Runtime's first own group
 * otherwise. What is worth pinning is that choice, that a chip name the sheet does not offer still lands on tiles,
 * that All offers every reading but leaves Default and Nothing to Put Back, and that Show All counts them.
 */

import { describe, expect, test } from 'vitest';
import { ALL, COMPLICATIONS, chipFor, countText, showAllText, tilesFor } from './palette';

describe('chipFor', () => {
  /** A sheet opening on Complications with none waiting would greet the wearer with tiles they never asked for. */
  test('opens on Weather when nothing was picked and no complication waits', () => {
    const result = chipFor(null);

    expect(result).toBe('Weather');
  });

  /** A complication picked in the Pebble app and shown nowhere is what the wearer came to place, as on Gridlock. */
  test('opens on Complications while one waits for a slot', () => {
    const result = chipFor(null, true);

    expect(result).toBe('Complications');
  });

  /** A chip the wearer picked stays picked, so a waiting complication never pulls them off it. */
  test('keeps a chip the wearer picked while a complication waits', () => {
    const result = chipFor('Health', true);

    expect(result).toBe('Health');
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

describe('countText', () => {
  /** The Complications chip counts its tiles as readouts like every other chip, so an unassigned one still counts. */
  test('counts the five complications as readouts in Complications', () => {
    const result = countText(COMPLICATIONS, 5);

    expect(result).toBe('5 readouts in Complications');
  });
});
