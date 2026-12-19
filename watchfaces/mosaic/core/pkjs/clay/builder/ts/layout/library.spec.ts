/**
 * Specs for the layout library.
 *
 * The cases worth pinning are the ones that lose someone's work without saying anything: a store
 * that fails to read leaving blank grids, an upgrade that does not find the layout already on
 * the watch, and an assignment pointing at a layout that is not there.
 *
 * @vitest-environment jsdom
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, test, expect, beforeEach } from 'vitest';
import { freePlace, readLibrary, removeLayout, seedLibrary, writeLibrary, LAYOUT_COUNT, ROLE_NONE, THEME_DAY, THEME_UNKNOWN, THEMES } from './library';
import type { LayoutLibrary, WatchLayouts } from './library';
import { EMPTY_LAYOUT } from './wire';

/** The hidden store the library lives in, the way the config page renders it. */
function mountStore(value = ''): HTMLInputElement {
  const input = document.createElement('input');

  input.type = 'hidden';
  input.className = 'pf-hidden-store gl-library';
  input.value = value;
  document.body.appendChild(input);
  return input;
}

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

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('readLibrary', () => {
  /** With no store at all the page still has to build, so this cannot throw. */
  test('gives a full library when the page has no store', () => {
    const result = readLibrary();

    expect(result.layouts).toHaveLength(LAYOUT_COUNT);
    expect(result.day).toBe(0);
    expect(result.night).toBe(ROLE_NONE);
  });

  /** A half-written or corrupt value must not strand the user on a blank page. */
  test('repairs junk rather than throwing', () => {
    mountStore('{not json');

    const result = readLibrary();

    expect(result.layouts).toHaveLength(LAYOUT_COUNT);
    expect(result.layouts.every((layout) => layout === EMPTY_LAYOUT)).toBe(true);
  });

  /** A short library from an older shape still has to come back the right length. */
  test('pads a library that is short', () => {
    mountStore(JSON.stringify({ layouts: ['2,0,0,2,2'], day: 0, night: ROLE_NONE, quiet: ROLE_NONE }));

    const result = readLibrary();

    expect(result.layouts).toHaveLength(LAYOUT_COUNT);
    expect(result.layouts[0]).toBe('2,0,0,2,2');
    expect(result.layouts[3]).toBe(EMPTY_LAYOUT);
  });

  /** An assignment past the end would publish undefined as a layout. */
  test('clamps an assignment that names no layout', () => {
    mountStore(JSON.stringify({ layouts: [], day: 99, night: 42, quiet: ROLE_NONE }));

    const result = readLibrary();

    expect(result.day).toBe(0);
    expect(result.night).toBe(ROLE_NONE);
  });

  /** A theme past the watch's own would send a number it reads as the day's, under a blank name in the picker. */
  test('drops a name that is not text and a theme the watch does not have', () => {
    mountStore(JSON.stringify({ layouts: ['2,0,0,2,2', '3,0,0,2,2'], names: [7, '  Night at the Opera House  '], themes: [9, 2] }));

    const result = readLibrary();

    expect(result.names.slice(0, 2)).toEqual(['', 'Night at the Opera H']);
    expect(result.themes.slice(0, 2)).toEqual([THEME_UNKNOWN, 2]);
  });
});

describe('writeLibrary', () => {
  /** Clay only saves what it is told changed, so the write has to fire the event too. */
  test('writes the store and nudges Clay', () => {
    const input = mountStore();
    let changes = 0;

    input.addEventListener('change', () => { changes++; });

    const result = writeLibrary(library(['a', 'b', 'c'], { day: 1, night: 2 }));

    expect(result).toBe(true);
    expect(JSON.parse(input.value).day).toBe(1);
    expect(changes).toBe(1);
  });

  /** And it says so rather than throwing when there is nowhere to write. */
  test('reports failure when the page has no store', () => {
    const result = writeLibrary(library(['a']));

    expect(result).toBe(false);
  });
});

describe('seedLibrary', () => {
  /** A watch set up before the library has one layout and no library, and the page would open on a blank grid. */
  test('puts the layout on the watch into the first place, in its theme', () => {
    const result = seedLibrary(library([]), worn('2,0,0,2,2;3,0,2,2,1'));

    expect(result.layouts[0]).toBe('2,0,0,2,2;3,0,2,2,1');
    expect(result.themes[0]).toBe(1);
    expect(result.day).toBe(0);
  });

  /**
   * A phone that lost its settings gets the watch's layouts back but an empty library. With only the day one
   * taken on, the next save sends no night or Quiet Time layout and clears both from the watch.
   */
  test('takes on the night and Quiet Time layouts with their jobs and themes', () => {
    const result = seedLibrary(library([]), worn('2,0,0,2,2', { night: '8,0,0,2,2', nightTheme: '0', quiet: '3,0,0,2,2' }));

    expect(result.layouts.slice(0, 3)).toEqual(['2,0,0,2,2', '8,0,0,2,2', '3,0,0,2,2']);
    expect(result.themes.slice(0, 3)).toEqual([1, 0, 1]);
    expect([result.day, result.night, result.quiet]).toEqual([0, 1, 2]);
  });

  /** A cleared day layout does not mean there is nothing on the watch to lose. */
  test('takes on the night layout beside an empty day one', () => {
    const result = seedLibrary(library([]), worn(EMPTY_LAYOUT, { night: '8,0,0,2,2' }));

    expect(result.layouts.slice(0, 2)).toEqual([EMPTY_LAYOUT, '8,0,0,2,2']);
    expect([result.day, result.night]).toEqual([0, 1]);
  });

  /** But it must never overwrite a library the user has already built. */
  test('leaves a library that already has something in it', () => {
    const result = seedLibrary(library(['9,0,0,2,2']), worn('2,0,0,2,2', { night: '8,0,0,2,2' }));

    expect(result.layouts[0]).toBe('9,0,0,2,2');
    expect(result.night).toBe(ROLE_NONE);
  });

  /** Every layout was drawn in the one theme before, so an update that left them on another would change the watch. */
  test('gives a layout saved without a theme the one the watch wears', () => {
    const result = seedLibrary(library(['9,0,0,2,2', '3,0,0,2,2'], { themes: [THEME_UNKNOWN, 2, THEME_UNKNOWN, THEME_UNKNOWN, THEME_UNKNOWN] }), worn('9,0,0,2,2', { dayTheme: '3' }));

    expect(result.themes).toEqual([3, 2, 3, 3, 3]);
  });

  /** A fresh install has nothing to seed from, which is not an error. */
  test('does nothing when there is no existing layout', () => {
    const result = seedLibrary(library([]), worn(EMPTY_LAYOUT));

    expect(result.layouts[0]).toBe(EMPTY_LAYOUT);
  });
});

describe('freePlace', () => {
  /** A place with only a name or a job on it is still someone's, and a new layout there would take it over. */
  test('skips a place that has a name, a job, or is open', () => {
    const used = library(['a'], { names: ['', 'Later', '', '', ''], night: 2 });

    const result = freePlace(used, 3);

    expect(result).toBe(4);
  });

  /** With every place taken there is nowhere to put a copy, so the page has to hide Add rather than overwrite. */
  test('finds nothing when every place is taken', () => {
    const result = freePlace(library(['a', 'b', 'c', 'd', 'e']), 0);

    expect(result).toBe(ROLE_NONE);
  });
});

describe('removeLayout', () => {
  /** A job left on an emptied place would send the watch a blank layout to swap to. */
  test('takes the jobs off with the layout', () => {
    const used = library(['a', 'b'], { night: 1, quiet: 1 });

    removeLayout(used, 1);

    expect(used.layouts[1]).toBe(EMPTY_LAYOUT);
    expect([used.night, used.quiet]).toEqual([ROLE_NONE, ROLE_NONE]);
  });

  /** The watch always draws the day layout, so removing it would leave a blank screen. */
  test('leaves the day layout alone', () => {
    const used = library(['a', 'b']);

    removeLayout(used, 0);

    expect(used.layouts[0]).toBe('a');
  });
});

describe('the themes', () => {
  /** Reads one of a face's C files. */
  function source(face: string, file: string): string {
    return fs.readFileSync(path.resolve(import.meta.dirname, '../../../../../..', face, 'src/c', file), 'utf8');
  }

  /**
   * The page sends a theme by number and each face's C has its own list of them. Both compile on their own, so a
   * theme added to one and not the other would never be picked, or would draw as plain mono.
   */
  test.each(['gridlock', 'sidereel'])('the picker offers every theme %s draws', (face) => {
    const list = source(face, 'theme/theme.h').match(/THEME_MONO = 0,([\s\S]*?)THEME_COUNT/);
    const drawn = 1 + (list ? list[1] : '').split(',').filter((entry) => entry.trim() !== '').length;

    const result = THEMES.map((theme) => theme.value).sort();

    expect(result).toEqual(Array.from({ length: drawn }, (_, theme) => theme));
  });

  /** With the two markers apart, a night layout taken off would leave the watch on a theme nobody picked. */
  test.each(['gridlock', 'sidereel'])('%s knows the marker for the day theme', (face) => {
    const result = source(face, 'settings_schema.c').match(/#define LAYOUT_THEME_DAY (\d+)/);

    expect(Number(result && result[1])).toBe(THEME_DAY);
  });
});
