// @vitest-environment jsdom
/**
 * Specs for leaving out the panels a watch can't show.
 *
 * Both ways of getting this wrong are quiet. A panel left in shows a blank tile on a Round 2, and a
 * panel taken out on a guess goes missing from a Pebble Time 2 that can show it.
 */

import { afterEach, describe, expect, test } from 'vitest';
import { panelsFor, watchPlatform } from './watch';

const panels = [
  { label: 'Steps', themeRows: [{ thumb: 'Steps' }] },
  { label: 'Sleep', themeRows: [{ thumb: 'Sleep' }, { thumb: 'Night HRV' }] },
  { label: 'Heart Rate' },
  { label: 'Night HRV' },
  { label: 'Digital Clock', themeRows: [{ thumb: 'Time + Date' }, { thumb: 'Stacked Clock' }] },
  { label: 'Stacked Clock' },
];

describe('panelsFor', () => {
  /** The Round 2 would show these as blank tiles. Night HRV also has a row under Sleep's colours. */
  test('leaves every heart panel and its colour row out on a round watch', () => {
    const result = panelsFor(panels, 'gabbro');

    expect(result).toEqual([
      { label: 'Steps', themeRows: [{ thumb: 'Steps' }] },
      { label: 'Sleep', themeRows: [{ thumb: 'Sleep' }] },
      { label: 'Digital Clock', themeRows: [{ thumb: 'Time + Date' }, { thumb: 'Stacked Clock' }] },
      { label: 'Stacked Clock' },
    ]);
  });

  /** A Pebble Time 2 has no drawing for the Stacked Clock, so placing it there would leave a hole in the grid. */
  test('leaves the round clock and its colour row out on a Pebble Time 2', () => {
    const result = panelsFor(panels, 'emery');

    expect(result).toEqual([
      ...panels.slice(0, 4),
      { label: 'Digital Clock', themeRows: [{ thumb: 'Time + Date' }] },
    ]);
  });

  /** Now Playing has a header on a round watch alone, and without this its switch would be missing there. */
  test.each([['gabbro', false], ['emery', true]])('sets the header switch of a round header on %s', (platform, expected) => {
    const music = [{ label: 'Now Playing', themeRows: [{ thumb: 'Now Playing', alwaysHeaderless: true, roundHeader: true }] }];

    const result = panelsFor(music, platform);

    expect(result[0].themeRows[0].alwaysHeaderless).toBe(expected);
  });

  /** A page opened with no watch details must not strip a panel off a watch that can show it. */
  test('keeps every panel for an unknown watch', () => {
    const result = panelsFor(panels, '');

    expect(result).toEqual(panels);
  });
});

describe('watchPlatform', () => {
  const page = window as { clayMeta?: unknown };

  afterEach(() => {
    delete page.clayMeta;
  });

  /** The page opens with no watch connected too, and a throw here would leave the builder blank. */
  test.each([[undefined, ''], [{ activeWatchInfo: null }, ''], [{ activeWatchInfo: { platform: 'gabbro' } }, 'gabbro']])(
    'reads %j as "%s"',
    (meta, expected) => {
      page.clayMeta = meta;

      const result = watchPlatform();

      expect(result).toBe(expected);
    }
  );
});
