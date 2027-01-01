/**
 * Specs for reading Runtime's part, the migration from the Clay page and the repair of the app's own library.
 *
 * A wearer coming from the Clay page has one look. It has to become Setup 1 with the Day job, with four empty
 * setups and no other job, or the watch would start switching looks on its own after the update. The look has
 * to be the one the watch draws, whatever form Clay kept it in. Once the app has saved a library, the ordinary
 * keys still decide the Day look, since they are what the watch wears, and a damaged row costs only itself.
 */

import { describe, expect, test } from 'vitest';
import { ROLE_NONE } from '../../../paf/plugins/settings/app/library/role-library';
import { runtimeModel } from './runtime-model';
import { readFace } from './read';
import { loadOpening, openFace } from '../testing/fixtures';

/** The look the 3.0.0 fixture holds, Desktop 2000 in Dark with four slots picked. */
const CLAY_LOOK = { desktop: 2, theme: 4, desktopTheme: 2, slots: [8, 3, 22, 21] };

/** A library the settings app saved, as text. */
function library(setups: ({ name: string; code: string } | null)[], day: number, night: number, quiet: number): string {
  return JSON.stringify({ v: 2, setups, day, night, quiet });
}

describe('a wearer coming from the Clay page', () => {
  /** Any other setup or job here would have the watch change its look by itself after the update. */
  test('opens with their look as Setup 1 doing the Day job, and four empty setups', () => {
    const result = openFace(loadOpening('clay-3.0.0'));

    expect(result).toEqual({
      setups: [{ name: '', look: CLAY_LOOK }, null, null, null, null],
      day: 0,
      night: ROLE_NONE,
      quiet: ROLE_NONE,
      library: [],
    });
  });

  /** Clay's page opened these blank, but the watch holds the look, so the page has to show the look. */
  test('reads wrapped values as the look the watch holds', () => {
    const result = openFace(loadOpening('clay-wrapped')).setups[0];

    expect(result).toEqual({ name: '', look: CLAY_LOOK });
  });

  /** The watch stored its default for each pick it did not offer, so showing the raw pick would show a look it never drew. */
  test('reads picks past the end of their lists as the defaults the watch stored', () => {
    const result = openFace(loadOpening('past-the-list')).setups[0];

    expect(result).toEqual({ name: '', look: { desktop: 0, theme: 0, desktopTheme: 0, slots: [0, 0, 0, 0] } });
  });

  /** A 2.x save predates the slots, so the watch shows each desktop's own readout there, which is Default. */
  test('reads a save from before the slots with every slot on Default', () => {
    const result = openFace(loadOpening('clay-2.0.1')).setups[0];

    expect(result).toEqual({ name: '', look: { desktop: 4, theme: 5, desktopTheme: 1, slots: [0, 0, 0, 0] } });
  });

  /** A fresh install has to open on the face the watch draws with nothing saved. */
  test('opens a fresh install on VS Code in Dark with every slot on Default', () => {
    const result = openFace(loadOpening('fresh')).setups[0];

    expect(result).toEqual({ name: '', look: { desktop: 0, theme: 0, desktopTheme: 0, slots: [0, 0, 0, 0] } });
  });

  /**
   * The watch reads a choice as the watch's settings loader does. A phone that read one differently would open
   * on a look the wrist never drew, and its first save would move the watch to it.
   */
  test.each<[string, unknown, number]>([
    ['text with a space, which the watch never took', '2 ', 0],
    ['a switch left on, which goes out as 1', true, 1],
    ['a bare number', 3, 3],
  ])('reads a desktop sent as %s', (_name, value, desktop) => {
    const result = openFace({ APPEARANCE_DESKTOP: value }).setups[0]?.look.desktop;

    expect(result).toBe(desktop);
  });
});

describe('the library the app saved', () => {
  /** The ordinary keys are what the watch wears, so a library out of step with them must not change the Day look. */
  test('puts the look on the ordinary keys in an out of step Day setup, keeping its name', () => {
    const values = {
      ...loadOpening('clay-3.0.0'),
      APPEARANCE_SETUPS: library([{ name: 'Work', code: '1,0,0,0,0,0,0' }, null, null, null, null], 0, -1, -1),
    };

    const result = openFace(values).setups[0];

    expect(result).toEqual({ name: 'Work', look: CLAY_LOOK });
  });

  /** A setup that already holds the watch's look takes the Day job, so nothing saved is written over. */
  test('gives the Day job to another setup that holds the look on the ordinary keys', () => {
    const values = {
      ...loadOpening('clay-3.0.0'),
      APPEARANCE_SETUPS: library(
        [
          { name: 'Night', code: '1,0,0,0,0,0,0' },
          { name: 'Office', code: '2,4,2,8,3,22,21' },
          null,
          null,
          null,
        ],
        0,
        0,
        -1
      ),
    };

    const result = openFace(values);

    expect([result.day, result.night, result.setups[0]?.look.desktop]).toEqual([1, 0, 1]);
  });

  /** With every setup full and none holding the look, the watch's Day look still has to win over a spare. */
  test('writes the Day look over the last setup with no job when all five are full', () => {
    const code = '1,0,0,0,0,0,0';
    const full = [0, 1, 2, 3, 4].map((index) => ({ name: 'Setup ' + (index + 1), code }));
    const values = { ...loadOpening('clay-3.0.0'), APPEARANCE_SETUPS: library(full, 0, 0, 1) };

    const result = readFace(values);

    expect([result.replaced, result.face.day, result.face.setups[4]]).toEqual([4, 4, { name: '', look: CLAY_LOOK }]);
  });

  /** The wearer has to be told a saved setup went, or it simply vanishes. */
  test('opens with a line naming the setup the Day look went over', () => {
    const code = '1,0,0,0,0,0,0';
    const full = Array.from({ length: 5 }, () => ({ name: '', code }));
    const values = { ...loadOpening('clay-3.0.0'), APPEARANCE_SETUPS: library(full, 0, 0, 1) };

    const result = runtimeModel().read(values, { sections: [], defaults: {}, unknown: [] }, 'emery', null).toast;

    expect(result).toEqual({ text: 'Setup 5 now holds the look on your watch, since all five setups were full.', undo: false });
  });

  /** A code the watch refuses is no setup, so the page must not show a Night look the wrist never wears. */
  test('empties a row whose code does not read, and takes its Night job off', () => {
    const result = openFace(loadOpening('app-damaged-code'));

    expect([result.setups[1], result.night]).toEqual([null, ROLE_NONE]);
  });

  /** A job on an empty row would send the watch no setup while the page showed one. */
  test('takes a Night job naming an empty row back to none', () => {
    const result = openFace(loadOpening('app-night-empty')).night;

    expect(result).toBe(ROLE_NONE);
  });

  /**
   * A phone that lost its settings still gets the Night code back from the watch. Saving an empty library
   * would send no setup and stop the Night look the watch wears.
   */
  test('brings back a Night row from the code the watch holds when the library is lost', () => {
    const values = { ...loadOpening('clay-3.0.0'), APPEARANCE_NIGHT_SETUP: '3,0,1,21,21,15,0' };

    const result = openFace(values);

    expect([result.night, result.day, result.setups[0]?.look.desktop, result.setups[1]?.look]).toEqual([0, 1, 3, CLAY_LOOK]);
  });
});
