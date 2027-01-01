/**
 * Each change to Runtime's part, as a plain function of the part.
 *
 * A change that is refused, or that would leave the part as it was, hands the same part back, so it takes no
 * undo step. A change keeps every setup it does not touch as the same object, which is how an undo finds the
 * setup it changed and opens it.
 */

import { libraryNotes } from '../../../paf/plugins/settings/app/library/library-words';
import { ROLE_NONE, cleanName } from '../../../paf/plugins/settings/app/library/role-library';
import type { FaceOutcome } from '../../../paf/plugins/settings/app/types';
import { NAME_MAX, SETUP_COUNT, decodeLook } from './codec';
import { SETUP_NOUN } from './doc';
import type { Role, RuntimeChange, RuntimeFace, RuntimeSetup } from './doc';
import { DESKTOP_COUNT, DESKTOP_THEME_COUNT, READOUT_COUNT, SLOT_COUNT, THEME_COUNT, copyLook, lookName, sameLook, starterLook } from './look';
import type { RuntimeLook } from './look';

/** The changes that take something away, whose line carries Undo. A slot change only has one when Nothing takes a readout out. */
export const TAKES_AWAY: readonly RuntimeChange['type'][] = ['start', 'copy', 'clear', 'import', 'slot'];

const NOTES = libraryNotes(SETUP_NOUN);

/** Whether a value is a whole number from 0 up to the count. */
function inRange(value: number, count: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < count;
}

/** The part with one setup replaced, every other setup kept as the same object. */
function withSetup(face: RuntimeFace, index: number, setup: RuntimeSetup | null): RuntimeFace {
  const setups = face.setups.slice();

  setups[index] = setup;
  return { ...face, setups };
}

/** The part with one setup's look replaced, keeping its name. */
function withLook(face: RuntimeFace, index: number, setup: RuntimeSetup, look: RuntimeLook): RuntimeFace {
  return withSetup(face, index, { name: setup.name, look });
}

/**
 * Gives a job to a setup. Day always needs a setup that holds a look, so it can only be handed to another one.
 * Night and Quiet Time can be handed to none.
 */
function giveRole(face: RuntimeFace, role: Role, index: number): RuntimeFace | null {
  const holds = inRange(index, SETUP_COUNT) && face.setups[index] !== null;

  if (face[role] === index) {
    return null;
  }

  if (role === 'day') {
    return holds ? { ...face, day: index } : null;
  }

  return holds || index === ROLE_NONE ? { ...face, [role]: index } : null;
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

/** The part after a change, or null when the change is refused or changes nothing. */
function changed(face: RuntimeFace, change: RuntimeChange): RuntimeFace | null {
  if (change.type === 'role') {
    return giveRole(face, change.role, change.setup);
  }

  if (!inRange(change.setup, SETUP_COUNT)) {
    return null;
  }

  const setup = face.setups[change.setup];

  // a new look keeps the setup's own name, since the wearer named the setup and not the look in it
  switch (change.type) {
    case 'start': {
      const look = starterLook(change.starter);

      return look ? withSetup(face, change.setup, { name: setup?.name ?? '', look }) : null;
    }

    case 'copy': {
      const from = inRange(change.from, SETUP_COUNT) && change.from !== change.setup ? face.setups[change.from] : null;

      return from ? withSetup(face, change.setup, { name: setup?.name ?? '', look: copyLook(from.look) }) : null;
    }

    case 'import': {
      const look = typeof change.code === 'string' ? decodeLook(change.code.trim()) : null;

      return look ? withSetup(face, change.setup, { name: setup?.name ?? '', look }) : null;
    }

    case 'clear': {
      // the watch always wears a Day setup, so the job has to go to another one first
      if (!setup || change.setup === face.day) {
        return null;
      }

      const cleared = withSetup(face, change.setup, null);

      cleared.night = face.night === change.setup ? ROLE_NONE : face.night;
      cleared.quiet = face.quiet === change.setup ? ROLE_NONE : face.quiet;
      return cleared;
    }

    case 'rename': {
      const name = cleanName(typeof change.name === 'string' ? change.name : '', NAME_MAX);

      // a name that trims back to the one it has, such as a space typed on the end, takes no undo step
      return setup && name !== setup.name ? withSetup(face, change.setup, { name, look: setup.look }) : null;
    }

    default: {
      const look = setup ? lookChange(setup.look, change) : null;

      return setup && look ? withLook(face, change.setup, setup, look) : null;
    }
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
  const next = changed(face, change);

  if (!next) {
    return { face };
  }

  const note = noteOf(face, change);

  return note ? { face: next, note } : { face: next };
}

/**
 * The line a change that went in shows, naming what changed, or none for a change that takes nothing away.
 * A starter goes by its desktop and look, and a copy by the name its Copy button gave the setup it came from.
 */
function noteOf(face: RuntimeFace, change: RuntimeChange): string | undefined {
  switch (change.type) {
    case 'start': {
      const look = starterLook(change.starter);

      return look ? NOTES.started(lookName(look)) : undefined;
    }

    case 'copy': {
      const from = face.setups[change.from];

      return from ? NOTES.copied(from.name || lookName(from.look)) : undefined;
    }

    case 'import':
      return NOTES.took;

    case 'clear':
      return NOTES.cleared;

    case 'slot':
      return change.removed ? NOTES.removed(change.removed) : undefined;

    default:
      return undefined;
  }
}
