/**
 * The layout library: the layouts you build, each with its name and theme, and which of them the watch uses
 * when.
 *
 * Some of them are assigned a job: one is the day layout, one takes over after dark, and one takes over
 * while Quiet Time is on. Only the assigned ones reach the watch.
 *
 * The whole library is saved as JSON under LAYOUT_SLOTS, which the phone keeps and hands back the next time
 * the settings open.
 */

import { EMPTY_LAYOUT } from './wire';
import { THEME_COUNT } from '../model/colours';

/** How many layouts the library holds. Some get used. The rest are somewhere to keep a design. */
export const LAYOUT_COUNT = 5;

/** What an assignment reads as when the job has no layout. */
export const ROLE_NONE = -1;

/** The longest name a layout can have, so a save always fits the watch's inbox. */
export const NAME_MAX = 20;

/** A layout whose theme was never saved, which is every one from before a layout had its own. */
export const THEME_UNKNOWN = -1;

/**
 * What the watch is told when a job has no layout to take a theme from. The watch then keeps the day's, and
 * it knows the same number as LAYOUT_THEME_DAY in layout_switch.c.
 */
export const THEME_DAY = 31;

/**
 * The themes in the order the picker shows them. The values line up with theme.h on the watch. The old Custom
 * theme is left out, since the watch draws it as Mono Dark.
 */
export const THEMES = [
  { value: 0, name: 'Mono Dark' },
  { value: 3, name: 'Mono Light' },
  { value: 1, name: 'Vibrant' },
];

/** A job a layout can be assigned to. Day always has one. The others can be left unassigned. */
export type LayoutRole = 'day' | 'night' | 'quiet';

/** The library as it sits in the hidden store. */
export interface LayoutLibrary {
  /** One wire string per layout, always LAYOUT_COUNT long. */
  layouts: string[];
  /** What the wearer called each one, or empty for a plain number. */
  names: string[];
  /** The theme each one is drawn in, or THEME_UNKNOWN. */
  themes: number[];
  /** Which layout the watch shows by day. */
  day: number;
  /** And after dark, or ROLE_NONE to stay on the day one all night. */
  night: number;
  /** And while Quiet Time is on, or ROLE_NONE to leave the hour to decide. */
  quiet: number;
}

/** An index that is a real layout, or the fallback. */
function clampIndex(value: unknown, fallback: number): number {
  const index = typeof value === 'number' ? value : parseInt(String(value), 10);

  if (isNaN(index) || index < 0 || index >= LAYOUT_COUNT) {
    return fallback;
  }

  return index;
}

/** A theme the watch has, or the fallback. */
function themeOr(value: unknown, fallback: number): number {
  const theme = typeof value === 'number' ? value : parseInt(String(value), 10);

  return !isNaN(theme) && theme >= 0 && theme < THEME_COUNT ? theme : fallback;
}

/**
 * A typed name as the library keeps it, with no space at either end and cut to the limit.
 *
 * @param name What the wearer typed.
 * @return The name to keep, empty for a blank one.
 */
export function cleanName(name: string): string {
  return name.trim().slice(0, NAME_MAX).trim();
}

/**
 * Reads the library from the text its store holds, repairing anything missing.
 *
 * A first run, a store the user has never saved, and a corrupt value all land here, so this never
 * throws and always returns something with LAYOUT_COUNT entries. Only the fields here are read, so
 * anything else the store holds is left out of the next save.
 *
 * @param text The store's value, or an empty string for none.
 * @return The library, with blank layouts and the default jobs where nothing usable was saved.
 */
export function parseLibrary(text: string): LayoutLibrary {
  let raw: Partial<LayoutLibrary>;

  try {
    raw = JSON.parse(text || '') || {};
  } catch (error) {
    raw = {};
  }

  const layouts: string[] = [];
  const names: string[] = [];
  const themes: number[] = [];

  for (let i = 0; i < LAYOUT_COUNT; i++) {
    const value = raw.layouts && raw.layouts[i];
    const name = raw.names && raw.names[i];

    layouts.push(typeof value === 'string' && value ? value : EMPTY_LAYOUT);
    names.push(typeof name === 'string' ? cleanName(name) : '');
    themes.push(themeOr(raw.themes && raw.themes[i], THEME_UNKNOWN));
  }

  return {
    layouts: layouts,
    names: names,
    themes: themes,
    day: clampIndex(raw.day, 0),
    night: clampIndex(raw.night, ROLE_NONE),
    quiet: clampIndex(raw.quiet, ROLE_NONE),
  };
}

/** What the watch wears, as the page's stores held it when the page opened. */
export interface WatchLayouts {
  day: string;
  night: string;
  quiet: string;
  dayTheme: unknown;
  nightTheme: unknown;
  quietTheme: unknown;
}

/**
 * Fills in what the library does not know from what the watch is wearing.
 *
 * A library with no layout in it is a first run, or a phone that lost its settings and got the watch's back.
 * The watch's layouts then become the first ones, each with its job, so the next save does not clear them
 * from the watch. A layout saved before layouts had themes takes the day's, which is the one every layout
 * was drawn in.
 *
 * A watch can hold a night or Quiet Time layout beside an empty day one. The day place then stays blank.
 *
 * @param library The library as it was read. It is not changed.
 * @param watch What the watch wears.
 * @return The library to show.
 */
export function seedLibrary(library: LayoutLibrary, watch: WatchLayouts): LayoutLibrary {
  const dayTheme = themeOr(watch.dayTheme, 0);
  const seeded: LayoutLibrary = {
    layouts: library.layouts.slice(),
    names: library.names.slice(),
    themes: library.themes.slice(),
    day: library.day,
    night: library.night,
    quiet: library.quiet,
  };

  const untouched = library.layouts.every(function (layout) {
    return layout === EMPTY_LAYOUT;
  });

  if (untouched && (isLayout(watch.day) || isLayout(watch.night) || isLayout(watch.quiet))) {
    let next = 0;

    const add = function (layout: string, theme: number): number {
      seeded.layouts[next] = layout;
      seeded.themes[next] = theme;

      return next++;
    };

    seeded.day = add(isLayout(watch.day) ? watch.day : EMPTY_LAYOUT, dayTheme);

    if (isLayout(watch.night)) {
      seeded.night = add(watch.night, themeOr(watch.nightTheme, dayTheme));
    }

    if (isLayout(watch.quiet)) {
      seeded.quiet = add(watch.quiet, themeOr(watch.quietTheme, dayTheme));
    }
  }

  seeded.themes = seeded.themes.map(function (theme) {
    return theme === THEME_UNKNOWN ? dayTheme : theme;
  });

  return seeded;
}

/**
 * What the watch is sent for its three jobs: each job's layout, the empty layout for a job with none, and
 * each job's theme, THEME_DAY for a job with none so the watch keeps the day's. The day's theme is sent as the
 * theme the watch wears.
 *
 * @param library The library.
 * @return The six values, as the stores hold them.
 */
export function watchValues(library: LayoutLibrary): WatchLayouts & { dayTheme: string; nightTheme: string; quietTheme: string } {
  const assigned = function (index: number): string {
    return index === ROLE_NONE ? EMPTY_LAYOUT : library.layouts[index] || EMPTY_LAYOUT;
  };
  const themeFor = function (index: number): string {
    return String(index === ROLE_NONE ? THEME_DAY : library.themes[index]);
  };

  return {
    day: library.layouts[library.day] || EMPTY_LAYOUT,
    night: assigned(library.night),
    quiet: assigned(library.quiet),
    dayTheme: String(library.themes[library.day]),
    nightTheme: themeFor(library.night),
    quietTheme: themeFor(library.quiet),
  };
}

/** Whether a store holds a layout with something on it. */
function isLayout(layout: string): boolean {
  return Boolean(layout) && layout !== EMPTY_LAYOUT;
}
