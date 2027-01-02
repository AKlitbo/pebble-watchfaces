/**
 * Sidereel's settings app: panel-kit's app with this face's panels, grid rules, starters, and layout
 * reader. Its panels keep to the left half above
 * and below the hour pointer, so the watch draws the bare face under them.
 */

import data from './data/settings-data.g';
import { uuid } from '../../pebble.appinfo.json';
import { BLOCK_SIZES, POINTER_ROW, ROUND_RING, SQUARE_FIELD, canPlace, ownCell, snapDrop } from './models/geometry';
import { parseLayoutString } from '../../../../libs/panel-kit/src/settings-app/services/codec/layout-wire';
import { LAYOUT_PRESETS, ROUND_PRESETS, STARTERS } from './models/presets';
import { REEL_STYLES } from './models/reel-styles';
import type { FaceSetup } from '../../../../libs/panel-kit/src/settings-app/models/face.models';
import './skin/skin.scss';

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
  styles: REEL_STYLES,
  // the reel and pointer colours and the pointer's icons, named after Custom Face Colours
  lookCard: 'Face',
};
