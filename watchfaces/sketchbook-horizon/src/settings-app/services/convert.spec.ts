/**
 * Specs for turning the Clay page's palettes into setups.
 *
 * The watch folds a Night or Quiet Time Palette into its looks until the first save, choosing between them the way
 * 1.2.1 did, with Quiet Time first. The setups the page opens on have to wear exactly that at every hour, since the
 * first save sends their codes and the watch stops folding. So what is worth pinning is which setup each palette
 * lands in, and the cases where two palettes match and share one.
 */

import { describe, expect, test } from 'vitest';
import { ROLE_NONE } from '../../../paf/plugins/settings/app/library/role-library';
import { clayLibrary, readSwitch } from './convert';
import { DEFAULT_LOOK } from '../models/horizon-look';

/** The day look the specs fold over: Skyline in Daybreak. */
const DAY = { ...DEFAULT_LOOK, scene: 2, palette: 1 };

/** A Clay save on Day / Night / Quiet with the given palettes, each null for its Use row off. */
function clay(night: number | null, quiet: number | null): Record<string, unknown> {
  return {
    APPEARANCE_PALETTE_MODE: '2',
    APPEARANCE_NIGHT_PALETTE_ON: night !== null,
    APPEARANCE_NIGHT_PALETTE: String(night ?? 0),
    APPEARANCE_QUIET_PALETTE_ON: quiet !== null,
    APPEARANCE_QUIET_PALETTE: String(quiet ?? 0),
  };
}

/** The library's rows as codes and its three jobs. */
function rowsOf(text: string | null): { codes: (string | null)[]; day: number; night: number; quiet: number } | null {
  if (text === null) {
    return null;
  }

  const library = JSON.parse(text);

  return { codes: library.setups.map((row: { code: string } | null) => (row ? row.code : null)), day: library.day, night: library.night, quiet: library.quiet };
}

describe('clayLibrary', () => {
  /** A Night Palette is the day look on another palette, worn at night, and nothing else changes. */
  test('makes a Night Palette Setup 2 with the Night job', () => {
    const result = rowsOf(clayLibrary(clay(3, null), DAY));

    expect(result).toEqual({ codes: ['2,1,0,0,1,2,3,0', '2,3,0,0,1,2,3,0', null, null, null], day: 0, night: 1, quiet: ROLE_NONE });
  });

  /** Both palettes on and apart make a setup each, with Quiet Time in the third. */
  test('makes a third setup for a Quiet Time Palette of its own', () => {
    const result = rowsOf(clayLibrary(clay(3, 5), DAY));

    expect(result).toEqual({ codes: ['2,1,0,0,1,2,3,0', '2,3,0,0,1,2,3,0', '2,5,0,0,1,2,3,0', null, null], day: 0, night: 1, quiet: 2 });
  });

  /** Only a Quiet Time Palette takes Setup 2, so the setups have no gap in them. */
  test('puts a Quiet Time Palette alone in Setup 2', () => {
    const result = rowsOf(clayLibrary(clay(null, 6), DAY));

    expect(result).toEqual({ codes: ['2,1,0,0,1,2,3,0', '2,6,0,0,1,2,3,0', null, null, null], day: 0, night: ROLE_NONE, quiet: 1 });
  });

  /** Two palettes alike would make two copies of one look, so Quiet Time shares the Night setup. */
  test('shares the Night setup for a Quiet Time Palette on the same palette', () => {
    const result = rowsOf(clayLibrary(clay(4, 4), DAY))?.quiet;

    expect(result).toBe(1);
  });

  /** A Night Palette on the day's own palette swaps nothing, so it makes no setup and no job. */
  test('makes nothing for palettes on the day palette', () => {
    const result = clayLibrary(clay(1, 1), DAY);

    expect(result).toBeNull();
  });

  /**
   * On 1.2.1 a Quiet Time Palette on the day palette still won over the Night Palette at night. Without a job it
   * would hand the night during Quiet Time to the Night setup, so it takes the Day setup's job.
   */
  test('gives Quiet Time to the Day setup when its palette is the day one and a Night setup is made', () => {
    const result = rowsOf(clayLibrary(clay(3, 1), DAY))?.quiet;

    expect(result).toBe(0);
  });

  /** Fixed and Shuffle never swapped a palette, whatever the Use rows still said, so neither makes a setup. */
  test.each(['0', '1'])('makes nothing in Palette Mode %s', (mode) => {
    const result = clayLibrary({ ...clay(3, 5), APPEARANCE_PALETTE_MODE: mode }, DAY);

    expect(result).toBeNull();
  });
});

describe('readSwitch', () => {
  /** Clay kept a switch as a boolean, wrapped or not, and a value sent on comes back as a number. */
  test.each([
    [true, true],
    [{ value: true }, true],
    ['true', true],
    [1, true],
    [false, false],
    [0, false],
    ['on', false],
  ])('reads %j as %s', (value, on) => {
    const result = readSwitch({ KEY: value }, 'KEY', false);

    expect(result).toBe(on);
  });
});
