/**
 * Reads Sketchbook Horizon's part of the Doc out of the settings the phone keeps.
 *
 * A wearer coming from the Clay page has one look and no library. That look becomes Setup 1 with the Day job, and a
 * Night or Quiet Time Palette becomes a setup of its own with its job, as convert.ts sets out, so the watch goes on
 * wearing the same palettes at the same hours. Reading writes nothing.
 *
 * The watch wears the Day look through the ordinary keys, so those always win: the Day setup is the look they hold,
 * whatever the library says.
 */

import { NO_SETUP, placeDayLook, readSetups } from '../../../paf/plugins/settings/app/library/setup-library';
import type { Page } from '../../../paf/plugins/settings/app/rows/page';
import { readChoice, readText, unwrap } from '../../../paf/plugins/settings/app/store/values';
import { LAYOUT_COUNT, PALETTE_COUNT, PICK_COUNT, QUICK_VIEW_COUNT, SCENE_COUNT, SETUP_CODES } from './codec';
import { PALETTE_MODE_COUNT, PALETTE_MODE_KEY, clayLibrary } from './convert';
import type { HorizonFace } from '../models/doc.models';
import { DEFAULT_LOOK, sameLook } from '../models/horizon-look';
import type { HorizonLook } from '../models/horizon-look';
import { SPOT_DEFAULTS, SPOT_KEYS, STEPS_MODE_KEY, tracksDistance } from '../models/spots';
import type { SpotPickValue } from '../models/spots';

/** The keys the Day look is read from and written to, the ones the Clay page saved. */
export const LOOK_KEYS = {
  scene: 'APPEARANCE_SCENE',
  palette: 'APPEARANCE_THEME',
  layout: 'APPEARANCE_LAYOUT',
  quickView: 'APPEARANCE_QUICK_VIEW',
  spots: SPOT_KEYS,
} as const;

/** The key each job's setup code goes out on. */
export const ROLE_KEYS = { night: 'APPEARANCE_NIGHT_SETUP', quiet: 'APPEARANCE_QUIET_SETUP' } as const;

/** The key the phone keeps the library under. The watch never reads it. */
export const LIBRARY_KEY = 'APPEARANCE_SETUPS';

/** Palette Mode's Shuffle choice. */
const PALETTE_MODE_SHUFFLE = 1;

/** What the first open made of the saved settings. */
export interface ReadFace {
  face: HorizonFace;
  /** The setup the Day look was written over because every setup was full, or ROLE_NONE. */
  replaced: number;
}

/**
 * The third spot for a wearer who never saved one. The Tracks Readout chose between steps and a distance for it,
 * so a distance saved there opens the spot on that distance, as the watch and the phone both read it.
 */
function unsavedThirdSpot(values: Record<string, unknown>, fallback: SpotPickValue): SpotPickValue {
  return tracksDistance(readChoice(values, STEPS_MODE_KEY, 3, 0)) ?? fallback;
}

/**
 * Reads the three picks out of the saved settings.
 *
 * A pick past the list reads as the spot's default, and a spot never saved takes the default the folded page gives
 * it. A third spot never saved follows the Tracks Readout. A pick is read as the watch stores it, so a first spot on
 * Heart Rate stays Heart Rate on the Pebble Round 2, which shows the temperature for it, and the page shows it that
 * way there.
 *
 * @param values The settings the phone keeps, by key, some still wrapped as `{ value }`.
 * @param page The page as the phone folded it, for its defaults.
 * @return Each spot's pick, spot 1 first.
 */
export function readSpots(values: Record<string, unknown>, page: Page): SpotPickValue[] {
  return SPOT_KEYS.map((key, spot) => {
    const fallback = readChoice(page.defaults, key, PICK_COUNT, SPOT_DEFAULTS[spot]) as SpotPickValue;
    const unsaved = unwrap(values[key]) === undefined;

    return spot === 2 && unsaved ? unsavedThirdSpot(values, fallback) : (readChoice(values, key, PICK_COUNT, fallback) as SpotPickValue);
  });
}

/**
 * The look the watch wears by day, read the way the watch stores the ordinary keys. A choice past its list reads as
 * the watch's default for it, and Shuffle is Palette Mode on Shuffle.
 *
 * @param values The settings the phone keeps.
 * @param page The page as the phone folded it, for its defaults.
 * @return The look.
 */
export function readDayLook(values: Record<string, unknown>, page: Page): HorizonLook {
  return {
    scene: readChoice(values, LOOK_KEYS.scene, SCENE_COUNT, DEFAULT_LOOK.scene),
    palette: readChoice(values, LOOK_KEYS.palette, PALETTE_COUNT, readChoice(page.defaults, LOOK_KEYS.palette, PALETTE_COUNT, DEFAULT_LOOK.palette)),
    shuffle: readChoice(values, PALETTE_MODE_KEY, PALETTE_MODE_COUNT, 0) === PALETTE_MODE_SHUFFLE,
    layout: readChoice(values, LOOK_KEYS.layout, LAYOUT_COUNT, DEFAULT_LOOK.layout),
    spots: readSpots(values, page),
    quickView: readChoice(values, LOOK_KEYS.quickView, QUICK_VIEW_COUNT, DEFAULT_LOOK.quickView),
  };
}

/**
 * Reads Sketchbook Horizon's part from the saved settings.
 *
 * The library comes back through the framework's reader, which empties a row whose code does not read and puts a
 * job naming an empty row back to none. A phone with no library at all takes the one the Clay page's palettes make,
 * and a phone that lost the library but still holds the Night or Quiet Time code gets a row back for each. Then
 * `placeDayLook` finds the Day setup, putting the look into the first empty setup when none holds it. Only with
 * every setup full does it go over the last one with no job, so a saved look is the one thing that can be lost and
 * the watch's Day look never is.
 *
 * @param values The settings the phone keeps, some still wrapped as `{ value }`.
 * @param page The page as the phone folded it, for its defaults.
 * @return The part, and which setup the Day look had to replace.
 */
export function readFace(values: Record<string, unknown>, page: Page): ReadFace {
  const look = readDayLook(values, page);
  const saved = readText(values, LIBRARY_KEY, '');
  const night = readText(values, ROLE_KEYS.night, NO_SETUP);
  const quiet = readText(values, ROLE_KEYS.quiet, NO_SETUP);
  // the watch wears a code that reads over the Clay palettes, so a phone holding one rebuilds from it instead
  const fromCodes = SETUP_CODES.decode(night) !== null || SETUP_CODES.decode(quiet) !== null;
  const raw = saved || fromCodes ? saved : clayLibrary(values, look) || '';
  const placed = placeDayLook(readSetups(raw, night, quiet, SETUP_CODES), look, sameLook);

  return {
    face: { setups: placed.setups, day: placed.day, night: placed.night, quiet: placed.quiet },
    replaced: placed.replaced,
  };
}
