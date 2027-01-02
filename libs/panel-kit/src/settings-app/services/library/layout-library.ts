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

import { EMPTY_LAYOUT } from '../codec/layout-wire';
import { THEME_COUNT, THEME_SIGNATURE } from '../../models/panel-colours';
import type { FaceSetup } from '../../models/face.models';
import { ROLE_NONE, cleanName as cleanEntryName, readRoles } from '../../../../paf/plugins/settings/app/library/role-library';
import type { Noun, Role } from '../../../../paf/plugins/settings/app/library/role-library';

export { ROLE_NONE };

/** What panel-kit calls an entry of its library. */
export const LAYOUT_NOUN: Noun = { one: 'Layout', many: 'Layouts' };

/** How many layouts the library holds. Some get used. The rest are somewhere to keep a design. */
export const LAYOUT_COUNT = 5;

/** The longest name a layout can have, so a save always fits the watch's inbox. */
export const NAME_MAX = 20;

/** A layout whose theme was never saved, which is every one from before a layout had its own. */
export const THEME_UNKNOWN = -1;

/**
 * What the watch is told when a job has no layout to take a theme from. The watch then keeps the day's, and
 * it knows the same number as LAYOUT_THEME_DAY in layout_switch.c.
 */
export const THEME_DAY = 31;

/** The same for a style, which the watch keeps as the day's. It knows the number as REEL_STYLE_DAY in reel_style.h. */
export const STYLE_DAY = 31;

/**
 * The themes in the order the picker shows them. The values line up with theme.h on the watch. The old Custom
 * theme is left out, since the watch draws it as Mono Dark.
 */
export const THEMES = [
  { value: 0, name: 'Mono Dark' },
  { value: 3, name: 'Mono Light' },
  { value: 1, name: 'Vibrant' },
];

/** The theme a face with styles adds, in the colours of whichever style the layout has. */
export const SIGNATURE = { value: THEME_SIGNATURE, name: 'Signature' };

/**
 * The themes the picker offers. Only a face with styles has Signature.
 *
 * @param face The face, for its styles.
 * @return The themes, in order.
 */
export function themesFor(face: Pick<FaceSetup, 'styles'>): { value: number; name: string }[] {
  return face.styles ? [...THEMES, SIGNATURE] : THEMES;
}

/** A job a layout can be assigned to. Day always has one. The others can be left unassigned. */
export type LayoutRole = Role;

/** The library as it sits in the hidden store. */
export interface LayoutLibrary {
  /** One wire string per layout, always LAYOUT_COUNT long. */
  layouts: string[];
  /** What the wearer called each one, or empty for a plain number. */
  names: string[];
  /** The theme each one is drawn in, or THEME_UNKNOWN. */
  themes: number[];
  /**
   * The style each one is drawn in. Left out while every layout is in the face's first style, and always for a
   * face with no styles.
   */
  styles?: number[];
  /** Which layout the watch shows by day. */
  day: number;
  /** And after dark, or ROLE_NONE to stay on the day one all night. */
  night: number;
  /** And while Quiet Time is on, or ROLE_NONE to leave the hour to decide. */
  quiet: number;
}

/** A saved number the watch has, or the fallback. A fractional one is not, since the watch reads digits alone. */
function numberOr(value: unknown, count: number, fallback: number): number {
  const number = typeof value === 'number' ? value : parseInt(String(value), 10);

  return Number.isInteger(number) && number >= 0 && number < count ? number : fallback;
}

/** A theme the face's watch has, or the fallback. Only a face with styles has Signature, the number after the rest. */
function themeOr(face: Styled, value: unknown, fallback: number): number {
  return numberOr(value, face.styles ? THEME_SIGNATURE + 1 : THEME_COUNT, fallback);
}

/** A style the face has, or its first. */
function styleOr(face: Styled, value: unknown, fallback = 0): number {
  return numberOr(value, face.styles ? face.styles.list.length : 1, fallback);
}

/** The part of a face its library reads by. */
type Styled = Pick<FaceSetup, 'styles'>;

/**
 * A typed name as the library keeps it, with no space at either end and cut to the limit.
 *
 * @param name What the wearer typed.
 * @return The name to keep, empty for a blank one.
 */
export function cleanName(name: string): string {
  return cleanEntryName(name, NAME_MAX);
}

/**
 * Reads the library from the text its store holds, repairing anything missing.
 *
 * A first run, a store the user has never saved, and a corrupt value all land here, so this never
 * throws and always returns something with LAYOUT_COUNT entries. Only the fields here are read, so
 * anything else the store holds is left out of the next save.
 *
 * @param face The face, for its styles and whether it has Signature.
 * @param text The store's value, or an empty string for none.
 * @return The library, with blank layouts and the default jobs where nothing usable was saved.
 */
export function parseLibrary(face: Styled, text: string): LayoutLibrary {
  let raw: Partial<LayoutLibrary>;

  try {
    raw = JSON.parse(text || '') || {};
  } catch (error) {
    raw = {};
  }

  const layouts: string[] = [];
  const names: string[] = [];
  const themes: number[] = [];
  const styles: number[] = [];

  for (let i = 0; i < LAYOUT_COUNT; i++) {
    const value = raw.layouts && raw.layouts[i];
    const name = raw.names && raw.names[i];

    layouts.push(typeof value === 'string' && value ? value : EMPTY_LAYOUT);
    names.push(typeof name === 'string' ? cleanName(name) : '');
    themes.push(themeOr(face, raw.themes && raw.themes[i], THEME_UNKNOWN));
    styles.push(styleOr(face, raw.styles && raw.styles[i]));
  }

  return {
    layouts: layouts,
    names: names,
    themes: themes,
    ...stylesPart(styles),
    ...readRoles(raw, LAYOUT_COUNT),
  };
}

/** The styles as the library keeps them, which is not at all while every layout is in the first one. */
function stylesPart(styles: number[]): Pick<LayoutLibrary, 'styles'> {
  return styles.some((style) => style !== 0) ? { styles } : {};
}

/** What the watch wears, as the page's stores held it when the page opened. */
export interface WatchLayouts {
  day: string;
  night: string;
  quiet: string;
  dayTheme: unknown;
  nightTheme: unknown;
  quietTheme: unknown;
  /** The same three jobs' styles, for a face with styles. */
  dayStyle?: unknown;
  nightStyle?: unknown;
  quietStyle?: unknown;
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
 * @param face The face, for its styles and whether it has Signature.
 * @param library The library as it was read. It is not changed.
 * @param watch What the watch wears.
 * @return The library to show.
 */
export function seedLibrary(face: Styled, library: LayoutLibrary, watch: WatchLayouts): LayoutLibrary {
  const dayTheme = themeOr(face, watch.dayTheme, 0);
  const dayStyle = styleOr(face, watch.dayStyle);
  const styles = library.layouts.map((_, index) => library.styles?.[index] ?? 0);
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

    const add = function (layout: string, theme: number, style: number): number {
      seeded.layouts[next] = layout;
      seeded.themes[next] = theme;
      styles[next] = style;

      return next++;
    };

    seeded.day = add(isLayout(watch.day) ? watch.day : EMPTY_LAYOUT, dayTheme, dayStyle);

    if (isLayout(watch.night)) {
      seeded.night = add(watch.night, themeOr(face, watch.nightTheme, dayTheme), styleOr(face, watch.nightStyle, dayStyle));
    }

    if (isLayout(watch.quiet)) {
      seeded.quiet = add(watch.quiet, themeOr(face, watch.quietTheme, dayTheme), styleOr(face, watch.quietStyle, dayStyle));
    }
  }

  seeded.themes = seeded.themes.map((theme) => (theme === THEME_UNKNOWN ? dayTheme : theme));

  return { ...seeded, ...stylesPart(styles) };
}

/**
 * What the watch is sent for its three jobs: each job's layout, the empty layout for a job with none, and
 * each job's theme and style, THEME_DAY and STYLE_DAY for a job with none so the watch keeps the day's. The day's
 * theme is sent as the theme the watch wears.
 *
 * @param library The library.
 * @return The nine values, as the stores hold them. A face with no styles has no store for the last three.
 */
export function watchValues(library: LayoutLibrary): Record<keyof WatchLayouts, string> {
  const assigned = function (index: number): string {
    return index === ROLE_NONE ? EMPTY_LAYOUT : library.layouts[index] || EMPTY_LAYOUT;
  };
  const themeFor = function (index: number): string {
    return String(index === ROLE_NONE ? THEME_DAY : library.themes[index]);
  };
  const styleFor = function (index: number): string {
    return String(index === ROLE_NONE ? STYLE_DAY : (library.styles?.[index] ?? 0));
  };

  return {
    day: library.layouts[library.day] || EMPTY_LAYOUT,
    night: assigned(library.night),
    quiet: assigned(library.quiet),
    dayTheme: String(library.themes[library.day]),
    nightTheme: themeFor(library.night),
    quietTheme: themeFor(library.quiet),
    dayStyle: styleFor(library.day),
    nightStyle: styleFor(library.night),
    quietStyle: styleFor(library.quiet),
  };
}

/** Whether a store holds a layout with something on it. */
function isLayout(layout: string): boolean {
  return Boolean(layout) && layout !== EMPTY_LAYOUT;
}
