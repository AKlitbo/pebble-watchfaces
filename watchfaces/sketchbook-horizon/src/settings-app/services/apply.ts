/**
 * Each change to Sketchbook Horizon's part, as a plain function of the part.
 *
 * A change that is refused, or that would leave the part as it was, hands the same part back, so it takes no undo
 * step. A change keeps every setup it does not touch as the same object, which is how an undo finds the setup it
 * changed and opens it. The Setups sheet's changes go to the settings plugin's setups over Sketchbook Horizon's
 * rules, and the look changes are the face's own.
 */

import { SETUP_TAKES_AWAY, applySetupChange, isSetupChange } from '../../../paf/plugins/settings/app/library/setups';
import type { FaceOutcome } from '../../../paf/plugins/settings/app/app.models';
import { LAYOUT_COUNT, PALETTE_COUNT, PICK_COUNT, QUICK_VIEW_COUNT, SCENE_COUNT, SETUP_COUNT } from './codec';
import type { HorizonChange, HorizonFace, HorizonSetup } from '../models/doc.models';
import { copyLook } from '../models/horizon-look';
import type { HorizonLook } from '../models/horizon-look';
import { SPOT_COUNT } from '../models/spots';
import { SETUP_RULES } from './setups';

/** The changes that take something away, whose line carries Undo: the Setups sheet's, which replace or empty a setup. */
export const TAKES_AWAY: readonly HorizonChange['type'][] = SETUP_TAKES_AWAY;

/** Whether a value is a whole number from 0 up to the count. */
function inRange(value: number, count: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < count;
}

/** A change to the look of the setup it names, or null when it is refused or changes nothing. */
function lookChange(look: HorizonLook, change: HorizonChange): HorizonLook | null {
  const next = copyLook(look);

  switch (change.type) {
    case 'scene':
      if (!inRange(change.scene, SCENE_COUNT) || change.scene === look.scene) {
        return null;
      }

      next.scene = change.scene;
      return next;

    // a palette card takes the setup off Shuffle, so the picked card is always the one it wears
    case 'palette':
      if (!inRange(change.palette, PALETTE_COUNT) || (change.palette === look.palette && !look.shuffle)) {
        return null;
      }

      next.palette = change.palette;
      next.shuffle = false;
      return next;

    case 'shuffle':
      if (look.shuffle) {
        return null;
      }

      next.shuffle = true;
      return next;

    case 'layout':
      if (!inRange(change.layout, LAYOUT_COUNT) || change.layout === look.layout) {
        return null;
      }

      next.layout = change.layout;
      return next;

    case 'quickView':
      if (!inRange(change.quickView, QUICK_VIEW_COUNT) || change.quickView === look.quickView) {
        return null;
      }

      next.quickView = change.quickView;
      return next;

    case 'spot':
      if (!inRange(change.spot, SPOT_COUNT) || !inRange(change.pick, PICK_COUNT) || look.spots[change.spot] === change.pick) {
        return null;
      }

      next.spots[change.spot] = change.pick;
      return next;

    default:
      return null;
  }
}

/** The setup a change names, or null for one out of range or empty. */
function setupAt(face: HorizonFace, index: number): HorizonSetup | null {
  return inRange(index, SETUP_COUNT) ? face.setups[index] : null;
}

/**
 * Makes one change to Sketchbook Horizon's part.
 *
 * @param face The part as it stands.
 * @param change The change.
 * @return The new part, or the same one for a change that was refused or changed nothing.
 */
export function applyChange(face: HorizonFace, change: HorizonChange): FaceOutcome<HorizonFace> {
  if (isSetupChange(change)) {
    return applySetupChange(SETUP_RULES, face, change);
  }

  const setup = setupAt(face, change.setup);
  const look = setup ? lookChange(setup.look, change) : null;

  if (!setup || !look) {
    return { face };
  }

  const setups = face.setups.slice();

  setups[change.setup] = { name: setup.name, look };
  return { face: { ...face, setups } };
}
