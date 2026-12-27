/**
 * What the placed complications and plugin panels take from the watch: the complications each layout
 * already follows, the picked ones it lacks, and the readings budget a tile checks against.
 */

import type { Budget } from '../plugin/model';
import type { Doc, LayoutDoc } from '../store/doc';
import type { Store } from '../store/context';
import { standInPick } from '../browser-host';
import { roomFor } from './grid';

/**
 * The complications the panels on some layouts follow.
 *
 * @param doc The Doc, for its library.
 * @param layouts The layouts to look at.
 * @return The complication numbers.
 */
export function followedOn(doc: Doc, layouts: LayoutDoc[]): Set<number> {
  const followed = new Set<number>();

  layouts.forEach((layout) =>
    layout.blocks.forEach((block) => {
      const panel = block.plugin ? doc.library.find((each) => each.id === block.plugin) : undefined;

      if (panel && panel.complication !== undefined) {
        followed.add(panel.complication);
      }
    })
  );

  return followed;
}

/**
 * The complications picked in the Pebble app that no panel on a layout follows yet, at any size. A
 * complication left unassigned is left out, since nothing places it. So is a browser's numbered stand in,
 * which the wearer never picked, so the settings site asks for none.
 *
 * @param store The face, the Doc, and the catalogue naming what each complication is.
 * @param layout The layout.
 * @return The complication numbers, the first first.
 */
export function unplacedPicks(store: Pick<Store, 'face' | 'doc' | 'catalogue'>, layout: number): number[] {
  if (store.face.data.pluginFirstId === null) {
    return [];
  }

  const followed = followedOn(store.doc, [store.doc.layouts[layout]]);
  const picked = (entry: { number: number; value?: string }) => Boolean(entry.value) && entry.value !== standInPick(entry.number);

  return store.catalogue.complications.filter((entry) => picked(entry) && !followed.has(entry.number)).map((entry) => entry.number);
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
  const sizes = store.face.sizes.map((size) => size.key);

  return roomFor(store.face, store.doc.layouts[layout].blocks, sizes) ? unplacedPicks(store, layout) : [];
}

/**
 * The Plugin panels the saved layouts place. Each holds a watch number of its own.
 *
 * @param doc The Doc.
 * @return The panel ids.
 */
export function placedPanels(doc: Doc): Set<string> {
  const placed = new Set<string>();

  doc.layouts.forEach((layout) =>
    layout.blocks.forEach((block) => {
      if (block.plugin) {
        placed.add(block.plugin);
      }
    })
  );

  return placed;
}

/**
 * The readings budget a tile checks against: how many are used, the placed panels, and the complications
 * already placed, which another panel shares for free.
 *
 * @param store The Doc and what it writes.
 * @return The budget for tileReason.
 */
export function budgetOf(store: Pick<Store, 'doc' | 'written'>): Budget {
  return { used: store.written.readings, placed: placedPanels(store.doc), placedComplications: followedOn(store.doc, store.doc.layouts) };
}
