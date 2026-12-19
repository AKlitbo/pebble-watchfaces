/**
 * Gridlock's layout builder: the shared one from the mosaic core, with this face's grid rules, starters, and
 * help text.
 *
 * This is a Clay builder piece. esbuild bundles it into the component's initialize and calls init there
 * with the component as this, so it sticks to browser APIs.
 */

import { BLOCK_SIZES, sizeKey, canPlace, snapDrop, occupancyGrid } from './geometry';
import { serializeLayout, parseLayoutString, EMPTY_LAYOUT } from './codec';
import { LAYOUT_PRESETS, ROUND_PRESETS, STARTERS } from './presets';
import { buildLayoutEditor } from '../../../../../../../core/pkjs/clay/builder/ts/layout/builder';
import type { ClayComponentInstance } from '../../../../../../../core/pkjs/clay/builder/ts/types';

/** Builds the layout editor into the component's element. */
export function init(this: ClayComponentInstance): void {
  buildLayoutEditor(this, {
    help: 'Vibrant colours each panel by what it shows, and Custom uses the colours you set under Appearance. Drag panels onto the watch. Drag a placed panel to move it, or off the watch to remove it.',
    sizes: BLOCK_SIZES,
    starters: STARTERS,
    layouts: LAYOUT_PRESETS,
    round: { layouts: ROUND_PRESETS, grid: { top: 3, middle: 42, left: 128 } },
    empty: EMPTY_LAYOUT,
    serialize: serializeLayout,
    parse: parseLayoutString,
    sizeKey: sizeKey,
    occupancyGrid: occupancyGrid,
    canPlace: canPlace,
    snapDrop: snapDrop,
  });
}
