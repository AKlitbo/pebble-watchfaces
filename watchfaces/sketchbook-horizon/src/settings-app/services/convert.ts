/**
 * Turns a Clay page's palette settings into saved setups, for a phone that holds no library yet.
 *
 * On the Clay page, Day / Night / Quiet kept one look and swapped only its palette after dark or in Quiet Time. In
 * the settings app each of those is a setup with a job. So the first open makes the Clay look Setup 1 with the Day
 * job, a Night Palette the look with that palette as the Night setup, and a Quiet Time Palette the same for Quiet
 * Time. The watch folds the same palettes into its looks until the first save, and the setups made here wear
 * exactly what it wears at every hour.
 */

import { ROLE_NONE } from '../../../paf/plugins/settings/app/library/role-library';
import { emptyLibrary, writeLibraryWithDay } from '../../../paf/plugins/settings/app/library/setup-library';
import { readChoice, unwrap } from '../../../paf/plugins/settings/app/store/values';
import { PALETTE_COUNT, SETUP_COUNT, encodeLook } from './codec';
import type { HorizonLook } from '../models/horizon-look';

/** The Clay page's Palette Mode, and its Day / Night / Quiet choice. */
export const PALETTE_MODE_KEY = 'APPEARANCE_PALETTE_MODE';
export const PALETTE_MODE_DAY_NIGHT = 2;

/** How many choices Palette Mode has: Fixed, Shuffle, and Day / Night / Quiet. */
export const PALETTE_MODE_COUNT = 3;

/** The Clay page's night and Quiet Time palette rows. */
export const CLAY_PALETTE_KEYS = {
  nightOn: 'APPEARANCE_NIGHT_PALETTE_ON',
  night: 'APPEARANCE_NIGHT_PALETTE',
  quietOn: 'APPEARANCE_QUIET_PALETTE_ON',
  quiet: 'APPEARANCE_QUIET_PALETTE',
} as const;

/**
 * A switch as the watch stores it: on for true or 1, off for false or any other whole number, and the default for
 * anything else. The Clay page kept a switch as a boolean, some saves wrap it as `{ value }`, and a value the phone
 * sent on can come back as a number.
 *
 * @param values The settings the phone keeps.
 * @param key The key.
 * @param fallback The watch's default.
 * @return Whether it is on.
 */
export function readSwitch(values: Record<string, unknown>, key: string, fallback: boolean): boolean {
  const value = unwrap(values[key]);
  const text = value === undefined ? '' : String(value).trim();

  if (text === 'true' || text === 'false') {
    return text === 'true';
  }

  return /^[0-9]+$/.test(text) ? parseInt(text, 10) === 1 : fallback;
}

/** A palette override the Clay page saved: whether it is on, and the palette it swaps to. */
function override(values: Record<string, unknown>, on: string, key: string): number | null {
  return readSwitch(values, on, false) ? readChoice(values, key, PALETTE_COUNT, 0) : null;
}

/**
 * The library a Clay page's palettes make, as the text the phone would have saved, or null for a save with
 * nothing to turn into setups.
 *
 * The Day look is Setup 1. A Night Palette on a different palette from the day's is Setup 2, with the Night job. A
 * Quiet Time Palette takes the next empty setup, or shares the Night setup when the two palettes match. A Quiet
 * Time Palette on the day's own palette needs no setup of its own, but with a Night setup it still wins at night,
 * so it takes the Day setup's job. Each setup is left unnamed, so it goes by its scene.
 *
 * @param values The settings the phone keeps.
 * @param day The look the watch wears by day.
 * @return The library's text, or null when Palette Mode is not Day / Night / Quiet or neither palette swaps.
 */
export function clayLibrary(values: Record<string, unknown>, day: HorizonLook): string | null {
  if (readChoice(values, PALETTE_MODE_KEY, PALETTE_MODE_COUNT, 0) !== PALETTE_MODE_DAY_NIGHT) {
    return null;
  }

  const night = override(values, CLAY_PALETTE_KEYS.nightOn, CLAY_PALETTE_KEYS.night);
  const quiet = override(values, CLAY_PALETTE_KEYS.quietOn, CLAY_PALETTE_KEYS.quiet);
  const library = emptyLibrary(SETUP_COUNT);
  const add = (palette: number): number => {
    const index = library.setups.indexOf(null);

    library.setups[index] = { name: '', code: encodeLook({ ...day, palette }) };
    return index;
  };

  library.setups[0] = { name: '', code: encodeLook(day) };

  if (night !== null && night !== day.palette) {
    library.night = add(night);
  }

  if (quiet !== null && quiet === day.palette) {
    library.quiet = library.night === ROLE_NONE ? ROLE_NONE : 0;
  } else if (quiet !== null) {
    library.quiet = library.night !== ROLE_NONE && quiet === night ? library.night : add(quiet);
  }

  return library.night === ROLE_NONE && library.quiet === ROLE_NONE ? null : writeLibraryWithDay(library, 0);
}
