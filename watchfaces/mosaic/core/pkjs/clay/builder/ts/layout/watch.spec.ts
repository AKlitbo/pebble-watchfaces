// @vitest-environment jsdom
/**
 * Specs for leaving the heart rate panels out on a watch with no sensor.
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
];

describe('panelsFor', () => {
  /** The Round 2 would show these as blank tiles. Night HRV also has a row under Sleep's colours. */
  test('leaves every heart panel and its colour row out on a round watch', () => {
    const result = panelsFor(panels, 'gabbro');

    expect(result).toEqual([
      { label: 'Steps', themeRows: [{ thumb: 'Steps' }] },
      { label: 'Sleep', themeRows: [{ thumb: 'Sleep' }] },
    ]);
  });

  /** A page opened with no watch details must not strip the heart panels off a Pebble Time 2. */
  test.each(['emery', ''])('keeps every panel for "%s"', (platform) => {
    const result = panelsFor(panels, platform);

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
