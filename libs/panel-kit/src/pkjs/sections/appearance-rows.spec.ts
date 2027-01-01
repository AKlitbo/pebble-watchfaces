/**
 * Specs for the Appearance rows both faces share.
 *
 * The Header Font select saves a choice's place in the list, and the watch picks its font by that place in
 * header_fonts.c. Both sides build on their own, so a font added or moved on one side only draws the
 * headers in a different font from the one the wearer picked.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { HEADER_FONTS } from './appearance-rows';

describe('HEADER_FONTS', () => {
  /** A list out of step with the watch's saves one font's value and draws the headers in another. */
  test('lists the fonts in the order header_fonts.c draws them', () => {
    const source = fs.readFileSync(path.resolve(import.meta.dirname, '../../c/draw/header_fonts.c'), 'utf8');
    const table = /s_header_fonts\[[^\]]*\] = \{([\s\S]*?)\n\};/.exec(source);

    const result = [...(table ? table[1] : '').matchAll(/\{ RESOURCE_ID_(\w+),/g)].map((match) => match[1]);

    expect(result).toEqual(HEADER_FONTS.map((font) => font.resource));
  });
});
