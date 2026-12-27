/**
 * The readings handout each save starts from, kept right across a backup import and an undo or redo past one.
 *
 * Each save hands the readings out from where the last save the phone took put them, so a reading keeps its
 * slots. A backup's library can use the same panel ids for other panels, so an import that changes the Doc
 * hands them out afresh from the backup's own watch numbers. An undo back past it puts back the handout from
 * before, and a redo puts back the import's. Each swap moves the generation on, and an answer to a save sent
 * under an older generation is ignored, so a save still out at the import cannot carry the old handout back.
 *
 * Turning the pin on or off copies every Doc in the history, so each copy goes by the Doc it was copied from.
 */

import type { SlotAssignment } from '../../../paf/ts/readings/plugin-panels';
import { carryAssignment } from './codec';
import type { Doc } from './doc';

// the Doc each pin copy was made from, so a handout kept for that Doc still turns up on an undo after a pin
const copiedFrom = new WeakMap<Doc, Doc>();

/**
 * Records that a pin made one Doc from another. The pin only changes how the page looks, so the copy takes the
 * handout kept for the Doc it came from.
 *
 * @param from The Doc in the history before the pin.
 * @param copy The copy the pin put in its place.
 */
export function pinCopy(from: Doc, copy: Doc): void {
  copiedFrom.set(copy, keyOf(from));
}

/** The Doc a handout is kept under: the one a pin copy came from, or the Doc itself. */
function keyOf(doc: Doc): Doc {
  return copiedFrom.get(doc) || doc;
}

/** A handout with nothing in it, so the next save takes each panel's number from the library. */
export const FRESH_HANDOUT: SlotAssignment = { numbers: {}, slots: {}, sizes: {}, used: 0, over: false, repacked: false };

/** The handout the next save starts from, and what is kept to swap it. */
export interface Handouts {
  now: SlotAssignment;
  /** Moves on at each swap, so an answer to a save sent before it is ignored. */
  generation: number;
  /** The handout to put back when the page steps onto a Doc on the far side of an import, by that Doc. */
  kept: WeakMap<Doc, SlotAssignment>;
}

/** A save's handout, and the generation it was sent under. */
export interface SentHandout {
  handout: SlotAssignment;
  generation: number;
}

/**
 * The handouts a page opens with.
 *
 * @param now The handout the phone keeps.
 * @return The handouts.
 */
export function startHandouts(now: SlotAssignment): Handouts {
  return { now, generation: 0, kept: new WeakMap() };
}

/**
 * Starts a fresh handout for an import that brought layouts, keeping the old one for an undo. An import that
 * hands back the same Doc changed nothing, so it leaves the handout alone.
 *
 * @param handouts The handouts, changed in place.
 * @param from The Doc before the import.
 * @param to The Doc the import made.
 */
export function importHandout(handouts: Handouts, from: Doc, to: Doc): void {
  if (from === to) {
    return;
  }

  handouts.kept.set(keyOf(from), handouts.now);
  handouts.now = FRESH_HANDOUT;
  handouts.generation += 1;
}

/**
 * Swaps the handout for an undo or redo that steps across an import, keeping the one it leaves for the step
 * back. A step that stays on one side of every import leaves it alone, since those Docs share their panels.
 *
 * @param handouts The handouts, changed in place.
 * @param from The Doc the page leaves.
 * @param to The Doc it steps onto, or undefined with nothing to step to.
 */
export function stepHandout(handouts: Handouts, from: Doc, to: Doc | undefined): void {
  const kept = to ? handouts.kept.get(keyOf(to)) : undefined;

  if (!to || !kept || from === to) {
    return;
  }

  handouts.kept.set(keyOf(from), handouts.now);
  handouts.kept.delete(keyOf(to));
  handouts.now = kept;
  handouts.generation += 1;
}

/**
 * Carries a save the phone took forward into the next handout, unless it was sent before the last swap.
 *
 * @param handouts The handouts, changed in place.
 * @param sent The save's handout and its generation.
 */
export function carryHandout(handouts: Handouts, sent: SentHandout): void {
  if (sent.generation === handouts.generation) {
    handouts.now = carryAssignment(handouts.now, sent.handout);
  }
}
