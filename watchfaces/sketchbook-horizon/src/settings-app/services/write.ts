/**
 * Writes Sketchbook Horizon's part of the Doc back to the keys the watch reads.
 *
 * The Day setup goes out through the ordinary keys, the Night and Quiet Time setups as their codes, and the whole
 * library on the key the phone keeps for itself. Every choice goes out as text, the form the Clay page saved a
 * select in, so a save right after opening writes what the watch already holds.
 *
 * Palette Mode goes out as Fixed or Shuffle from the Day setup, and the Clay page's Night and Quiet Time Palettes as
 * off, so the watch stops making its night looks from them and the codes decide from then on. The Tracks Readout
 * goes out as steps, so the third spot's pick alone decides what it shows.
 */

import { jobCode, libraryText } from '../../../paf/plugins/settings/app/library/setup-library';
import type { Settings } from '../../../paf/plugins/settings/app/app.models';
import { SETUP_CODES } from './codec';
import { CLAY_PALETTE_KEYS, PALETTE_MODE_KEY } from './convert';
import type { HorizonFace } from '../models/doc.models';
import { LIBRARY_KEY, LOOK_KEYS, ROLE_KEYS } from './read';
import { STEPS_MODE_KEY } from '../models/spots';

/**
 * Every key Sketchbook Horizon's part writes.
 *
 * @param face The part. Its Day setup has to hold a look.
 * @return The values by key, or null when the Day setup is empty and there is no look to write.
 */
export function writeFace(face: HorizonFace): Settings | null {
  const daySetup = face.setups[face.day];

  if (!daySetup) {
    return null;
  }

  const day = daySetup.look;
  const values: Settings = {
    [LOOK_KEYS.scene]: String(day.scene),
    [LOOK_KEYS.palette]: String(day.palette),
    [PALETTE_MODE_KEY]: day.shuffle ? '1' : '0',
    [LOOK_KEYS.layout]: String(day.layout),
    [LOOK_KEYS.quickView]: String(day.quickView),
    [CLAY_PALETTE_KEYS.nightOn]: false,
    [CLAY_PALETTE_KEYS.quietOn]: false,
    [STEPS_MODE_KEY]: '0',
    [ROLE_KEYS.night]: jobCode(face, face.night, SETUP_CODES),
    [ROLE_KEYS.quiet]: jobCode(face, face.quiet, SETUP_CODES),
    [LIBRARY_KEY]: libraryText(face, SETUP_CODES),
  };

  LOOK_KEYS.spots.forEach((key, spot) => {
    values[key] = String(day.spots[spot]);
  });

  return values;
}
