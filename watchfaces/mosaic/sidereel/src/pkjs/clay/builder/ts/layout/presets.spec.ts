/**
 * Specs for Sidereel's starter layouts. A starter the parser has to fix up, or one naming a panel its watch can't
 * show, loads with a hole in it. preset-checks.ts in the mosaic core holds the checks.
 */

import { LAYOUT_PRESETS, ROUND_PRESETS, STARTERS } from './presets';
import { parseLayoutString } from './codec';
import { canPlace } from './geometry';
import clayConfig from '../../../../config';
import { checkPresets } from '../../../../../../../core/pkjs/testing/preset-checks';

checkPresets({
  config: clayConfig,
  square: LAYOUT_PRESETS,
  round: ROUND_PRESETS,
  starters: STARTERS,
  parse: parseLayoutString,
  canPlace: canPlace,
});
