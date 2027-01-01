/**
 * A Runtime look as a setup code, the text the watch reads for its Night and Quiet Time setups and the phone
 * keeps in the library.
 *
 * A code is the desktop, the VS Code theme, the Desktop Theme, and the four slot picks, seven whole numbers
 * split by commas, such as `1,0,3,0,5,23,0`. A slot holding a plugin readout is its pick, 24 to 39. The
 * watch's `look_code_parse` refuses the whole code when any number is missing, extra, past its limit, or not
 * plain digits, and the reader here refuses exactly the same codes. A code that reads on one side and not the other would show a setup on the page that the watch never
 * wears.
 */

import type { SetupCodes } from '../../../paf/plugins/settings/app/library/setup-library';
import { DESKTOP_COUNT, DESKTOP_THEME_COUNT, PICK_COUNT, SLOT_COUNT, THEME_COUNT } from '../models/runtime-look';
import type { RuntimeLook } from '../models/runtime-look';

/** How many setups the library keeps. */
export const SETUP_COUNT = 5;

/** The longest name a wearer can give a setup. */
export const NAME_MAX = 24;

/** The first value too big for each number in a code, in the order the code holds them. */
export const CODE_LIMITS: readonly number[] = [
  DESKTOP_COUNT,
  THEME_COUNT,
  DESKTOP_THEME_COUNT,
  ...Array.from({ length: SLOT_COUNT }, () => PICK_COUNT),
];

/**
 * A look as its setup code.
 *
 * @param look The look.
 * @return The code, such as "1,0,3,0,5,23,0".
 */
export function encodeLook(look: RuntimeLook): string {
  return [look.desktop, look.theme, look.desktopTheme, ...look.slots].join(',');
}

/**
 * Reads a setup code into its look.
 *
 * Each number has to be plain digits, so a sign, a space, or an empty field refuses the code as the watch's
 * reader does. Leading zeros read as the watch reads them. Nothing writes them, since a look is always written
 * back through `encodeLook`, so the text that reaches the watch is never longer than its 24 byte field.
 *
 * @param code The code, or "-" for no setup.
 * @return The look, or null for "-" and for a code that does not read.
 */
export function decodeLook(code: string): RuntimeLook | null {
  const parts = typeof code === 'string' ? code.split(',') : [];

  if (parts.length !== CODE_LIMITS.length || !parts.every((part) => /^[0-9]+$/.test(part))) {
    return null;
  }

  const numbers = parts.map((part) => parseInt(part, 10));

  if (!numbers.every((number, index) => number < CODE_LIMITS[index])) {
    return null;
  }

  return { desktop: numbers[0], theme: numbers[1], desktopTheme: numbers[2], slots: numbers.slice(3) };
}

/** Runtime's setups as the framework's library reads and writes them. */
export const SETUP_CODES: SetupCodes<RuntimeLook> = {
  count: SETUP_COUNT,
  nameMax: NAME_MAX,
  decode: decodeLook,
  encode: encodeLook,
};
