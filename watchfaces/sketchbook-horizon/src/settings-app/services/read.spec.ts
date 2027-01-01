/**
 * Specs for reading Sketchbook Horizon's part, the carry-over from the Clay page and the repair of the app's own
 * library.
 *
 * A wearer coming from the Clay page has one look, and maybe a Night or Quiet Time Palette. The look has to be the
 * one the watch draws, whatever form Clay kept it in, or the first save changes the wearer's face without them
 * touching it. The Tracks Readout is the case worth pinning hardest: a wearer who had the tracks on miles has no
 * third spot saved, and has to find the third spot on miles. Once the app has saved a library, it wins over the
 * Clay keys, and the ordinary keys still decide the Day look, since they are what the watch wears.
 */

import { describe, expect, test } from 'vitest';
import config from '../../pkjs/config';
import { ROLE_NONE } from '../../../paf/plugins/settings/app/library/role-library';
import { readPage } from '../../../paf/plugins/settings/app/rows/page';
import type { Page } from '../../../paf/plugins/settings/app/rows/page';
import { KEPT_TYPES } from '../app.sections';
import { SpotPick } from '../models/spots';
import { readDayLook, readFace, readSpots } from './read';

/** The page as the phone folds it for the Pebble Time 2. */
const EMERY = readPage(config, 'emery', KEPT_TYPES);

/** The page with the third spot's default moved, as the phone's page hook moves it for a Tracks Readout on a distance. */
function pageOpeningOn(pick: number): Page {
  return { ...EMERY, defaults: { ...EMERY.defaults, STATS_SPOT_3: pick } };
}

/** A library the settings app saved, as text. */
function library(codes: (string | null)[], day: number, night: number, quiet: number): string {
  return JSON.stringify({ v: 2, setups: codes.map((code) => (code ? { name: '', code } : null)), day, night, quiet });
}

describe('readSpots', () => {
  /** A fresh watch shows temperature, heart rate, and steps, so the page has to open on the same three. */
  test('opens a fresh watch on temperature, heart rate, and steps', () => {
    const result = readSpots({}, EMERY);

    expect(result).toEqual([SpotPick.Temperature, SpotPick.HeartRate, SpotPick.Steps]);
  });

  /** Clay kept a select as its text, sometimes wrapped, and the watch reads both as the same pick. */
  test('reads picks kept as text and wrapped as Clay keeps them', () => {
    const result = readSpots({ STATS_SPOT_1: '7', STATS_SPOT_2: { value: '0' }, STATS_SPOT_3: 10 }, EMERY);

    expect(result).toEqual([SpotPick.Complication2, SpotPick.Nothing, SpotPick.Complication5]);
  });

  /** A pick past the list, such as one a newer release added, reads as the spot's default, as the watch stores it. */
  test('reads a pick past the list as the default', () => {
    const result = readSpots({ STATS_SPOT_1: '99', STATS_SPOT_2: 'steps' }, EMERY);

    expect(result).toEqual([SpotPick.Temperature, SpotPick.HeartRate, SpotPick.Steps]);
  });

  /** A wearer on 1.2.1 with the tracks on miles has no third spot saved, and their row showed miles. */
  test.each([
    ['1', SpotPick.DistanceMiles],
    ['2', SpotPick.DistanceKilometres],
    ['0', SpotPick.Steps],
  ])('opens an unsaved third spot on the Tracks Readout %s', (mode, pick) => {
    const result = readSpots({ HEALTH_STEPS_MODE: mode }, EMERY)[2];

    expect(result).toBe(pick);
  });

  /** Once the wearer saved a third spot, their pick rules, so Steps stays Steps whatever the old Tracks Readout said. */
  test('keeps a saved third spot over the Tracks Readout', () => {
    const result = readSpots({ HEALTH_STEPS_MODE: '1', STATS_SPOT_3: '3' }, EMERY)[2];

    expect(result).toBe(SpotPick.Steps);
  });

  /** The phone's page hook moves the third spot's default for a distance, and the page has to open on that default. */
  test('takes an unsaved spot from the folded page', () => {
    const result = readSpots({}, pageOpeningOn(SpotPick.DistanceKilometres))[2];

    expect(result).toBe(SpotPick.DistanceKilometres);
  });
});

describe('readDayLook', () => {
  /** Palette Mode on Shuffle is the one form the Clay page kept Shuffle in, and the Day setup has to shuffle too. */
  test('reads Palette Mode on Shuffle as a look on Shuffle that keeps its palette', () => {
    const result = readDayLook({ APPEARANCE_THEME: '6', APPEARANCE_PALETTE_MODE: '1' }, EMERY);

    expect([result.palette, result.shuffle]).toEqual([6, true]);
  });

  /** The watch stored its default for each choice it did not offer, so showing the raw value would show a look it never drew. */
  test('reads choices past their lists as the watch’s defaults', () => {
    const result = readDayLook({ APPEARANCE_SCENE: '11', APPEARANCE_THEME: '8', APPEARANCE_LAYOUT: '3', APPEARANCE_QUICK_VIEW: '2' }, EMERY);

    expect([result.scene, result.palette, result.layout, result.quickView]).toEqual([0, 0, 0, 0]);
  });
});

describe('readFace', () => {
  /** A Clay wearer on Fixed has one look and no other job, or the watch would start swapping looks by itself. */
  test('opens a Clay save as Setup 1 with the Day job and four empty setups', () => {
    const result = readFace({ APPEARANCE_SCENE: '5', APPEARANCE_THEME: '6' }, EMERY).face;

    expect(result).toEqual({
      setups: [{ name: '', look: { scene: 5, palette: 6, shuffle: false, layout: 0, spots: [1, 2, 3], quickView: 0 } }, null, null, null, null],
      day: 0,
      night: ROLE_NONE,
      quiet: ROLE_NONE,
    });
  });

  /** The library the app saved is the wearer's, so old Clay palettes still on the phone must not rebuild it. */
  test('takes a saved library over the Clay palettes', () => {
    const values = { APPEARANCE_PALETTE_MODE: '2', APPEARANCE_NIGHT_PALETTE_ON: true, APPEARANCE_NIGHT_PALETTE: '3', APPEARANCE_SETUPS: library(['0,0,0,0,1,2,3,0', null, null, null, null], 0, ROLE_NONE, ROLE_NONE) };

    const result = readFace(values, EMERY).face;

    expect([result.setups[1], result.night]).toEqual([null, ROLE_NONE]);
  });

  /** A phone that lost the library still holds the Night code the watch wears, so the setup comes back rather than being cleared by the next save. */
  test('brings a Night setup back from its code when the library is gone', () => {
    const result = readFace({ APPEARANCE_NIGHT_SETUP: '4,3,0,2,0,0,0,0' }, EMERY).face;

    expect([result.setups[result.night]?.look.scene, result.day === result.night]).toEqual([4, false]);
  });

  /** The ordinary keys are what the watch wears by day, so a Day row that went out of step with them takes their look. */
  test('puts the look the keys hold in the Day setup', () => {
    const values = { APPEARANCE_SCENE: '9', APPEARANCE_SETUPS: library(['0,0,0,0,1,2,3,0', null, null, null, null], 0, ROLE_NONE, ROLE_NONE) };

    const result = readFace(values, EMERY).face.setups[0]?.look.scene;

    expect(result).toBe(9);
  });

  /**
   * With five full setups and the Day row doing the Night job as well, the keys' look has to go over the last spare
   * setup rather than the Night one, and the page has to say so.
   */
  test('says which setup the Day look went over when all five are full', () => {
    const full = library(['1,0,0,0,1,2,3,0', '2,0,0,0,1,2,3,0', '3,0,0,0,1,2,3,0', '4,0,0,0,1,2,3,0', '5,0,0,0,1,2,3,0'], 0, 0, 2);

    const result = readFace({ APPEARANCE_SCENE: '7', APPEARANCE_SETUPS: full }, EMERY).replaced;

    expect(result).toBe(4);
  });
});
