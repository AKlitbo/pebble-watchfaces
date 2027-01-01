/**
 * Sketchbook Horizon's five setups as the settings plugin's Setups pill, sheet, and sharing take them: the setup
 * codes, the starters, and the names a setup goes by.
 *
 * A setup with no name of its own goes by its scene, such as Ridgeline, which fits the pill on a narrow phone. The
 * Copy button and its toast spell the palette out too, such as Ridgeline Blueprint, so two unnamed setups on one
 * scene read apart.
 *
 * A code that leaves the phone goes as it is. Complications 1 to 5 are slots the Pebble app fills, so on another
 * phone a spot on one shows whatever that phone put in the slot.
 */

import { displayName } from '../../../pebble.appinfo.json';
import type { SetupRules } from '../../../paf/plugins/settings/app/library/setups';
import { SETUP_CODES, decodeLook } from './codec';
import { STARTERS, copyLook, lookName, sceneName, starterLook } from '../models/horizon-look';
import type { HorizonLook } from '../models/horizon-look';

/** Sketchbook Horizon's setups. */
export const SETUP_RULES: SetupRules<HorizonLook> = {
  ...SETUP_CODES,
  faceName: displayName,
  starters: STARTERS,
  starterLook,
  copyLook,
  nameOf: sceneName,
  fullNameOf: lookName,
  readPasted: decodeLook,
};
