/**
 * Specs for the setups each recorded Clay opening opens with.
 *
 * The openings are what 1.2.1 wearers' phones hold, recorded from main. Until the first save the watch folds their
 * Night and Quiet Time Palettes into its looks, and the first save sends the setups the page opened with instead. So
 * the page has to open each opening on setups that wear the same palettes at the same hours, or a wearer who only
 * opens the page and saves sees their night change.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import config from '../../../pkjs/config';
import { ROLE_NONE } from '../../../../paf/plugins/settings/app/library/role-library';
import { readPage } from '../../../../paf/plugins/settings/app/rows/page';
import { KEPT_TYPES } from '../../app.sections';
import type { HorizonFace } from '../../models/doc.models';
import { DEFAULT_LOOK } from '../../models/horizon-look';
import { SpotPick } from '../../models/spots';
import { readFace } from '../../services/read';

const PAGE = readPage(config, 'emery', KEPT_TYPES);

/** The part the page opens an opening on, or a fresh install's for none. */
function opened(name: string | null): HorizonFace {
  const values = name ? JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'openings', name + '.json'), 'utf8')) : {};

  return readFace(values, PAGE).face;
}

/** The look 1.2.1's recorded wearer has by day: Mount Fuji in Blueprint, Time Focused, with the default row. */
const FUJI = { ...DEFAULT_LOOK, scene: 4, palette: 3, layout: 1 };

describe('the recorded openings', () => {
  /** A fresh install wears the defaults, with no other job, so nothing swaps at night. */
  test('open a fresh install as Setup 1 on the defaults', () => {
    const result = opened(null);

    expect(result).toEqual({ setups: [{ name: '', look: DEFAULT_LOOK }, null, null, null, null], day: 0, night: ROLE_NONE, quiet: ROLE_NONE });
  });

  /** The Night Palette came in at sunset, so it has to be a Night setup, the day look on Neo Tokyo. */
  test.each(['clay-1.2.1', 'clay-wrapped'])('open %s with its Night Palette as Setup 2 with the Night job', (name) => {
    const result = opened(name);

    expect(result).toEqual({ setups: [{ name: '', look: FUJI }, { name: '', look: { ...FUJI, palette: 7 } }, null, null, null], day: 0, night: 1, quiet: ROLE_NONE });
  });

  /** Palette Mode on Shuffle moved through every palette, so the Day setup has to shuffle, keeping Cyberpunk. */
  test('open clay-owm as Setup 1 on Shuffle', () => {
    const result = opened('clay-owm').setups[0]?.look;

    expect([result?.scene, result?.palette, result?.shuffle]).toEqual([1, 6, true]);
  });

  /** The watch stored its fallback for each choice past its list, so the Day setup is the look it drew. */
  test('open past-the-list as Setup 1 on the watch’s fallbacks', () => {
    const result = opened('past-the-list');

    expect([result.setups[0]?.look, result.night, result.quiet]).toEqual([{ ...DEFAULT_LOOK, spots: [SpotPick.Temperature, SpotPick.HeartRate, SpotPick.Steps] }, ROLE_NONE, ROLE_NONE]);
  });

  /** Both palettes on and apart are two setups of their own, Quiet Time in the third. */
  test('open night-and-quiet with a Night and a Quiet Time setup', () => {
    const result = opened('night-and-quiet');
    const day = result.setups[0]?.look;

    expect([result.setups.map((setup) => setup && setup.look.palette), result.night, result.quiet, day?.scene]).toEqual([[1, 3, 5, null, null], 1, 2, 2]);
  });

  /** A Night Palette left off makes no Night setup, so the Quiet Time setup takes Setup 2 with the Night job free. */
  test('open quiet-only with its Quiet Time Palette as Setup 2', () => {
    const result = opened('quiet-only');

    expect([result.setups.map((setup) => setup && setup.look.palette), result.night, result.quiet]).toEqual([[4, 6, null, null, null], ROLE_NONE, 1]);
  });

  /** The Tracks Readout chose the third spot's distance, so the Day setup has to show that distance there. */
  test('open tracks-miles with the third spot on miles', () => {
    const result = opened('tracks-miles').setups[0]?.look.spots[2];

    expect(result).toBe(SpotPick.DistanceMiles);
  });
});
