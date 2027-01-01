/**
 * Sketchbook Horizon's model, its part of the Doc as the settings shell sees it: the setups and their jobs read out
 * of the saved settings, written back to the keys the watch reads, and each change made to them.
 */

import type { FaceModel } from '../../../paf/plugins/settings/app/app.models';
import { TAKES_AWAY, applyChange } from './apply';
import { CLAY_PALETTE_KEYS, PALETTE_MODE_KEY } from './convert';
import type { HorizonChange, HorizonFace } from '../models/doc.models';
import { LIBRARY_KEY, LOOK_KEYS, ROLE_KEYS, readFace } from './read';
import { STEPS_MODE_KEY } from '../models/spots';
import { writeFace } from './write';

/**
 * Every key Sketchbook Horizon's model writes itself, or keeps only for the carry-over, so none is drawn as a row of
 * the Settings page. The Clay page's Night and Quiet Time Palettes stay as the phone has them, and the model turns
 * their Use rows off.
 */
export const MODEL_KEYS: readonly string[] = [
  LOOK_KEYS.scene,
  LOOK_KEYS.palette,
  PALETTE_MODE_KEY,
  LOOK_KEYS.layout,
  LOOK_KEYS.quickView,
  ...LOOK_KEYS.spots,
  ...Object.values(CLAY_PALETTE_KEYS),
  STEPS_MODE_KEY,
  ROLE_KEYS.night,
  ROLE_KEYS.quiet,
  LIBRARY_KEY,
];

/**
 * The line the page opens with when the Day look had to go over a saved setup.
 *
 * @param index The setup it replaced.
 * @return The line.
 */
export function replacedLine(index: number): string {
  return 'Setup ' + (index + 1) + ' now holds the look on your watch, since all five setups were full.';
}

/**
 * The model for Sketchbook Horizon. It has no Plugin panels, so a save takes no readings and hands nothing out.
 *
 * @return The model.
 */
export function horizonModel(): FaceModel<HorizonFace, HorizonChange> {
  return {
    read(values, page) {
      const read = readFace(values, page);

      return { face: read.face, toast: read.replaced >= 0 ? { text: replacedLine(read.replaced), undo: false } : null };
    },
    write(face) {
      const values = writeFace(face);

      return values ? { values, refused: null, readings: 0, assignment: null } : { values: {}, refused: 'There is no Day setup to save.', readings: 0, assignment: null };
    },
    apply: (face, change) => applyChange(face, change),
    offersUndo: (change) => TAKES_AWAY.includes(change.type),
  };
}
