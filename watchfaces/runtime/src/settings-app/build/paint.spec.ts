/**
 * Specs for painting the Build page's watch.
 *
 * The page sets each slot over the look's empty screen with the glyph icons and the glyph sheets, and with its
 * own sample readings. Each look's card is a shot of the watch on its default readouts with the dev fixture's
 * readings, which the samples share, so the page's watch on Default has to give back the card's pixels in
 * every slot box, its glyph included. A sample written in the wrong form, a glyph icon missed, or a slot box
 * cut short would all show there, and on the wrist the user would see the difference.
 *
 * A readout tile is cut to the rows the slot's fonts can ink, so the desktop's chrome over and under a slot
 * stays off the tile. Cut too tight, it would drop part of a word, so every readout has to paint inside it.
 *
 * The page reads a shot back off a canvas, so a canvas that changed a colour has to be turned away rather than
 * painted over as some other colour.
 */

import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, test } from 'vitest';
import { readPicture } from '../../../paf/plugins/thumbnails/masks/shots.ts';
import { DESKTOP_THEMES, DESKTOPS, VSCODE_THEMES } from '../data/desktop-colours.g';
import data from '../data/settings-data.g';
import { READOUTS, SLOT_ZONES } from '../data/slots.g';
import { GLYPH_ICONS, paintLook, screenOf, slotBox, slotShows, stencilOf, tileBox } from './paint';
import type { Stencil } from './paint-slots';
import { READOUT_NOTHING } from './readouts';
import { NO_PLUGINS } from '../plugins/plugin-shows';

/** The face's root, where the pictures are read from. */
const ROOT = path.resolve(import.meta.dirname, '../../..');

/** Every look, by its picture's file name, with the look a setup holds for it. */
const LOOKS = DESKTOPS.flatMap((_, desktop) =>
  (desktop === 0 ? VSCODE_THEMES : DESKTOP_THEMES).map((__, look) => ({
    stem: data.looks[desktop][look],
    look: { desktop, theme: desktop === 0 ? look : 0, desktopTheme: desktop === 0 ? 0 : look },
  }))
);

/** Every glyph icon's stencil by the name the page serves it under. */
async function readStencils(): Promise<Map<string, Stencil>> {
  const stencils = new Map<string, Stencil>();

  for (const name of GLYPH_ICONS) {
    const { data: rgba, info } = await sharp(path.join(ROOT, 'resources/icons', name)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

    stencils.set(name, stencilOf(rgba, info.width, info.height));
  }

  return stencils;
}

describe('paintLook', () => {
  /** The page's watch on Default is the card the Look page shows, so a slot painted a pixel off reads as a different watch. */
  test.each(LOOKS)("paints $stem's default readouts as the card shows them", async ({ stem, look }) => {
    const stencils = await readStencils();
    const screen = await readPicture(path.join(ROOT, 'resources/settings/watch', stem + '.png'));
    const card = await readPicture(path.join(ROOT, 'resources/settings/cards', stem + '.png'));
    const painted = paintLook(screen, look, slotShows(look.desktop, SLOT_ZONES[look.desktop].defaults, NO_PLUGINS), stencils);
    let differing = 0;

    [0, 1, 2, 3].forEach((slot) => {
      const box = slotBox(look.desktop, slot);

      for (let y = box.y; y < box.y + box.h; y++) {
        for (let x = box.x; x < box.x + box.w; x++) {
          differing += painted.rgb[y * screen.width + x] === card.rgb[y * screen.width + x] ? 0 : 1;
        }
      }
    });

    const result = differing;

    expect(result).toBe(0);
  });
});

/** Each desktop with its slots, for the tile specs. */
const DESKTOP_SLOTS = DESKTOPS.flatMap((name, desktop) => [0, 1, 2, 3].map((slot) => ({ name, desktop, slot })));

describe('tileBox', () => {
  /** A tile cut tighter than the words would clip a reading the slot shows on the watch. */
  test.each(DESKTOP_SLOTS)('holds every readout $name draws in slot $slot', async ({ desktop, slot }) => {
    const stencils = await readStencils();
    const look = { desktop, theme: 0, desktopTheme: 0 };
    const screen = await readPicture(path.join(ROOT, 'resources/settings/watch', data.looks[desktop][0] + '.png'));
    const box = tileBox(desktop, slot);
    const outside: string[] = [];

    READOUTS.forEach((_, readout) => {
      const shown = [0, 1, 2, 3].map((each) => (each === slot ? readout : READOUT_NOTHING));
      const painted = paintLook(screen, look, slotShows(desktop, shown, NO_PLUGINS), stencils);

      painted.rgb.forEach((colour, pixel) => {
        const x = pixel % screen.width;
        const y = Math.floor(pixel / screen.width);

        if (colour !== screen.rgb[pixel] && (x < box.x || x >= box.x + box.w || y < box.y || y >= box.y + box.h)) {
          outside.push(readout + '@' + x + ',' + y);
        }
      });
    });

    const result = outside.slice(0, 5);

    expect(result).toEqual([]);
  });

  /**
   * The rows over and under a slot's words hold the desktop's chrome, such as DOS Norton Commander's Info header
   * and the line under Desktop 95's command, which a tile showed as part of the readout.
   */
  test("leaves DOS Norton Commander's Info header off slot 1", () => {
    const result = [slotBox(3, 0).y, tileBox(3, 0).y > slotBox(3, 0).y];

    expect(result).toEqual([87, true]);
  });
});

describe('screenOf', () => {
  /** A canvas that shifted a colour would otherwise be painted over as the wrong one, so the page shows the plain screen instead. */
  test('refuses a pixel no watch screenshot shows', () => {
    const rgba = new Uint8ClampedArray([0, 0, 0, 255, 1, 2, 3, 255]);

    const result = screenOf(rgba, 2, 1);

    expect(result).toBeNull();
  });
});
