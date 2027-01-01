/**
 * Specs for the Style card's sample.
 *
 * The Look page's own rows are split so the Style card holds only the rows its sample shows. A split that
 * drops or reorders a row loses a setting from the page, and a sample set in the wrong letters shows a font
 * the watch never draws.
 */

import { describe, expect, test } from 'vitest';
import type { Row, Section } from '../../../../../../paf/plugins/settings/app/rows/page';
import type { HeaderFontSample } from '../../../../models/settings-data.models';
import { HEADER_FONT_KEY, PANEL_STYLE_KEY, layLine, splitStyle } from './style-sample';

/** A select row with just the key. */
function row(key: string): Row {
  return { type: 'select', key } as Row;
}

/** A section holding the given rows. */
function section(keys: string[]): Section {
  return { id: 'appearance', title: 'Appearance', rows: keys.map(row) };
}

describe('splitStyle', () => {
  /** The Style card holds only what its sample shows, and a row left out of both cards is a setting gone from the page. */
  test('puts the Header Font and the Panel Style in the Style card and every other row in the next, each in order', () => {
    const result = splitStyle(section(['FACE_COLORS', HEADER_FONT_KEY, PANEL_STYLE_KEY, 'POINTER_ICON', 'QUIET_ICON']));

    expect([result.style.rows.map((each) => each.key), result.own.rows.map((each) => each.key)]).toEqual([
      [HEADER_FONT_KEY, PANEL_STYLE_KEY],
      ['FACE_COLORS', 'POINTER_ICON', 'QUIET_ICON'],
    ]);
  });

  /** The round watch drops the Panel Style and the dial, which can leave a face nothing for the second card, so it stays off the page. */
  test('leaves the second card empty when the Header Font is the only row', () => {
    const result = splitStyle(section([HEADER_FONT_KEY]));

    expect(result.own.rows).toEqual([]);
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
