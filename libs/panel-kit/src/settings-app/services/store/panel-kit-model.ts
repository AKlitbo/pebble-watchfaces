/**
 * Panel-kit's model, the face's part of the Doc as the shell sees it: how a grid face reads its layouts, panels,
 * and colours out of the saved settings, writes them back, and makes each change.
 *
 * Everything here hands off to the grid builder's own code in store/, so the shell never reads a layout or a
 * panel itself.
 */

import type { FaceSetup } from '../../models/face.models';
import type { FaceModel } from '../../../../paf/plugins/settings/app/app.models';
import type { BackupModel } from '../../../../paf/plugins/settings/app/backup/backup';
import { openDoc, readAssignment, writeFace } from '../codec/settings-codec';
import { applyChange } from './doc';
import type { Change, PanelKitFace } from './doc';
import { openingToast } from '../codec/look-migrate';
import { panelKitBackup } from '../backup';

/**
 * The changes whose toast offers Undo. A colour change only has a toast when it resets a channel, and a resize
 * only when it moves a plugin panel to another size. An add only has one when it brings its own line, as a Place
 * on the Plugins page does.
 */
const OFFERS_UNDO: Change['type'][] = ['swap', 'remove', 'start', 'clear', 'clearAll', 'deletePanel', 'appearance', 'importLayout', 'colours', 'flag', 'bringBack', 'library', 'resize', 'savePlace', 'add'];

/** The changes whose own line and Undo take the place of the opening Bring Back, the ones that take something away. */
const GIVES_WAY: Change['type'][] = ['swap', 'remove', 'start', 'clear', 'clearAll', 'deletePanel', 'importLayout', 'colours', 'library'];

/**
 * The model for one grid face.
 *
 * @param face The face, for its grid rules, its starters, and its panels.
 * @return The model.
 */
export function panelKitModel(face: FaceSetup): FaceModel<PanelKitFace, Change> & { backup: BackupModel<PanelKitFace> } {
  return {
    read(values, page, _platform, catalogue) {
      const moved = openDoc(face, page, values, catalogue);

      return { face: moved.doc.face, toast: openingToast(moved), handout: readAssignment(moved.doc.face, page, values) };
    },
    write: (part, _settings, handout) => writeFace(face, part, handout),
    apply(part, change) {
      const outcome = applyChange(face, part, change);

      return { face: outcome.doc, note: outcome.note, placed: outcome.placed };
    },
    offersUndo: (change) => OFFERS_UNDO.includes(change.type),
    givesWay: (change) => GIVES_WAY.includes(change.type),
    // the opening Bring Back is about the colours an older Look string left off, so it stays until they change
    keepsToast: (before, after) => before.colors === after.colors,
    backup: panelKitBackup(face),
  };
}
