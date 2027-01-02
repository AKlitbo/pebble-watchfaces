/**
 * Specs for the layout library.
 *
 * The cases worth pinning are the ones that lose someone's work without saying anything: a store
 * that fails to read leaving blank grids, an upgrade that does not find the layout already on
 * the watch, and an assignment pointing at a layout that is not there.
 *
 * Sidereel's layouts also keep a style each, and it has the Signature theme. A style lost on the way to the watch
 * would change a layout's look, and Gridlock must go on saving what it always has, with neither.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, test, expect } from 'vitest';
import { face } from '../../../../../../watchfaces/gridlock/src/settings-app/face';
import { face as sidereel } from '../../../../../../watchfaces/sidereel/src/settings-app/face';
import { parseLibrary, seedLibrary, themesFor, watchValues, LAYOUT_COUNT, ROLE_NONE, SIGNATURE, THEME_DAY, THEME_UNKNOWN, THEMES } from './layout-library';
import { THEME_COUNT, THEME_CUSTOM, THEME_SIGNATURE } from '../../models/panel-colours';
import type { LayoutLibrary, WatchLayouts } from './layout-library';
import { EMPTY_LAYOUT } from '../codec/layout-wire';

/** A library with these layouts in its first places and the rest blank, each in the theme given. */
function library(layouts: string[], parts: Partial<LayoutLibrary> = {}): LayoutLibrary {
  const places = Array.from({ length: LAYOUT_COUNT });

  return {
    layouts: places.map((_, index) => layouts[index] || EMPTY_LAYOUT),
    names: places.map(() => ''),
    themes: places.map(() => THEME_UNKNOWN),
    day: 0,
    night: ROLE_NONE,
    quiet: ROLE_NONE,
    ...parts,
  };
}

/** What the watch wears, with only a day layout unless more is given. */
function worn(day: string, parts: Partial<WatchLayouts> = {}): WatchLayouts {
  return { day: day, night: EMPTY_LAYOUT, quiet: EMPTY_LAYOUT, dayTheme: '1', nightTheme: '31', quietTheme: '31', ...parts };
}

describe('parseLibrary', () => {
  /** With nothing saved the page still has to build, so this cannot throw. */
  test('gives a full library when nothing was saved', () => {
    const result = parseLibrary(face, '');

    expect(result.layouts).toHaveLength(LAYOUT_COUNT);
    expect(result.day).toBe(0);
    expect(result.night).toBe(ROLE_NONE);
  });

  /** A half-written or corrupt value must not strand the user on a blank page. */
  test('repairs junk rather than throwing', () => {
    const result = parseLibrary(face, '{not json');

    expect(result.layouts).toHaveLength(LAYOUT_COUNT);
    expect(result.layouts.every((layout) => layout === EMPTY_LAYOUT)).toBe(true);
  });

  /** A short library from an older shape still has to come back the right length. */
  test('pads a library that is short', () => {
    const result = parseLibrary(face, JSON.stringify({ layouts: ['2,0,0,2,2'], day: 0, night: ROLE_NONE, quiet: ROLE_NONE }));

    expect(result.layouts).toHaveLength(LAYOUT_COUNT);
    expect(result.layouts[0]).toBe('2,0,0,2,2');
    expect(result.layouts[3]).toBe(EMPTY_LAYOUT);
  });

  /** An assignment past the end would publish undefined as a layout. */
  test('clamps an assignment that names no layout', () => {
    const result = parseLibrary(face, JSON.stringify({ layouts: [], day: 99, night: 42, quiet: ROLE_NONE }));

    expect(result.day).toBe(0);
    expect(result.night).toBe(ROLE_NONE);
  });

  /** A fractional assignment passed the range check and named no layout, so the save sent undefined as one. */
  test('reads a fractional assignment as none', () => {
    const result = parseLibrary(face, JSON.stringify({ layouts: ['2,0,0,2,2', '3,0,0,2,2'], day: 0.5, night: 1.5, quiet: 1.5 }));

    expect([result.day, result.night, result.quiet]).toEqual([0, ROLE_NONE, ROLE_NONE]);
  });

  /** A fractional theme passed the range check, and the watch reads a theme by its digits alone. */
  test('reads a fractional theme as never saved', () => {
    const result = parseLibrary(face, JSON.stringify({ layouts: ['2,0,0,2,2'], themes: [1.5] }));

    expect(result.themes[0]).toBe(THEME_UNKNOWN);
  });

  /** A theme past the watch's own would send a number it reads as the day's, under a blank name in the picker. */
  test('drops a name that is not text and a theme the watch does not have', () => {
    const result = parseLibrary(face, JSON.stringify({ layouts: ['2,0,0,2,2', '3,0,0,2,2'], names: [7, '  Night at the Opera House  '], themes: [9, 2] }));

    expect(result.names.slice(0, 2)).toEqual(['', 'Night at the Opera H']);
    expect(result.themes.slice(0, 2)).toEqual([THEME_UNKNOWN, 2]);
  });

  /** The picker lists three themes, and checking a saved theme against that count turned every Black on White layout into the day's theme. */
  test('keeps a Mono Light layout', () => {
    const result = parseLibrary(face, JSON.stringify({ layouts: ['2,0,0,2,2'], themes: [3] }));

    expect(result.themes[0]).toBe(3);
  });

  /** A looks list a saved library still holds would ride every save back to the phone, carrying colours no page shows. */
  test('leaves a looks list in the store behind', () => {
    const result = parseLibrary(face, JSON.stringify({ layouts: ['2,0,0,2,2'], looks: ['CA....A'] }));

    expect('looks' in result).toBe(false);
  });
});

describe('seedLibrary', () => {
  /** A watch set up before the library has one layout and no library, and the page would open on a blank grid. */
  test('puts the layout on the watch into the first place, in its theme', () => {
    const result = seedLibrary(face, library([]), worn('2,0,0,2,2;3,0,2,2,1'));

    expect(result.layouts[0]).toBe('2,0,0,2,2;3,0,2,2,1');
    expect(result.themes[0]).toBe(1);
    expect(result.day).toBe(0);
  });

  /**
   * A phone that lost its settings gets the watch's layouts back but an empty library. With only the day one
   * taken on, the next save sends no night or Quiet Time layout and clears both from the watch.
   */
  test('takes on the night and Quiet Time layouts with their jobs and themes', () => {
    const result = seedLibrary(face, library([]), worn('2,0,0,2,2', { night: '8,0,0,2,2', nightTheme: '0', quiet: '3,0,0,2,2' }));

    expect(result.layouts.slice(0, 3)).toEqual(['2,0,0,2,2', '8,0,0,2,2', '3,0,0,2,2']);
    expect(result.themes.slice(0, 3)).toEqual([1, 0, 1]);
    expect([result.day, result.night, result.quiet]).toEqual([0, 1, 2]);
  });

  /** A cleared day layout does not mean there is nothing on the watch to lose. */
  test('takes on the night layout beside an empty day one', () => {
    const result = seedLibrary(face, library([]), worn(EMPTY_LAYOUT, { night: '8,0,0,2,2' }));

    expect(result.layouts.slice(0, 2)).toEqual([EMPTY_LAYOUT, '8,0,0,2,2']);
    expect([result.day, result.night]).toEqual([0, 1]);
  });

  /** But it must never overwrite a library the user has already built. */
  test('leaves a library that already has something in it', () => {
    const result = seedLibrary(face, library(['9,0,0,2,2']), worn('2,0,0,2,2', { night: '8,0,0,2,2' }));

    expect(result.layouts[0]).toBe('9,0,0,2,2');
    expect(result.night).toBe(ROLE_NONE);
  });

  /** Every layout was drawn in the one theme before, so an update that left them on another would change the watch. */
  test('gives a layout saved without a theme the one the watch wears', () => {
    const result = seedLibrary(face, library(['9,0,0,2,2', '3,0,0,2,2'], { themes: [THEME_UNKNOWN, 2, THEME_UNKNOWN, THEME_UNKNOWN, THEME_UNKNOWN] }), worn('9,0,0,2,2', { dayTheme: '3' }));

    expect(result.themes).toEqual([3, 2, 3, 3, 3]);
  });

  /** A fresh install has nothing to seed from, which is not an error. */
  test('does nothing when there is no existing layout', () => {
    const result = seedLibrary(face, library([]), worn(EMPTY_LAYOUT));

    expect(result.layouts[0]).toBe(EMPTY_LAYOUT);
  });
});

describe('the themes', () => {
  /** Reads one of the C files both faces share. */
  function source(file: string): string {
    return fs.readFileSync(path.resolve(import.meta.dirname, '../../../c', file), 'utf8');
  }

  /** The theme names in theme.h in the order the watch numbers them, Signature last for the one face that has it. */
  function watchThemes(): string[] {
    const list = source('look/theme.h').match(/typedef enum\s*\{([\s\S]*?)THEME_COUNT/);

    const body = (list ? list[1] : '').replace(/^#.*$/gm, '').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');

    return body.match(/\bTHEME_\w+/g) ?? [];
  }

  /**
   * The page sends a theme by number and the C has its own list of them. Both compile on their own, so a
   * theme added to one and not the other would never be picked, or would draw as plain mono. Custom is the
   * one the picker leaves out, since the watch draws it as Mono.
   */
  test('the picker offers every theme the watch draws but Custom', () => {
    const themes = watchThemes();

    const result = [...THEMES, SIGNATURE].map((theme) => theme.value).sort();

    expect(themes[THEME_CUSTOM]).toBe('THEME_CUSTOM');
    expect(result).toEqual(themes.map((_, theme) => theme).filter((theme) => theme !== THEME_CUSTOM));
  });

  /** A count short of the watch's would read a saved theme it draws as the day's. */
  test('the page counts the themes the watch does, with Signature the one past them', () => {
    const result = watchThemes();

    expect(result).toHaveLength(THEME_COUNT + 1);
    expect(result[THEME_SIGNATURE]).toBe('THEME_SIGNATURE');
  });

  /** With the two markers apart, a night layout taken off would leave the watch on a theme nobody picked. */
  test('the watch knows the marker for the day theme', () => {
    const result = source('layout/layout_switch.c').match(/#define LAYOUT_THEME_DAY (\d+)/);

    expect(Number(result && result[1])).toBe(THEME_DAY);
  });
});

describe('the styles', () => {
  const FILM = 0;
  const ARCADE = 6;
  const SONAR = 9;

  /** A style dropped on the way in would put every layout back on Film the next time the page opened. */
  test('keeps the style and the Signature theme each layout was saved in', () => {
    const result = parseLibrary(sidereel, JSON.stringify({ layouts: ['2,0,0,2,2', '3,0,0,2,2'], themes: [THEME_SIGNATURE, 1], styles: [ARCADE, SONAR] }));

    expect([result.themes.slice(0, 2), result.styles]).toEqual([[THEME_SIGNATURE, 1], [ARCADE, SONAR, FILM, FILM, FILM]]);
  });

  /** A style past the watch's own would save a number it draws as Film under a picker showing nothing picked. */
  test('reads a style the face does not have as its first', () => {
    const result = parseLibrary(sidereel, JSON.stringify({ layouts: ['2,0,0,2,2', '3,0,0,2,2'], styles: [99, ARCADE] }));

    expect(result.styles).toEqual([FILM, ARCADE, FILM, FILM, FILM]);
  });

  /** Gridlock has no Signature, and a saved one would go to a watch that draws it as plain Mono. */
  test('drops Signature and every style on a face with no styles', () => {
    const result = parseLibrary(face, JSON.stringify({ layouts: ['2,0,0,2,2'], themes: [THEME_SIGNATURE], styles: [ARCADE] }));

    expect(result.themes[0]).toBe(THEME_UNKNOWN);
    expect('styles' in result).toBe(false);
  });

  /** A phone that lost its settings reads the three jobs back from the watch, and would put them all on Film. */
  test('takes on each job\'s style from the watch, the day\'s where it has none of its own', () => {
    const watch = worn('2,0,0,2,2', { night: '8,0,0,2,2', quiet: '3,0,0,2,2', dayTheme: '4', dayStyle: '6', nightStyle: '31', quietStyle: '9' });

    const result = seedLibrary(sidereel, library([]), watch);

    expect(result.styles).toEqual([ARCADE, ARCADE, SONAR, FILM, FILM]);
    expect(result.themes.slice(0, 3)).toEqual([THEME_SIGNATURE, THEME_SIGNATURE, THEME_SIGNATURE]);
  });

  /** A style sent for a job nobody gave a layout would change the watch's look on a schedule the wearer never set. */
  test('sends each job\'s style, and the day marker for a job with no layout', () => {
    const result = watchValues(library(['2,0,0,2,2', '3,0,0,2,2'], { styles: [ARCADE, SONAR, FILM, FILM, FILM], night: 1 }));

    expect([result.dayStyle, result.nightStyle, result.quietStyle]).toEqual(['6', '9', '31']);
  });

  /** Gridlock's watch has no Signature, so a chip for it there would pick a theme that draws as plain Mono. */
  test('offers Signature only on a face with styles', () => {
    const result = [themesFor(sidereel), themesFor(face)].map((themes) => themes.length);

    expect(result).toEqual([4, 3]);
  });
});
