/**
 * The colour the watch draws a header label in over an accent, which the example panel's title and the colour
 * picker's swatches both take.
 */

import { BLACK, labelColourFor } from '../../../tools/masks/roles.ts';
import { argbOfCss } from '../../theme/palette';

/**
 * The header title's colour on an accent, black on a light one and white on a dark one, by the watch's own rule.
 *
 * @param accent The accent's css hex.
 * @return The title's css colour.
 */
export function titleOn(accent: string): string {
  return labelColourFor(argbOfCss(accent) & 63) === BLACK ? '#000000' : '#FFFFFF';
}
