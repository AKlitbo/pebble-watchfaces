/**
 * The glyph sheet for each font a slot is set in, so the page draws a slot's words with the watch's own pixels.
 *
 * The face's own fonts come from glyphs.g.ts, which npm run gen:glyphs cuts from the build. Desktop 2000
 * sets its slots in the firmware's Gothic, which the build does not hold, so those come from
 * system-glyphs.g.ts beside this file, cut from PebbleOS's own fonts by the settings data generator.
 */

import type { GlyphSheet } from '../glyphs/sheet';
import { GLYPHS } from '../glyphs.g';
import { GLYPHS as SYSTEM_GLYPHS } from './system-glyphs.g';

/** Every sheet, by the font's name in slots.g.ts. */
const SHEETS: Record<string, GlyphSheet> = { ...GLYPHS, ...SYSTEM_GLYPHS };

/**
 * The glyph sheet for a font.
 *
 * @param font A font's name as slots.g.ts gives it, such as `FONT_VT_20` or `GOTHIC_14`.
 * @return Its sheet. A font no sheet holds throws, since a spec holds a sheet for every font slots.g.ts names.
 */
export function sheetFor(font: string): GlyphSheet {
  const sheet = SHEETS[font];

  if (!sheet) {
    throw new Error(`no glyph sheet holds ${font}`);
  }

  return sheet;
}
