/**
 * Sidereel's layout builder: the shared one from the mosaic core, with this face's grid rules, starters, and
 * help text.
 *
 * This is a Clay builder piece. esbuild bundles it into the component's initialize and calls init there
 * with the component as this, so it sticks to browser APIs.
 */

import { BLOCK_SIZES, REEL_COL, isBlocked, canPlace, snapDrop } from './geometry';
import { parseLayoutString } from './codec';
import { LAYOUT_PRESETS, ROUND_PRESETS, STARTERS } from './presets';
import { buildLayoutEditor } from '../../../../../../../core/pkjs/clay/builder/ts/layout/builder';
import type { ClayComponentInstance } from '../../../../../../../core/pkjs/clay/builder/ts/types';

/** The reel and the hour pointer are the face's own, so each shows on the grid in its own look. */
function ownCell(row: number, col: number): string {
  if (!isBlocked(row, col)) {
    return '';
  }

  return col >= REEL_COL ? 'reel' : 'pointer';
}

/** Builds the layout editor into the component's element. */
export function init(this: ClayComponentInstance): void {
  buildLayoutEditor(this, {
    help: 'Vibrant colours each panel by what it shows and makes the pointer red. Custom uses your own colours from Appearance. Drag panels above or below the pointer. Drag a placed one to move it, or off the watch to remove it.',
    sizes: BLOCK_SIZES,
    starters: STARTERS,
    layouts: LAYOUT_PRESETS,
    round: { layouts: ROUND_PRESETS, ring: { ring: 123, inner: -2 } },
    square: { edge: 7, panel: 94, row: 40, middle: 42 },
    parse: parseLayoutString,
    canPlace: canPlace,
    snapDrop: snapDrop,
    ownCell: ownCell,
  });
}
