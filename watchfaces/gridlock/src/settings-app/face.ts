/**
 * Gridlock's settings app: panel-kit's app with this face's panels, grid rules, starters, and layout
 * reader.
 */

import data from './data/settings-data.g';
import { uuid } from '../../pebble.appinfo.json';
import { BLOCK_SIZES, ROUND_RING, canPlace, snapDrop } from './models/geometry';
import { parseLayoutString } from '../../../../libs/panel-kit/src/settings-app/services/codec/layout-wire';
import { LAYOUT_PRESETS, ROUND_PRESETS, STARTERS } from './models/presets';
import type { FaceSetup } from '../../../../libs/panel-kit/src/settings-app/models/face.models';
import type { Block } from '../../../../libs/panel-kit/src/pkjs/types';

// the Digital Clock's module id, whose wide row every middle row header turns to face on the round watch
const CLOCK_MODULE = 1;

/** The row of the layout's wide clock, or -1 without one, as the watch's clock_row finds it. */
function clockRow(blocks: Block[]): number {
  const clock = blocks.find((block) => block.module === CLOCK_MODULE && block.w >= 4);

  return clock ? clock.row : -1;
}

export const face: FaceSetup = {
  name: 'Gridlock',
  uuid,
  data,
  sizes: BLOCK_SIZES,
  canPlace,
  snapDrop,
  parse: (text) => parseLayoutString(text, { sizes: BLOCK_SIZES, snapDrop }),
  starters: STARTERS,
  presets: LAYOUT_PRESETS,
  round: { ring: ROUND_RING, presets: ROUND_PRESETS, bar: clockRow },
  // the Analog Clock Style is the one look row the Style card's sample does not show
  lookCard: 'Analog Clock',
};
