/**
 * A Sketchbook Horizon look as a setup code, the text the watch reads for its Night and Quiet Time setups and the
 * phone keeps in the library.
 *
 * A code is the scene, the palette, Shuffle, the layout, the three stats spot picks, and the Quick View choice,
 * eight whole numbers split by commas, such as `0,0,0,0,1,2,3,0`. The watch's `look_code_parse` refuses the whole
 * code when any number is missing, extra, past its limit, or not plain digits, and the reader here refuses exactly
 * the same codes, so a setup the page shows is one the watch can wear.
 */

import type { SetupCodes } from '../../../paf/plugins/settings/app/library/setup-library';
import type { HorizonLook } from '../models/horizon-look';
import { SPOT_OPTIONS } from '../models/spots';
import type { SpotPickValue } from '../models/spots';

/** How many scenes the watch draws, so the highest is 10. */
export const SCENE_COUNT = 11;

/** How many palettes the watch has, so the highest is 7. */
export const PALETTE_COUNT = 8;

/** Shuffle is off or on. */
export const SHUFFLE_COUNT = 2;

/** How many layouts the Pebble Time 2 has: Balanced, Time Focused, and Clock Only. */
export const LAYOUT_COUNT = 3;

/** How many picks a stats spot takes, so the highest is one less. */
export const PICK_COUNT = SPOT_OPTIONS.length;

/** Keep Readouts or Hide Readouts. */
export const QUICK_VIEW_COUNT = 2;

/** The first value too big for each number in a code, in the order the code holds them, as look_code.h has them. */
export const CODE_LIMITS: readonly number[] = [SCENE_COUNT, PALETTE_COUNT, SHUFFLE_COUNT, LAYOUT_COUNT, PICK_COUNT, PICK_COUNT, PICK_COUNT, QUICK_VIEW_COUNT];

/** How many setups the library keeps. */
export const SETUP_COUNT = 5;

/** The longest name a wearer can give a setup. */
export const NAME_MAX = 24;

/**
 * A look as its setup code.
 *
 * @param look The look.
 * @return The code, such as "0,0,0,0,1,2,3,0".
 */
export function encodeLook(look: HorizonLook): string {
  return [look.scene, look.palette, look.shuffle ? 1 : 0, look.layout, ...look.spots, look.quickView].join(',');
}

/**
 * Reads a setup code into its look.
 *
 * Each number has to be plain digits, so a sign, a space, or an empty field refuses the code as the watch's reader
 * does. Leading zeros read as the watch reads them. Nothing writes them, since a look is always written back
 * through `encodeLook`, so the text that reaches the watch is never longer than its 24 byte field.
 *
 * @param code The code, or "-" for no setup.
 * @return The look, or null for "-" and for a code that does not read.
 */
export function decodeLook(code: string): HorizonLook | null {
  const parts = typeof code === 'string' ? code.split(',') : [];

  if (parts.length !== CODE_LIMITS.length || !parts.every((part) => /^[0-9]+$/.test(part))) {
    return null;
  }

  const numbers = parts.map((part) => parseInt(part, 10));

  if (!numbers.every((number, index) => number < CODE_LIMITS[index])) {
    return null;
  }

  return { scene: numbers[0], palette: numbers[1], shuffle: numbers[2] === 1, layout: numbers[3], spots: numbers.slice(4, 7) as SpotPickValue[], quickView: numbers[7] };
}

/** Sketchbook Horizon's setups as the framework's library reads and writes them. */
export const SETUP_CODES: SetupCodes<HorizonLook> = {
  count: SETUP_COUNT,
  nameMax: NAME_MAX,
  decode: decodeLook,
  encode: encodeLook,
};
