/**
 * Specs for Gridlock's starter layouts. A starter the parser has to fix up, or one naming a panel its watch can't
 * show, loads with a hole in it. preset-checks.ts in panel-kit holds the checks.
 */

import { LAYOUT_PRESETS, ROUND_PRESETS, STARTERS } from './presets';
import { face } from '../face';
import { canPlace } from './geometry';
import clayConfig from '../../pkjs/config';
import { checkPresets } from '../../../../../libs/panel-kit/src/settings-app/testing/preset-checks';

checkPresets({
  config: clayConfig,
  square: LAYOUT_PRESETS,
  round: ROUND_PRESETS,
  starters: STARTERS,
  parse: face.parse,
  canPlace: canPlace,
});
