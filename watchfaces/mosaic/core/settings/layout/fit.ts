/**
 * What a layout brought in from elsewhere keeps on this face and this watch. A shared layout or a backup can
 * come from another face or the other watch, so its blocks can overlap once snapped to this grid, name a
 * panel this face does not have, or name one this watch leaves out. The editor never makes any of those, and
 * the watch would draw the overlap as it comes.
 */

import type { FaceSetup } from '../face';
import { moduleOf } from '../model/catalogue';
import type { Block } from '../types';
import { HEART_PANELS, ROUND_PANELS } from './watch';

/** The blocks a layout keeps, and what it left out. */
export interface Fitted<T extends Block> {
  blocks: T[];
  /** The panels this watch leaves out, by name, each once. */
  notOnWatch: string[];
  /** How many blocks overlapped one kept before them. */
  overlapped: number;
  /** How many blocks named a panel the face does not have. */
  unknown: number;
}

/**
 * Keeps the blocks that fit, in their order: each one names a panel the face has and this watch shows, and
 * sits where the face's own rule lets it, as a drop in the editor would. A plugin panel block is kept for
 * the caller to tie to its panel.
 *
 * @param face The face, for its panels and its placing rule.
 * @param blocks The blocks as read, already snapped to the face's grid.
 * @param platform The watch, such as emery or gabbro, or empty for no watch.
 * @return The blocks kept, the names this watch leaves out, and how many overlapped or were unknown.
 */
export function fitBlocks<T extends Block>(face: FaceSetup, blocks: readonly T[], platform: string): Fitted<T> {
  const missing = platform === 'gabbro' ? HEART_PANELS : platform ? ROUND_PANELS : [];
  const firstId = face.data.pluginFirstId;
  const kept: T[] = [];
  const notOnWatch: string[] = [];
  let overlapped = 0;
  let unknown = 0;

  blocks.forEach((block) => {
    const plugin = firstId !== null && block.module >= firstId && block.module < firstId + 16;
    const panel = plugin ? undefined : moduleOf(face.data, block.module);

    if (!plugin && !panel) {
      unknown++;
      return;
    }

    if (panel && missing.includes(panel.label)) {
      if (!notOnWatch.includes(panel.label)) {
        notOnWatch.push(panel.label);
      }

      return;
    }

    if (!face.canPlace(kept, block.row, block.col, block.w, block.h)) {
      overlapped++;
      return;
    }

    kept.push(block);
  });

  return { blocks: kept, notOnWatch, overlapped, unknown };
}

/** Names in a sentence, as "Heart Rate, HRV, and Night HRV". */
function listed(names: string[]): string {
  return names.length <= 2 ? names.join(' and ') : names.slice(0, -1).join(', ') + ', and ' + names[names.length - 1];
}

/**
 * The line saying what a layout left out, or empty when it kept everything.
 *
 * @param fitted What fitBlocks kept and left out.
 * @param platform The watch, for what to call it.
 * @return The line.
 */
export function fitNote(fitted: Omit<Fitted<Block>, 'blocks'>, platform: string): string {
  const lines: string[] = [];
  const names = fitted.notOnWatch;

  if (names.length > 0) {
    const watch = platform === 'gabbro' ? 'the round watch' : 'the square watch';

    lines.push(listed(names) + (names.length === 1 ? " isn't" : " aren't") + ' on ' + watch + ', so ' + (names.length === 1 ? 'it was' : 'they were') + ' left out.');
  }

  if (fitted.overlapped > 0) {
    lines.push('Left out ' + (fitted.overlapped === 1 ? '1 overlapping panel.' : fitted.overlapped + ' overlapping panels.'));
  }

  if (fitted.unknown > 0) {
    lines.push('Left out ' + (fitted.unknown === 1 ? '1 panel' : fitted.unknown + ' panels') + ' this face does not have.');
  }

  return lines.join(' ');
}

/**
 * Whether the face has a size, such as 1x2, among the ones its palette offers.
 *
 * @param face The face.
 * @param size The size as a panel saves it.
 * @return Whether the face takes it.
 */
export function takesSize(face: Pick<FaceSetup, 'sizes'>, size: unknown): boolean {
  return face.sizes.some((each) => each.key === size);
}

/**
 * The line for a panel at a size the face does not take, naming the ones it does, such as "Sidereel takes
 * Small and Big only."
 *
 * @param face The face.
 * @return The line.
 */
export function sizesLine(face: Pick<FaceSetup, 'name' | 'sizes'>): string {
  return face.name + ' takes ' + listed(face.sizes.map((size) => size.label)) + ' only.';
}
