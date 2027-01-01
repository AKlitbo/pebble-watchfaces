/**
 * Paints the Build page's watch and readout tiles with no DOM, so the specs paint them as the page does.
 *
 * A look's picture is its screen with every slot empty, shot on the emulator, so each pixel is one of the
 * colours a screenshot shows a Pebble colour as. The page reads it back into the watch's own colours, sets the
 * four slots over it with paintSlots, and turns the result back into screenshot colours, so a painted slot sits
 * on its shot with no seam.
 */

import { SHOT_COLOURS, rgbOfShot } from '../../../paf/plugins/thumbnails/masks/shot-colours';
import type { Picture } from '../../../paf/plugins/thumbnails/masks/scheme';
import { DESKTOP_COLOURS, QUIET_MARKS } from '../data/desktop-colours.g';
import { sheetFor } from '../data/fonts';
import { desktopSlots, lookPlace } from '../data/looks';
import { READOUTS, SLOT_ZONES } from '../data/slots.g';
import type { Rect } from '../data/slots.g';
import { PLUGIN_ICON, glyphPicture, paintSlots } from './paint-slots';
import type { SlotShow, SlotSources, Stencil } from './paint-slots';
import type { RuntimeLook } from '../model/look';
import { isPluginPick } from '../model/plugins';
import { pluginShow } from '../plugins/plugin-shows';
import type { PluginWords } from '../plugins/plugin-shows';
import { READOUT_NOTHING } from './readouts';
import { sampleText } from './samples';

/**
 * Each glyph icon the page can ask for, by the name settingsPage.assets serves it under, the icon's own file
 * name such as `readout-temp.png`, the plug a plugin readout draws among them.
 */
export const GLYPH_ICONS: readonly string[] = [...new Set([...READOUTS.map((_, readout) => glyphPicture(READOUTS, readout)).filter((file) => file !== null), PLUGIN_ICON])];

/**
 * An icon's shape from its pixels.
 *
 * @param rgba The icon's pixels, four bytes each, as a canvas or sharp hands them back.
 * @param width Its width.
 * @param height Its height.
 * @return The stencil, a pixel lit where the icon is more opaque than not.
 */
export function stencilOf(rgba: Uint8ClampedArray | Uint8Array, width: number, height: number): Stencil {
  const lit = new Uint8Array(width * height);

  for (let pixel = 0; pixel < lit.length; pixel++) {
    lit[pixel] = rgba[pixel * 4 + 3] >= 128 ? 1 : 0;
  }

  return { width, height, lit };
}

/**
 * What the painter reads: the settings data, the glyph sheets, and the glyph icons that have come.
 *
 * @param stencils Each icon's stencil by its served name.
 * @return The sources.
 */
export function slotSources(stencils: ReadonlyMap<string, Stencil>): SlotSources {
  return {
    colours: DESKTOP_COLOURS,
    marks: QUIET_MARKS,
    slots: SLOT_ZONES,
    readouts: READOUTS,
    sheetFor,
    glyphStencil: (file) => stencils.get(file) ?? null,
  };
}

/**
 * What each slot shows, with the page's sample reading for each of Runtime's own readouts and the phone's last
 * reading for a plugin readout.
 *
 * @param desktop The look's desktop.
 * @param shown The readout each slot shows, in slot order, Default already worked out.
 * @param words The library and the phone's readings, for a slot holding a plugin readout.
 * @return The four slots as paintSlots takes them.
 */
export function slotShows(desktop: number, shown: readonly number[], words: PluginWords): SlotShow[] {
  const form = desktopSlots(desktop).form;

  return shown.map((readout) => {
    if (isPluginPick(readout)) {
      return pluginShow(readout, words);
    }

    return { readout, text: readout === READOUT_NOTHING ? '' : sampleText(readout, form) };
  });
}

/**
 * The box a slot draws in, its name or glyph and every size its value can take together. The value's text is
 * clipped to its own box, so nothing the slot draws falls outside this one.
 *
 * @param desktop The desktop.
 * @param slot The slot, 0 to 3.
 * @return The box, in watch pixels.
 */
export function slotBox(desktop: number, slot: number): Rect {
  const zone = desktopSlots(desktop).slots[slot];
  const rects = [zone.label.rect, ...zone.tiers.map((tier) => tier.rect)];
  const x = Math.min(...rects.map((rect) => rect.x));
  const y = Math.min(...rects.map((rect) => rect.y));
  const right = Math.max(...rects.map((rect) => rect.x + rect.w));
  const bottom = Math.max(...rects.map((rect) => rect.y + rect.h));

  return { x, y, w: right - x, h: bottom - y };
}

/** Every character a slot's value can hold: a number, a unit, a condition code, or the dashes for no reading. */
const VALUE_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz%/:.-';

/**
 * The rows a font inks for some characters, against the top of its line: the highest any of their glyphs
 * starts and the lowest any ends. Only the characters a slot writes count, since a font's accents and brackets
 * reach rows its readouts never do.
 */
function inkRows(font: string, characters: string): { top: number; bottom: number } {
  const glyphs = sheetFor(font).glyphs;
  const used = [...new Set(characters)].map((character) => glyphs[character.codePointAt(0) as number]).filter((glyph) => glyph && glyph[3] > 0 && glyph[4] > 0);

  return { top: Math.min(...used.map((glyph) => glyph[2])), bottom: Math.max(...used.map((glyph) => glyph[2] + glyph[4])) };
}

/**
 * The box a readout tile shows: the slot's box cut down to the rows its names and values can ink, with the
 * 12 px glyph on the desktops that draw one. A slot's boxes run taller than its words, and the rows above and
 * below them hold the desktop's own chrome, such as a header or the line over the slots, which on a tile reads
 * as part of the readout.
 *
 * @param desktop The desktop.
 * @param slot The slot, 0 to 3.
 * @return The box, in watch pixels.
 */
export function tileBox(desktop: number, slot: number): Rect {
  const slots = desktopSlots(desktop);
  const zone = slots.slots[slot];
  const names = READOUTS.map((readout) => (slots.form === 'glyph' ? '' : readout[slots.form])).join('');
  const parts: { rect: Rect; font: string | null; characters: string }[] = [
    { rect: zone.label.rect, font: zone.label.font, characters: names },
    ...zone.tiers.map((tier) => ({ rect: tier.rect, font: tier.font, characters: VALUE_CHARS })),
  ];
  const bands = parts.map(({ rect, font, characters }) => {
    if (font === null) {
      return { top: rect.y, bottom: rect.y + rect.h };
    }

    const rows = inkRows(font, characters);

    return { top: rect.y + rows.top, bottom: rect.y + rows.bottom };
  });
  const whole = slotBox(desktop, slot);
  const top = Math.max(whole.y, Math.min(...bands.map((band) => band.top)));
  const bottom = Math.min(whole.y + whole.h, Math.max(...bands.map((band) => band.bottom)));

  return { x: whole.x, y: top, w: whole.w, h: bottom - top };
}

/**
 * A look's screen with its slots painted on.
 *
 * @param screen The look's screen with every slot empty, in the watch's colours.
 * @param look The look.
 * @param shows What each slot shows.
 * @param stencils Each glyph icon's stencil by its served name.
 * @param quiet Whether the look is shown in Quiet Time.
 * @return The painted screen, or the screen as it was when the look leaves a slot's colour unset, which the
 *   watch never does but a broken table would.
 */
export function paintLook(screen: Picture, look: Pick<RuntimeLook, 'desktop' | 'theme' | 'desktopTheme'>, shows: SlotShow[], stencils: ReadonlyMap<string, Stencil>, quiet: boolean = false): Picture {
  const place = lookPlace(look);

  try {
    return paintSlots(screen, place.desktop, place.look, shows, slotSources(stencils), quiet);
  } catch (error) {
    console.warn('settings: the slots would not paint: ' + (error as Error).message);
    return screen;
  }
}

/**
 * A box cut out of a picture.
 *
 * @param picture The picture.
 * @param box The box, inside the picture.
 * @return The box's pixels.
 */
export function cropPicture(picture: Picture, box: Rect): Picture {
  const rgb = new Uint8Array(box.w * box.h);

  for (let y = 0; y < box.h; y++) {
    const from = (box.y + y) * picture.width + box.x;

    rgb.set(picture.rgb.subarray(from, from + box.w), y * box.w);
  }

  return { width: box.w, height: box.h, rgb };
}

/**
 * Reads a shot's pixels back as the watch's colours.
 *
 * @param rgba The shot's pixels, four bytes each, as a canvas hands them back.
 * @param width Its width.
 * @param height Its height.
 * @return The picture, or null when a pixel is a colour no screenshot shows a Pebble colour as, which a canvas
 *   that changed the file's colours would give.
 */
export function screenOf(rgba: Uint8ClampedArray, width: number, height: number): Picture | null {
  const rgb = new Uint8Array(width * height);

  for (let pixel = 0; pixel < rgb.length; pixel++) {
    const colour = rgbOfShot((rgba[pixel * 4] << 16) | (rgba[pixel * 4 + 1] << 8) | rgba[pixel * 4 + 2]);

    if (colour < 0) {
      return null;
    }

    rgb[pixel] = colour;
  }

  return { width, height, rgb };
}

/**
 * A picture in the watch's colours as a screenshot shows them, for a canvas.
 *
 * @param picture The picture.
 * @return Its pixels, four bytes each.
 */
export function rgbaOf(picture: Picture): Uint8ClampedArray<ArrayBuffer> {
  const rgba = new Uint8ClampedArray(picture.width * picture.height * 4);

  picture.rgb.forEach((colour, pixel) => {
    const shot = SHOT_COLOURS[colour];

    rgba[pixel * 4] = shot >> 16;
    rgba[pixel * 4 + 1] = (shot >> 8) & 255;
    rgba[pixel * 4 + 2] = shot & 255;
    rgba[pixel * 4 + 3] = 255;
  });

  return rgba;
}
