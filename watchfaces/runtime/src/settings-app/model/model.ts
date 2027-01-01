/**
 * Runtime's model, its part of the Doc as the settings shell sees it: the setups and their jobs read out of the
 * saved settings, written back to the keys the watch reads, and each change made to them.
 */

import type { FaceModel } from '../../../paf/plugins/settings/app/types';
import { TAKES_AWAY, applyChange } from './apply';
import type { RuntimeChange, RuntimeFace } from './doc';
import { LIBRARY_KEY, LOOK_KEYS, ROLE_KEYS, readFace } from './read';
import { writeFace } from './write';

/** Every key Runtime's model writes itself, so none is drawn as a row of the Settings page. */
export const MODEL_KEYS: readonly string[] = [
  LOOK_KEYS.desktop,
  LOOK_KEYS.theme,
  LOOK_KEYS.desktopTheme,
  ...LOOK_KEYS.slots,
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
 * The model for Runtime.
 *
 * @return The model.
 */
export function runtimeModel(): FaceModel<RuntimeFace, RuntimeChange> {
  return {
    read(values) {
      const read = readFace(values);

      return { face: read.face, toast: read.replaced >= 0 ? { text: replacedLine(read.replaced), undo: false } : null };
    },
    write(face) {
      const values = writeFace(face);

      return values
        ? { values, refused: null, readings: 0, assignment: null }
        : { values: {}, refused: 'There is no Day setup to save.', readings: 0, assignment: null };
    },
    apply: (face, change) => applyChange(face, change),
    offersUndo: (change) => TAKES_AWAY.includes(change.type),
    givesWay: (change) => TAKES_AWAY.includes(change.type),
    // the opening line is a plain one that goes by itself, so there is no staying toast to keep
    keepsToast: () => true,
  };
}
