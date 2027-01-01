/**
 * The characters a stats spot's complication text can hold on this face.
 *
 * The watch draws a spot's text in Hand 18 and Hand 16, which are cut to capitals, digits, and a few marks. The
 * phone uppercases a reading before it fits it, so nothing is lost but the characters the fonts would draw as
 * boxes.
 */

/** Hand 18 and Hand 16's `characterRegex` in the appinfo. */
export const SPOT_CHARS = "[A-Z0-9 .:/%°'+,-]";

/** The fonts a stats spot draws text in, which both have to hold SPOT_CHARS. */
export const SPOT_FONTS = ['FONT_HAND_18', 'FONT_HAND_16'];
