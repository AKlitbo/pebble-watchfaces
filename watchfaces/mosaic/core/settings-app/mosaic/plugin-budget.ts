/**
 * What mosaic's layouts take from the watch's readings, for the palette and the tab bar: the budget a tile checks
 * against and the picked complications a layout still lacks, worked out by the plugin pages' own rules over the
 * layouts' placed panels.
 */

import { firstSpot } from '../model/grid';
import { budgetOf } from '../../../paf/plugins/settings/app/plugins/budget';
import type { Budget } from '../../../paf/plugins/settings/app/plugins/model';
import { waitingPicks as picksWaiting } from '../../../paf/plugins/settings/app/plugins/tabs';
import type { PluginPorts } from '../../../paf/plugins/settings/app/plugins/ports';
import type { FaceSetup } from '../face';
import type { Store } from '../store/context';
import { layoutIds } from '../store/doc';
import type { MosaicFace } from '../store/doc';
import type { Spot } from '../store/store';

/** The ports that say where a layout has room and what it places, which the budget and the plugin pages share. */
export type SpotPorts = Pick<PluginPorts<MosaicFace, unknown, Spot, unknown>, 'sizes' | 'firstSpot' | 'library' | 'layouts'>;

/**
 * Mosaic's answers for the face's sizes, a layout's first free spot at a size, and the panels each layout places.
 *
 * @param face The face, for its grid rule and its sizes.
 * @return The ports.
 */
export function spotPorts(face: FaceSetup): SpotPorts {
  return {
    sizes: face.sizes,
    firstSpot: (doc, layout, size) => firstSpot(face, doc.layouts[layout].blocks, size),
    library: (doc) => doc.library,
    layouts: layoutIds,
  };
}

/**
 * The readings budget a palette tile or a picker row checks against, for mosaic's part as it stands.
 *
 * @param store The Doc and what it writes.
 * @return The budget for tileReason.
 */
export function mosaicBudget(store: Pick<Store, 'doc' | 'written'>): Budget {
  return budgetOf(store.doc.library, layoutIds(store.doc), store.written.readings);
}

/**
 * The picked complications the Plugins tab counts: the ones a layout lacks, while it has room for one of them.
 *
 * @param store The face, the Doc, and the catalogue naming what each complication is.
 * @param layout The layout.
 * @return The complication numbers, the first first, or none while the layout is full.
 */
export function waitingPicks(store: Pick<Store, 'face' | 'doc' | 'catalogue'>, layout: number): number[] {
  return picksWaiting(spotPorts(store.face), store.doc, layout, store.catalogue);
}
