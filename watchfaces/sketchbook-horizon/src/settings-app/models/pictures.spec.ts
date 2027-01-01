/**
 * Specs for the picture names.
 *
 * The page asks for every picture by a name built from a scene, a palette, and the watch, and the phone serves
 * only the files settingsPage.assets names. A name that is not a file there leaves an empty card with nothing to
 * say why, so every name is checked against the folders the appinfo serves, the way the phone finds them.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import appinfo from '../../../pebble.appinfo.json';
import { PALETTE_FILES, PICTURE_PLATFORMS, SCENE_FOLDERS, scenePicture } from './pictures';

/** The face's folder, which the appinfo's paths are read from. */
const FACE_DIR = path.resolve(import.meta.dirname, '../../..');

/** Every name the page can ask for. */
function everyName(): string[] {
  return SCENE_FOLDERS.flatMap((_folder, scene) =>
    PALETTE_FILES.flatMap((_file, palette) => PICTURE_PLATFORMS.flatMap((platform) => [false, true].map((night) => scenePicture(scene, palette, night, platform) as string)))
  );
}

/** The file the phone would serve for a name, from the folder the appinfo serves under its first part. */
function servedFile(name: string): string | null {
  const [folder, file] = name.split('/');
  const from = (appinfo.settingsPage.assets as Record<string, string>)[folder];

  return from ? path.join(FACE_DIR, from, file) : null;
}

describe('scenePicture', () => {
  /** A name with no file behind it leaves a card empty on the Look tab. */
  test('names a file the appinfo serves for every scene, palette, time of day, and watch', () => {
    const result = everyName().filter((name) => {
      const file = servedFile(name);

      return !file || !fs.existsSync(file);
    });

    expect(result).toEqual([]);
  });

  /** The night shot is the one the palette cards pair with the day, so the two must not be the same file. */
  test('names the night shot apart from the day one', () => {
    const result = [scenePicture(0, 0, false, 'emery'), scenePicture(0, 0, true, 'emery')];

    expect(result).toEqual(['ridgeline/emery_sketchbook.png', 'ridgeline/emery_sketchbook_night.png']);
  });

  /** A value past the lists, such as a scene a newer release added, asks for nothing rather than a missing file. */
  test.each([
    [11, 0, 'emery'],
    [0, 8, 'emery'],
    [0, 0, 'basalt'],
  ])('asks for nothing for scene %s, palette %s, on %s', (scene, palette, platform) => {
    const result = scenePicture(scene, palette, false, platform);

    expect(result).toBeNull();
  });
});
