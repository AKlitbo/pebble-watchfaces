/**
 * Runtime's five setups as the settings plugin's Setups pill, sheet, and sharing take them: the setup codes,
 * one starter for each desktop, and the names a setup goes by.
 *
 * A setup with no name of its own goes by its desktop's short name, such as Desktop 95, which fits the pill on
 * a narrow phone. The Copy button and its toast spell the look out too, such as Desktop 2000 Dark, so two
 * unnamed setups on one desktop read apart. The pill adds the look the setup wears after its jobs.
 */

import { displayName } from '../../../pebble.appinfo.json';
import type { SetupRules } from '../../../paf/plugins/settings/app/library/setups';
import { SETUP_CODES } from './codec';
import { DESKTOP_SHORT_NAMES, STARTERS, copyLook, lookName, starterLook, themeName } from './look';
import type { RuntimeLook } from './look';

/** Runtime's setups. */
export const SETUP_RULES: SetupRules<RuntimeLook> = {
  ...SETUP_CODES,
  faceName: displayName,
  starters: STARTERS,
  starterLook,
  copyLook,
  nameOf: (look) => DESKTOP_SHORT_NAMES[look.desktop],
  fullNameOf: lookName,
  pillWords: themeName,
};
