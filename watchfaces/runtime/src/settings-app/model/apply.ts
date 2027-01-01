/**
 * Each change to Runtime's part, as a plain function of the part.
 *
 * A change that is refused, or that would leave the part as it was, hands the same part back, so it takes no
 * undo step. A change keeps every setup it does not touch as the same object, which is how an undo finds the
 * setup it changed and opens it. The Setups sheet's changes go to the settings plugin's setups over Runtime's
 * rules, and the look changes are Runtime's own.
 */

import { libraryNotes } from '../../../paf/plugins/settings/app/library/library-words';
import { SETUP_NOUN, SETUP_TAKES_AWAY, applySetupChange, isSetupChange } from '../../../paf/plugins/settings/app/library/setups';
import type { FaceOutcome } from '../../../paf/plugins/settings/app/types';
import { SETUP_COUNT } from './codec';
import type { RuntimeChange, RuntimeFace, RuntimeSetup } from './doc';
import { DESKTOP_COUNT, DESKTOP_THEME_COUNT, READOUT_COUNT, SLOT_COUNT, THEME_COUNT, copyLook, sameLook } from './look';
import type { RuntimeLook } from './look';
import { SETUP_RULES } from './setups';

/** The changes that take something away, whose line carries Undo. A slot change only has one when Nothing takes a readout out. */
export const TAKES_AWAY: readonly RuntimeChange['type'][] = [...SETUP_TAKES_AWAY, 'slot'];

const NOTES = libraryNotes(SETUP_NOUN);

/** Whether a value is a whole number from 0 up to the count. */
function inRange(value: number, count: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < count;
}

/** The part with one setup's look replaced, keeping its name and every other setup as the same object. */
function withLook(face: RuntimeFace, index: number, setup: RuntimeSetup, look: RuntimeLook): RuntimeFace {
  const setups = face.setups.slice();

  setups[index] = { name: setup.name, look };
  return { ...face, setups };
}

/** A change to the look of the setup it names, or null when it is refused or changes nothing. */
function lookChange(look: RuntimeLook, change: RuntimeChange): RuntimeLook | null {
  const next = copyLook(look);

  switch (change.type) {
    // the picks are shared by every desktop and a setup keeps both themes, so a desktop change moves nothing else
    case 'desktop':
      if (!inRange(change.desktop, DESKTOP_COUNT) || change.desktop === look.desktop) {
        return null;
      }

      next.desktop = change.desktop;
      return next;

    case 'theme':
      if (!inRange(change.theme, THEME_COUNT) || change.theme === look.theme) {
        return null;
      }

      next.theme = change.theme;
      return next;

    case 'desktopTheme':
      if (!inRange(change.desktopTheme, DESKTOP_THEME_COUNT) || change.desktopTheme === look.desktopTheme) {
        return null;
      }

      next.desktopTheme = change.desktopTheme;
      return next;

    case 'slot':
      if (!inRange(change.slot, SLOT_COUNT) || !inRange(change.pick, READOUT_COUNT) || look.slots[change.slot] === change.pick) {
        return null;
      }

      next.slots[change.slot] = change.pick;
      return next;

    // two slots showing the same readout swap to the same look, so that takes no step either
    case 'swap': {
      if (!inRange(change.from, SLOT_COUNT) || !inRange(change.to, SLOT_COUNT)) {
        return null;
      }

      const [from, to] = change.shown || [look.slots[change.from], look.slots[change.to]];

      if (!inRange(from, READOUT_COUNT) || !inRange(to, READOUT_COUNT) || from === to) {
        return null;
      }

      next.slots[change.from] = to;
      next.slots[change.to] = from;
      return sameLook(next, look) ? null : next;
    }

    default:
      return null;
  }
}

/**
 * Makes one change to Runtime's part.
 *
 * @param face The part as it stands.
 * @param change The change.
 * @return The new part, or the same one for a change that was refused or changed nothing, with its line.
 */
export function applyChange(face: RuntimeFace, change: RuntimeChange): FaceOutcome<RuntimeFace> {
  if (isSetupChange(change)) {
    return applySetupChange(SETUP_RULES, face, change);
  }

  const setup = inRange(change.setup, SETUP_COUNT) ? face.setups[change.setup] : null;
  const look = setup ? lookChange(setup.look, change) : null;

  if (!setup || !look) {
    return { face };
  }

  const next = withLook(face, change.setup, setup, look);

  // only Nothing taking a readout out of a slot says so, with Undo
  return change.type === 'slot' && change.removed ? { face: next, note: NOTES.removed(change.removed) } : { face: next };
}
