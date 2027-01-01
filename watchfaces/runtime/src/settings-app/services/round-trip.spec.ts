/**
 * Specs for the round trip, what the first save after opening writes for every key of the model's the watch
 * reads.
 *
 * A wearer who opens the page and saves without touching anything has to see nothing change on the wrist.
 * So `write(read(values))` has to land on what the watch already holds, over every opening the baseline
 * recorded from the Clay page and over the settings app's own saves. Where the Clay page kept something the
 * watch never took as itself, a wrapped value or a pick past its list, the model writes what the watch holds,
 * where Clay's own page opened blank and saved "". The library the phone keeps is pinned too, since it is what
 * the next open starts from.
 */

import { describe, expect, test } from 'vitest';
import { MODEL_KEYS } from './runtime-model';
import { APP_SAVES, CLAY_OPENINGS, loadOpening, openFace, saveFace } from '../testing/fixtures';
import type { OpeningName } from '../testing/fixtures';

/** The keys of the model's the watch reads. The library is the phone's own and has its own tests. */
const WATCH_KEYS = [
  'APPEARANCE_DESKTOP',
  'APPEARANCE_THEME',
  'APPEARANCE_DESKTOP_THEME',
  'APPEARANCE_SLOT_1',
  'APPEARANCE_SLOT_2',
  'APPEARANCE_SLOT_3',
  'APPEARANCE_SLOT_4',
  'APPEARANCE_NIGHT_SETUP',
  'APPEARANCE_QUIET_SETUP',
];

/**
 * No Night or Quiet Time setup. The save sends a dash for a job with no setup, which the watch reads as no
 * setup just as it reads the "0" it starts on.
 */
const NO_ROLES = ['-', '-'];

/** The watch's defaults for the look: VS Code in Dark, Classic, and every slot on Default. */
const DEFAULT_LOOK = ['0', '0', '0', '0', '0', '0', '0'];

/** The 3.0.0 wearer's look, Desktop 2000 in Dark with Wind, Heart Rate, Distance in kilometres, and Nothing. */
const CLAY_LOOK = ['2', '4', '2', '8', '3', '22', '21'];

/** What the watch holds after each opening, key by key in the order of WATCH_KEYS. */
const HELD: Record<OpeningName, string[]> = {
  'fresh': [...DEFAULT_LOOK, ...NO_ROLES],
  'clay-3.0.0': [...CLAY_LOOK, ...NO_ROLES],
  // the same look, which the watch took when each value was first sent bare
  'clay-wrapped': [...CLAY_LOOK, ...NO_ROLES],
  // a 2.x save has no slot keys, so the watch started each slot on Default
  'clay-2.0.1': ['4', '5', '1', '0', '0', '0', '0', ...NO_ROLES],
  // every pick past its list was stored as its default when the watch first got it
  'past-the-list': [...DEFAULT_LOOK, ...NO_ROLES],
  'weather-plugin': [...DEFAULT_LOOK, ...NO_ROLES],
  'app-five-full': [...CLAY_LOOK, '3,0,1,21,21,15,0', '0,5,0,0,0,0,0'],
  // the Night job named an empty row and the phone had sent no code for it
  'app-night-empty': [...CLAY_LOOK, ...NO_ROLES],
  // the watch refused the damaged code as no setup, which the dash says too
  'app-damaged-code': [...CLAY_LOOK, ...NO_ROLES],
};

/** The keys of the model's the watch reads, as one save writes them after the page opened on an opening. */
function firstSave(name: OpeningName): string[] {
  const values = saveFace(openFace(loadOpening(name)));

  return WATCH_KEYS.map((key) => String(values[key]));
}

describe('the first save after opening', () => {
  /** A key that lands on something else is a change on the wrist the wearer never made. */
  test.each([...CLAY_OPENINGS, ...APP_SAVES])('writes what the watch holds after %s', (name) => {
    const result = firstSave(name);

    expect(result).toEqual(HELD[name]);
  });

  /** The settings app's own save has to come back as itself, library and all, or every open would rewrite it. */
  test('writes the settings app own save back as it was', () => {
    const opening = loadOpening('app-five-full');
    const face = openFace(opening);

    const result = saveFace(face);

    expect(result).toEqual(Object.fromEntries(MODEL_KEYS.map((key) => [key, opening[key]])));
  });
});

describe('a second open', () => {
  /** A part that read back differently after its first save would move the Day job or rename a setup on its own. */
  test.each([...CLAY_OPENINGS, ...APP_SAVES])('after %s reads the part the first one read', (name) => {
    const first = openFace(loadOpening(name));
    const saved = saveFace(first);

    const result = openFace(saved);

    expect(result).toEqual(first);
  });
});
