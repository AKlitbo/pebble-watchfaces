/**
 * Specs for the Style card's samples.
 *
 * The card's rows are cut into runs so each sample sits under its own row. A cut that drops or reorders a row
 * loses a setting from the page, and a sample set in the wrong letters shows a font the watch never draws.
 */

import { describe, expect, test } from 'vitest';
import type { Row, Section } from '../../../../paf/plugins/settings/app/rows/page';
import type { HeaderFontSample } from '../../data';
import { HEADER_FONT_KEY, PANEL_STYLE_KEY, layLine, styleRuns } from './style-sample';

/** A select row with just the key. */
function row(key: string): Row {
  return { type: 'select', key } as Row;
}

/** A section holding the given rows. */
function section(keys: string[]): Section {
  return { id: 'appearance', title: 'Appearance', rows: keys.map(row) };
}

describe('styleRuns', () => {
  /** Each sample goes straight under its own row, and every row stays on the page in the order it came. */
  test('cuts after the Header Font and the Panel Style, keeping every row in order', () => {
    const result = styleRuns(section(['COLOURS', HEADER_FONT_KEY, PANEL_STYLE_KEY, 'ANALOG']));

    expect(result.map((run) => [run.section.rows.map((each) => each.key), run.sample])).toEqual([
      [['COLOURS', HEADER_FONT_KEY], HEADER_FONT_KEY],
      [[PANEL_STYLE_KEY], PANEL_STYLE_KEY],
      [['ANALOG'], null],
    ]);
  });

  /** The round watch has no Panel Style, and a section ending on the Header Font leaves no empty run after it. */
  test('ends on the sample when the Header Font is the last row', () => {
    const result = styleRuns(section(['COLOURS', HEADER_FONT_KEY]));

    expect(result.map((run) => run.sample)).toEqual([HEADER_FONT_KEY]);
  });

  /** A section without either row draws as one run with no sample. */
  test('keeps a section with neither row whole', () => {
    const result = styleRuns(section(['COLOURS']));

    expect(result).toEqual([{ section: section(['COLOURS']), sample: null }]);
  });
});

describe('layLine', () => {
  const font: HeaderFontSample = {
    value: 0,
    capHeight: 8,
    glyphs: {
      A: { advance: 6, d: 'M0 0Z' },
      ' ': { advance: 3, d: '' },
      B: { advance: 5, d: 'M1 1Z' },
    },
  };

  /** Each letter starts where the one before it ends, a space taking room without a path. */
  test('places each letter after the one before it', () => {
    const result = layLine(font, 'A B');

    expect(result).toEqual({ glyphs: [{ x: 0, d: 'M0 0Z' }, { x: 9, d: 'M1 1Z' }], width: 14 });
  });
});
