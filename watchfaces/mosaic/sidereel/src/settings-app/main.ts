/**
 * Sidereel's settings app: the mosaic core's app with this face's panels, grid rules, starters, and layout
 * reader. Its panels keep to the left half above
 * and below the hour pointer, so the watch draws the bare face under them.
 */

import data from './settings-data.g';
import { uuid } from '../../pebble.appinfo.json';
import { BLOCK_SIZES, POINTER_ROW, ROUND_RING, SQUARE_FIELD, canPlace, ownCell, snapDrop } from './layout/geometry';
import { parseLayoutString } from '../../../core/settings-app/layout/wire';
import { LAYOUT_PRESETS, ROUND_PRESETS, STARTERS } from './layout/presets';
import type { FaceSetup } from '../../../core/settings-app/face';
import './skin.scss';

export const face: FaceSetup = {
  name: 'Sidereel',
  uuid,
  data,
  sizes: BLOCK_SIZES,
  canPlace,
  snapDrop,
  parse: (text) => parseLayoutString(text, { sizes: BLOCK_SIZES, snapDrop }),
  starters: STARTERS,
  presets: LAYOUT_PRESETS,
  // every middle row header faces the hour pointer
  round: { ring: ROUND_RING, presets: ROUND_PRESETS, bar: () => POINTER_ROW },
  hint: 'Panels go above or below the hour pointer.',
  // the reel takes the right half, so a panel only ever steps up or down
  oneColumn: true,
  ownCell,
  // the field starts as far down from the top as it sits in from the left
  field: { ...SQUARE_FIELD, top: SQUARE_FIELD.edge },
  picture: 'face-square.png',
  // the reel and pointer colours and the pointer's icons, named after Custom Face Colours
  lookCard: 'Face',
  // the Animations switch saves Reduce Motion, which a released watch reads as on for a still reel
  flippedSwitches: ['APPEARANCE_REDUCE_MOTION'],
};
