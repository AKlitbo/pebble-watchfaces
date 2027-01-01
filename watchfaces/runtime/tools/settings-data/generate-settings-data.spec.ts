/**
 * Specs for the settings data generator.
 *
 * The colour table, the slot table, the settings data, and the cards are all committed, so the stale checks
 * make them again and compare, which stops a change to the desktop C reaching the watch while the page still
 * draws the old colours or boxes. The cards are compared by their pixels, since the encoder can write the same
 * picture in different bytes on another machine. The Build watch shots and the firmware fonts come from
 * outside the repo, so their checks hold each file to the looks and fonts the C names, and the firmware fonts
 * are cut again only when FIRMWARE_FONTS names a PebbleOS checkout. Past those, what is worth pinning is how a
 * colour byte and the theme count are read.
 *
 * The tables build the face's C with the computer's C compiler, with flags only the GNU linker takes, so the
 * stale checks run on Linux, in WSL and in CI, and skip elsewhere.
 */
import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, test } from 'vitest';
import { rgbaOf } from '../../paf/plugins/thumbnails/pack-thumbnails.ts';
import { FACE_FONTS } from '../glyphs/cut-glyphs.ts';
import { themeCount } from './desktops.ts';
import {
  CARDS_DIR,
  COLOURS_FILE,
  DATA_FILE,
  SLOTS_FILE,
  SYSTEM_GLYPHS_FILE,
  WALK_FILE,
  WATCH_DIR,
  generate,
  rgbOf,
  samePicture,
  systemGlyphsText,
} from './generate-settings-data.ts';
import type { Generated } from './generate-settings-data.ts';

/** Long enough for a slow machine to compile the desktop C and cut every card, which takes a few seconds. */
const BUILD_TIMEOUT_MS = 60000;

/** The face's root. */
const ROOT = path.resolve(import.meta.dirname, '../..');

/** The files a picture folder holds. */
function filesIn(dir: string): string[] {
  return fs.readdirSync(path.join(ROOT, dir)).map((name) => `${dir}/${name}`).sort();
}

describe.skipIf(process.platform !== 'linux')('stale check', () => {
  let generated: Generated;

  beforeAll(async () => {
    generated = await generate();
  }, BUILD_TIMEOUT_MS);

  /** A colour changed in the C without gen:settings-data would leave the page painting the colour from before. */
  test('desktop-colours.g.ts is not stale', () => {
    const result = generated.colours;

    expect(result).toBe(fs.readFileSync(COLOURS_FILE, 'utf8'));
  });

  /** A slot box moved in desktop.c without the gen would leave the page setting the words where they used to be. */
  test('slots.g.ts is not stale', () => {
    const result = generated.slots;

    expect(result).toBe(fs.readFileSync(SLOTS_FILE, 'utf8'));
  });

  /** A look added without the gen would leave the page asking for a picture nothing serves. */
  test('settings-data.g.ts is not stale', () => {
    const result = generated.data;

    expect(result).toBe(fs.readFileSync(DATA_FILE, 'utf8'));
  });

  /** A retaken preview without the gen would leave its card showing the face from before. */
  test('every card matches its preview', async () => {
    const stale: string[] = [];

    for (const card of generated.cards) {
      if (!(await samePicture(card))) {
        stale.push(card.file);
      }
    }

    expect(stale).toEqual([]);
  });

  /** A card left behind for a look that has gone would be carried in the phone code for nothing. */
  test('the card folder holds only the cards the gen makes', () => {
    const result = filesIn(CARDS_DIR);

    expect(result).toEqual(generated.cards.map((card) => card.file).sort());
  });

  /** A look with no Build watch picture would show a blank watch, and one left over would ride along for nothing. */
  test('the watch folder holds one picture for each look', () => {
    const result = filesIn(WATCH_DIR);

    expect(result).toEqual(generated.looks.flat().map((look) => `${WATCH_DIR}/${look.stem}.png`).sort());
  });

  /** A Build watch picture shot at another size would put every slot in the wrong place. */
  test('every watch picture is the size of the screen', async () => {
    const sizes = new Set<string>();

    for (const file of filesIn(WATCH_DIR)) {
      const pixels = await rgbaOf(fs.readFileSync(path.join(ROOT, file)));

      sizes.add(`${pixels.width}x${pixels.height}`);
    }

    expect([...sizes]).toEqual(['200x228']);
  });

  /**
   * A walk that misses a look leaves it with no shot to take, and one in another order would read wrongly to
   * anyone checking the shots by hand.
   */
  test('the shot walk shows every look in order', () => {
    const walk = JSON.parse(fs.readFileSync(path.join(ROOT, WALK_FILE), 'utf8'));
    const steps = walk.walks[walk.walk].steps.map((step: { settings: Record<string, number> }) => [step.settings.APPEARANCE_DESKTOP, step.settings.APPEARANCE_THEME, step.settings.APPEARANCE_DESKTOP_THEME]);

    const result = generated.looks.flat().map((look) => [look.desktop, look.theme, look.desktopTheme]);

    expect(steps).toEqual(result);
  });

  /** A font a slot is set in that the glyph cut leaves out would have the page drawing a box for every letter. */
  test('the glyph cut takes every face font a slot is set in and no other', () => {
    const result = [...FACE_FONTS].sort();

    expect(result).toEqual(generated.fonts.face);
  });

  /** A firmware font the slots take up without a sheet would leave Desktop 2000's words undrawn. */
  test('system-glyphs.g.ts holds every firmware font a slot is set in and no other', () => {
    const text = fs.readFileSync(SYSTEM_GLYPHS_FILE, 'utf8');

    const result = [...text.matchAll(/^ {2}(\w+): \{$/gm)].map((match) => match[1]).sort();

    expect(result).toEqual(generated.fonts.firmware);
  });

  /** PebbleOS redrawing a Gothic glyph would leave Desktop 2000's words a pixel off until the sheet is cut again. */
  test.skipIf(!process.env.FIRMWARE_FONTS)('system-glyphs.g.ts matches the firmware fonts', () => {
    const result = systemGlyphsText(process.env.FIRMWARE_FONTS as string, generated.fonts.firmware);

    expect(result).toBe(fs.readFileSync(SYSTEM_GLYPHS_FILE, 'utf8'));
  });
});

describe('rgbOf', () => {
  /** Each two bit channel stands for a quarter step, so a wrong shift would swap red and blue in every colour. */
  test('reads a GColor8 byte as its 0xRRGGBB colour', () => {
    const result = [0b11000000, 0b11110000, 0b11000011, 0b11111001].map(rgbOf);

    expect(result).toEqual([0x000000, 0xff0000, 0x0000ff, 0xffaa55]);
  });

  /** A role a look leaves unset is GColorClear, which painted as black would draw a box where the watch draws nothing. */
  test('reads a byte with no alpha as see-through', () => {
    const result = rgbOf(0b00111111);

    expect(result).toBeNull();
  });
});

describe('themeCount', () => {
  /** The first argument is an offsetof with a comma of its own, so the count is the last number and not the second. */
  test('reads the count past an offsetof', () => {
    const result = themeCount('    KNOWN_THEME(offsetof(VscodeSettings, theme), 7),\n');

    expect(result).toBe(7);
  });

  /** The watch names the count by the setup code's theme limit, so a count read only as a number would stop the generator. */
  test('reads a count named by a define in a header', () => {
    const result = themeCount('    KNOWN_THEME(offsetof(VscodeSettings, theme), LOOK_CODE_THEMES),\n', ['#define LOOK_CODE_THEMES         7   ///< the VS Code themes\n']);

    expect(result).toBe(7);
  });
});
