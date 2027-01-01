/**
 * Reads Runtime's part of the Doc out of the settings the phone keeps.
 *
 * A wearer coming from the Clay page has one look and no library. That look becomes Setup 1 with the Day job,
 * and the other four start empty with no Night or Quiet Time job, so the watch goes on wearing the same face at
 * every hour. Nothing is converted on the watch, and reading writes nothing.
 *
 * The watch wears the Day look through the ordinary keys, so those always win: the Day setup is the look they
 * hold, whatever the library says.
 */

import {
  readDay,
  readLibrary,
  rebuildFromCodes,
  setupsOf,
  NO_SETUP,
} from '../../../paf/plugins/settings/app/library/setup-library';
import { ROLE_NONE } from '../../../paf/plugins/settings/app/library/role-library';
import { readChoice, readText } from '../../../paf/plugins/settings/app/store/values';
import { SETUP_CODES, SETUP_COUNT } from './codec';
import type { RuntimeFace, RuntimeSetup } from './doc';
import {
  DEFAULT_LOOK,
  DESKTOP_COUNT,
  DESKTOP_THEME_COUNT,
  PICK_COUNT,
  THEME_COUNT,
  sameLook,
} from './look';
import type { RuntimeLook } from './look';

/** The keys the Day look is read from and written to, the ones the Clay page saved. */
export const LOOK_KEYS = {
  desktop: 'APPEARANCE_DESKTOP',
  theme: 'APPEARANCE_THEME',
  desktopTheme: 'APPEARANCE_DESKTOP_THEME',
  slots: ['APPEARANCE_SLOT_1', 'APPEARANCE_SLOT_2', 'APPEARANCE_SLOT_3', 'APPEARANCE_SLOT_4'],
} as const;

/** The key each job's setup code goes out on. */
export const ROLE_KEYS = { night: 'APPEARANCE_NIGHT_SETUP', quiet: 'APPEARANCE_QUIET_SETUP' } as const;

/** The key the phone keeps the library under. The watch never reads it. */
export const LIBRARY_KEY = 'APPEARANCE_SETUPS';

/** What the first open made of the saved settings. */
export interface ReadFace {
  face: RuntimeFace;
  /** The setup the Day look was written over because every setup was full, or ROLE_NONE. */
  replaced: number;
}

/**
 * The look the watch wears by day, read the way the watch stores the ordinary keys.
 *
 * An unknown desktop reads as VS Code and an unknown pick as Default, the watch's defaults for a choice it does
 * not offer. A pick past Runtime's own readouts shows a plugin readout, which the library is checked for after.
 * A 2.x save has no slot keys, and the watch starts each slot on Default.
 *
 * @param values The settings the phone keeps.
 * @return The look.
 */
export function readDayLook(values: Record<string, unknown>): RuntimeLook {
  return {
    desktop: readChoice(values, LOOK_KEYS.desktop, DESKTOP_COUNT, DEFAULT_LOOK.desktop),
    theme: readChoice(values, LOOK_KEYS.theme, THEME_COUNT, DEFAULT_LOOK.theme),
    desktopTheme: readChoice(values, LOOK_KEYS.desktopTheme, DESKTOP_THEME_COUNT, DEFAULT_LOOK.desktopTheme),
    slots: LOOK_KEYS.slots.map((key, slot) => readChoice(values, key, PICK_COUNT, DEFAULT_LOOK.slots[slot])),
  };
}

/**
 * The setup the Day look goes into when no setup holds it: the first empty one, or else the last one with no
 * other job.
 *
 * Five setups and two other jobs always leave one with no job, so the last setup is only the answer when every
 * setup holds one.
 */
function roomFor(setups: (RuntimeSetup | null)[], night: number, quiet: number): { index: number; over: boolean } {
  const empty = setups.indexOf(null);

  if (empty >= 0) {
    return { index: empty, over: false };
  }

  for (let index = SETUP_COUNT - 1; index >= 0; index--) {
    if (index !== night && index !== quiet) {
      return { index, over: true };
    }
  }

  return { index: SETUP_COUNT - 1, over: true };
}

/**
 * Reads Runtime's part from the saved settings.
 *
 * The library comes back through the framework's reader, which empties a row whose code does not read and puts a
 * job naming an empty row back to none. A phone that lost the library but still holds the Night or Quiet Time
 * code gets a row back for each. Then the Day setup is found. The library's own Day row keeps the job while it
 * holds the Day look, and otherwise the first setup that holds the look takes it. A Day row that went out of
 * step with the ordinary keys and does no other job takes their look in its own place. With none of those, the
 * look goes into the first empty setup, which is Setup 1 for a wearer coming from the Clay page. Only with every
 * setup full does it go over the last one with no job, so a saved look is the one thing that can be lost and the
 * watch's Day look never is.
 *
 * @param values The settings the phone keeps, some still wrapped as `{ value }`.
 * @return The part, and which setup the Day look had to replace.
 */
export function readFace(values: Record<string, unknown>): ReadFace {
  const look = readDayLook(values);
  const raw = readText(values, LIBRARY_KEY, '');
  const saved = readLibrary(raw, SETUP_CODES);
  const savedDay = readDay(raw, saved);
  const library = rebuildFromCodes(
    saved,
    readText(values, ROLE_KEYS.night, NO_SETUP),
    readText(values, ROLE_KEYS.quiet, NO_SETUP),
    SETUP_CODES
  );
  const setups = setupsOf(library, SETUP_CODES);
  const holdsDay = (index: number): boolean => {
    const setup = index === ROLE_NONE ? null : setups[index];

    return Boolean(setup && sameLook(setup.look, look));
  };
  let day = holdsDay(savedDay) ? savedDay : setups.findIndex((setup, index) => holdsDay(index));
  let replaced = ROLE_NONE;

  if (day === ROLE_NONE && savedDay !== ROLE_NONE && savedDay !== library.night && savedDay !== library.quiet) {
    const kept = setups[savedDay];

    setups[savedDay] = { name: kept ? kept.name : '', look };
    day = savedDay;
  }

  if (day === ROLE_NONE) {
    const room = roomFor(setups, library.night, library.quiet);

    setups[room.index] = { name: '', look };
    day = room.index;
    replaced = room.over ? room.index : ROLE_NONE;
  }

  return {
    face: { setups, day, night: library.night, quiet: library.quiet, library: [] },
    replaced,
  };
}
