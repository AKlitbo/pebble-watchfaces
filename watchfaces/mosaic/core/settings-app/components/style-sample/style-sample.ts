/**
 * The samples on the Look page's Style card. The panel pictures there are shot in the standard header font
 * and corners, so a line set in the picked Header Font and a panel in the picked Panel Style show what the
 * watch draws instead.
 */

import type { Row, Section } from '../../../../paf/plugins/settings/app/rows/page';
import type { HeaderFontSample } from '../../data';

/** The Header Font's key. */
export const HEADER_FONT_KEY = 'APPEARANCE_HEADER_FONT';

/** The Panel Style's key. */
export const PANEL_STYLE_KEY = 'APPEARANCE_PANEL_STYLE';

/** One run of a section's rows, and the sample that follows it, or null for the last run. */
export interface StyleRun {
  section: Section;
  sample: typeof HEADER_FONT_KEY | typeof PANEL_STYLE_KEY | null;
}

/**
 * A section's rows cut after each row that takes a sample, so the sample sits straight under its row. The
 * rows keep their order, and a section with neither row stays one run.
 *
 * @param section The section.
 * @return The runs, in order.
 */
export function styleRuns(section: Section): StyleRun[] {
  const runs: StyleRun[] = [];
  let rows: Row[] = [];

  section.rows.forEach((row) => {
    rows.push(row);

    if (row.key === HEADER_FONT_KEY || row.key === PANEL_STYLE_KEY) {
      runs.push({ section: { ...section, rows }, sample: row.key });
      rows = [];
    }
  });

  return rows.length > 0 || runs.length === 0 ? [...runs, { section: { ...section, rows }, sample: null }] : runs;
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
