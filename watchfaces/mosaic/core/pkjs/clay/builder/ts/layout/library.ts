/**
 * The layout library: the layouts you build, each with its name and theme, and which of them the watch uses
 * when.
 *
 * Some of them are assigned a job: one is the day layout, one takes over after dark, and one takes over
 * while Quiet Time is on. Only the assigned ones reach the watch. layout-list.ts draws the list.
 *
 * The whole library lives in a pf-hidden-store input on the page, so Clay saves it to the phone and
 * seeds it back next time. The config webview blocks its own localStorage, which is why the store is
 * an input rather than something sensible.
 *
 * This is a Clay builder piece. esbuild bundles it into the layout component's initialize, which
 * runs in the config webview, so it sticks to browser APIs.
 */

import { EMPTY_LAYOUT } from './wire';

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

/** The themes in the order the picker shows them. The values line up with theme.h on the watch. */
export const THEMES = [
  { value: 0, name: 'Mono (White on Black)' },
  { value: 3, name: 'Mono (Black on White)' },
  { value: 1, name: 'Vibrant' },
  { value: 2, name: 'Custom' },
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

  return !isNaN(theme) && theme >= 0 && theme < THEMES.length ? theme : fallback;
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
 * What a layout is called, its own name or its number.
 *
 * @param library The library.
 * @param index Which layout.
 * @return The name to show.
 */
export function nameOf(library: LayoutLibrary, index: number): string {
  return library.names[index] || 'Layout ' + (index + 1);
}

/** The library's own store input, or null when the page has none. */
function storeInput(): HTMLInputElement | null {
  // by its own class, not .pf-hidden-store: the night layout is a hidden store too, and a plain
  // .pf-hidden-store lookup would keep finding whichever one Clay rendered first
  return document.querySelector('.gl-library');
}

/**
 * Whether the page has a library store yet, which it may not during the build.
 *
 * @return True once the store is on the page.
 */
export function storePresent(): boolean {
  return storeInput() !== null;
}

/**
 * Reads the library back, repairing anything missing.
 *
 * A first run, a store the user has never saved, and a corrupt value all land here, so this never
 * throws and always returns something with LAYOUT_COUNT entries.
 *
 * @return The library, with blank layouts and the default jobs where nothing usable was saved.
 */
export function readLibrary(): LayoutLibrary {
  const input = storeInput();
  let raw: Partial<LayoutLibrary> = {};

  if (input) {
    try {
      raw = JSON.parse(input.value || '') || {};
    } catch (error) {
      raw = {};
    }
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

/**
 * Writes the library back so Clay saves it.
 *
 * @param library The library to save.
 * @return False when the page has no store, and nothing is written.
 */
export function writeLibrary(library: LayoutLibrary): boolean {
  const input = storeInput();

  if (!input) {
    return false;
  }

  input.value = JSON.stringify(library);
  // nudge Clay to pick it up the way a typed field would
  input.dispatchEvent(new Event('change'));
  return true;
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

/** Whether a store holds a layout with something on it. */
function isLayout(layout: string): boolean {
  return Boolean(layout) && layout !== EMPTY_LAYOUT;
}

/**
 * Whether a layout shows in the list: it has panels, a name, or a job.
 *
 * @param library The library.
 * @param index Which layout.
 * @return True for one in use.
 */
export function inUse(library: LayoutLibrary, index: number): boolean {
  return isLayout(library.layouts[index]) || library.names[index] !== '' ||
    library.day === index || library.night === index || library.quiet === index;
}

/**
 * The first place free for a new layout.
 *
 * @param library The library.
 * @param keep A place to leave alone, the layout open for editing, which can be blank.
 * @return Its index, or ROLE_NONE when every place is taken.
 */
export function freePlace(library: LayoutLibrary, keep: number): number {
  for (let index = 0; index < LAYOUT_COUNT; index++) {
    if (index !== keep && !inUse(library, index)) {
      return index;
    }
  }

  return ROLE_NONE;
}

/**
 * Empties a place and takes the night and Quiet Time jobs off it. The day layout stays, since the watch
 * always has one.
 *
 * @param library The library, changed in place.
 * @param index Which layout.
 */
export function removeLayout(library: LayoutLibrary, index: number): void {
  if (library.day === index) {
    return;
  }

  library.layouts[index] = EMPTY_LAYOUT;
  library.names[index] = '';
  library.night = library.night === index ? ROLE_NONE : library.night;
  library.quiet = library.quiet === index ? ROLE_NONE : library.quiet;
}
