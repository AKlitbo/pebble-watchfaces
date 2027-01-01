/**
 * The sample on the Look page's Style card. The panel pictures there are shot in the standard header font
 * and corners, so a panel set in the picked Header Font with the picked Panel Style shows what the watch
 * draws instead.
 */

import type { Row, Section } from '../../../../../../paf/plugins/settings/app/rows/page';
import type { HeaderFontSample } from '../../../../models/settings-data.models';

/** The Header Font's key. */
export const HEADER_FONT_KEY = 'APPEARANCE_HEADER_FONT';

/** The Panel Style's key. */
export const PANEL_STYLE_KEY = 'APPEARANCE_PANEL_STYLE';

/** A section's rows split between the Style card and the card after it. */
export interface StyleSplit {
  /** The Header Font and the Panel Style, the rows the sample shows. */
  style: Section;
  /** Every other row, the face's own look such as its dial or its pointer colours. */
  own: Section;
}

/**
 * A section's rows split so the Style card holds only the rows its sample shows. Each side keeps the rows in
 * the order they came, and a section with neither row puts all of them in the second card.
 *
 * @param section The section.
 * @return The Style card's rows and the rest.
 */
export function splitStyle(section: Section): StyleSplit {
  const shown = (row: Row) => row.key === HEADER_FONT_KEY || row.key === PANEL_STYLE_KEY;

  return {
    style: { ...section, rows: section.rows.filter(shown) },
    own: { ...section, rows: section.rows.filter((row) => !shown(row)) },
  };
}

/** A letter placed along the line. */
export interface PlacedGlyph {
  x: number;
  d: string;
}

/**
 * The sample words laid out in a font, each letter after the one before it. A letter the font's sample has
 * no outline for takes up no room, which only a stale settings data file could cause.
 *
 * @param font The font's letters.
 * @param text The words.
 * @return Each letter with an outline, where it starts, and how wide the line is, all in watch pixels.
 */
export function layLine(font: HeaderFontSample, text: string): { glyphs: PlacedGlyph[]; width: number } {
  const glyphs: PlacedGlyph[] = [];
  let x = 0;

  for (const char of text) {
    const glyph = font.glyphs[char];

    if (!glyph) {
      continue;
    }

    if (glyph.d) {
      glyphs.push({ x, d: glyph.d });
    }

    x += glyph.advance;
  }

  return { glyphs, width: x };
}
