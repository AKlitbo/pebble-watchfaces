/**
 * What mosaic's layouts take from the watch's readings, for the palette and the tab bar: the budget a tile checks
 * against and the picked complications a layout still lacks, worked out by the plugin pages' own rules over the
 * layouts' placed panels.
 */

import type { PanelSize } from '../../../paf/ts/readings/plugin-panels';
import { roomFor } from '../model/grid';
import { budgetOf, unplacedPicks as picksNotOn } from '../../../paf/plugins/settings/app/plugins/budget';
import type { Budget } from '../../../paf/plugins/settings/app/plugins/model';
import type { Store } from '../store/context';
import { layoutIds } from '../store/doc';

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
 * The complications picked in the Pebble app that no panel on a layout follows yet, at any size.
 *
 * @param store The face, the Doc, and the catalogue naming what each complication is.
 * @param layout The layout.
 * @return The complication numbers, the first first.
 */
export function unplacedPicks(store: Pick<Store, 'face' | 'doc' | 'catalogue'>, layout: number): number[] {
  return picksNotOn(store.catalogue, store.doc.library, layoutIds(store.doc)[layout], store.face.data.pluginFirstId !== null);
}

/**
 * The picked complications the Plugins tab counts: the ones a layout lacks, while it has room for one of them.
 * A complication goes on at any of the face's sizes, so a layout with no free spot at any size takes none of
 * them, and the count waits until a panel comes off rather than asking for what the page would refuse.
 *
 * @param store The face, the Doc, and the catalogue naming what each complication is.
 * @param layout The layout.
 * @return The complication numbers, the first first, or none while the layout is full.
 */
export function waitingPicks(store: Pick<Store, 'face' | 'doc' | 'catalogue'>, layout: number): number[] {
  const sizes: PanelSize[] = store.face.sizes.map((size) => size.key);

  return roomFor(store.face, store.doc.layouts[layout].blocks, sizes) ? unplacedPicks(store, layout) : [];
}
