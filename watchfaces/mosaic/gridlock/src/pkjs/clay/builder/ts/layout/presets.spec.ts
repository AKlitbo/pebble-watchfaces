/**
 * Specs for Gridlock's starter layouts. A starter the parser has to fix up, or one naming a panel its watch can't
 * show, loads with a hole in it. preset-checks.ts in the mosaic core holds the checks.
 */

import { LAYOUT_PRESETS, ROUND_PRESETS, STARTERS } from './presets';
import { serializeLayout, parseLayoutString } from './codec';
import { canPlace, sizeKey } from './geometry';
import clayConfig from '../../../../config';
import { checkPresets } from '../../../../../../../core/pkjs/testing/preset-checks';

checkPresets({
  config: clayConfig,
  square: LAYOUT_PRESETS,
  round: ROUND_PRESETS,
  starters: STARTERS,
  serialize: serializeLayout,
  parse: parseLayoutString,
  canPlace: canPlace,
  sizeKey: sizeKey,
});
