/**
 * Specs for Sketchbook Horizon's model, what a save sends the watch.
 *
 * The first save has to stop the watch folding the Clay page's palettes into its looks, or a Night Palette would go
 * on swapping after the wearer took the Night job off. So the save turns both Use rows off and sends Palette Mode as
 * Fixed or Shuffle, and the codes decide from then on. It also sends the Tracks Readout as steps, so the third spot's
 * pick alone decides what it shows.
 */

import { describe, expect, test } from 'vitest';
import config from '../../pkjs/config';
import { ROLE_NONE } from '../../../paf/plugins/settings/app/library/role-library';
import { readPage } from '../../../paf/plugins/settings/app/rows/page';
import { KEPT_TYPES } from '../app.sections';
import type { HorizonFace } from '../models/doc.models';
import { DEFAULT_LOOK } from '../models/horizon-look';
import { SpotPick } from '../models/spots';
import { horizonModel } from './model';

const EMERY = readPage(config, 'emery', KEPT_TYPES);

/** A part with Giza on Shuffle by day and Niagara Falls in Mono at night. */
const FACE: HorizonFace = {
  setups: [
    { name: '', look: { scene: 5, palette: 6, shuffle: true, layout: 1, spots: [SpotPick.Nothing, SpotPick.Complication1, SpotPick.DistanceMiles], quickView: 1 } },
    { name: 'Calm', look: { ...DEFAULT_LOOK, scene: 8, palette: 5 } },
    null,
    null,
    null,
  ],
  day: 0,
  night: 1,
  quiet: ROLE_NONE,
};

describe('the model', () => {
  /** Every choice goes out as text, as Clay saved a select, with the Clay palettes off and the Night setup as its code. */
  test('writes the Day setup to the ordinary keys and the Night setup as its code', () => {
    const result = { ...horizonModel().write(FACE, {}, null).values };

    delete result.APPEARANCE_SETUPS;

    expect(result).toEqual({
      APPEARANCE_SCENE: '5',
      APPEARANCE_THEME: '6',
      APPEARANCE_PALETTE_MODE: '1',
      APPEARANCE_LAYOUT: '1',
      APPEARANCE_QUICK_VIEW: '1',
      APPEARANCE_NIGHT_PALETTE_ON: false,
      APPEARANCE_QUIET_PALETTE_ON: false,
      HEALTH_STEPS_MODE: '0',
      STATS_SPOT_1: '0',
      STATS_SPOT_2: '6',
      STATS_SPOT_3: '4',
      APPEARANCE_NIGHT_SETUP: '8,5,0,0,1,2,3,0',
      APPEARANCE_QUIET_SETUP: '-',
    });
  });

  /** A save that reads back as anything else would open the next visit on another look. */
  test('reads its own save back as the part it wrote', () => {
    const model = horizonModel();
    const values = model.write(FACE, {}, null).values;

    const result = model.read(values, EMERY, 'emery', null).face;

    expect(result).toEqual(FACE);
  });

  /** A Day setup emptied out from under the save has no look for the ordinary keys, so the save is refused rather than sent half. */
  test('refuses a save with no Day setup', () => {
    const result = horizonModel().write({ ...FACE, day: 2 }, {}, null).refused;

    expect(result).toBe('There is no Day setup to save.');
  });
});
