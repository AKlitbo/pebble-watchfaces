/**
 * The readings feature both faces pass, which feeds their Plugin panels.
 *
 * The panels draw the same on both faces, so the icon size, the characters, and the number grouping are
 * the family's rather than a face's.
 */

import readings from '../../../paf/ts/readings/feature';
import type { Feature } from '../../../paf/ts/pkjs/feature';
import { FAMILY_DIGIT_GROUP, FAMILY_LABEL_CHARS } from './reading-chars';

/**
 * The readings feature with Plugin panels on.
 *
 * Icons arrive at the round watch's 19px, and the watch asks for 14px on emery. The label characters
 * are what the header fonts hold, and numbers group with ' as the family's own panels write them.
 *
 * @return The feature to list in startPebbleApp.
 */
export function familyReadings(): Feature {
  return readings.with({ iconSize: { w: 19, h: 19 }, labelChars: FAMILY_LABEL_CHARS, pluginPanels: true, digitGroup: FAMILY_DIGIT_GROUP });
}
