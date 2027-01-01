/**
 * Specs tying the round panel picture's numbers to the watch's.
 *
 * The page draws a Plugin panel on the round watch with its own copy of the engine's header and body
 * sizes. Both sides build on their own, so a number changed in the C and not here draws the label, the
 * checker, or the reading somewhere the watch does not put it. Each number is read out of the C source.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  CAP_ROW_H,
  CAP_ROW_TALL_H,
  CORNER_IN,
  CURVED_HATCH_LEAST,
  CURVED_LEAD_PAST,
  CURVED_PAD,
  CURVED_SIZE,
  CURVED_SMALLEST,
  HALF_BODY_W,
  HEADER_H,
  NARROW_BODY_H,
  NARROW_INK_IN,
  QUARTER_BODY_H,
  RING_CLEAR,
  WIDE_BODY_W,
  WIDE_LEAST_W,
} from './panel-picture';

/** Reads one of the C files both faces share. */
function source(file: string): string {
  return fs.readFileSync(path.resolve(import.meta.dirname, '../../../c', file), 'utf8');
}

/** The number a plain `#define` gives, or NaN when the file has no such define. */
function defined(file: string, name: string): number {
  const match = new RegExp('#define ' + name + '\\s+(-?\\d+)\\b').exec(source(file));

  return match ? Number(match[1]) : NaN;
}

describe('the round panel picture', () => {
  /** A page number apart from the engine's puts a drawn Plugin panel's header or body off from the watch's. */
  test.each([
    ['HEADER_H', HEADER_H, 'engine/panel_engine.h'],
    ['RING_CLEAR', RING_CLEAR, 'engine/panel_engine.h'],
    ['CURVED_PAD', CURVED_PAD, 'engine/panel_engine.c'],
    ['CURVED_SMALLEST', CURVED_SMALLEST, 'engine/panel_engine.c'],
    ['CURVED_HATCH_LEAST', CURVED_HATCH_LEAST, 'engine/panel_engine.c'],
    ['HALF_BODY_W', HALF_BODY_W, 'engine/panel_engine.c'],
    ['WIDE_LEAST_W', WIDE_LEAST_W, 'engine/panel_engine.c'],
    ['NARROW_BODY_H', NARROW_BODY_H, 'engine/panel_engine.c'],
    ['CORNER_IN', CORNER_IN, 'engine/panel_engine.c'],
    ['NARROW_INK_IN', NARROW_INK_IN, 'engine/panel_engine.c'],
    ['QUARTER_BODY_H', QUARTER_BODY_H, 'engine/panel_engine.c'],
    ['CAP_ROW_H', CAP_ROW_H, 'engine/panel_engine.c'],
    ['CAP_ROW_TALL_H', CAP_ROW_TALL_H, 'engine/panel_engine.c'],
    ['WIDE_BODY_W', WIDE_BODY_W, 'engine/panel_engine.c'],
  ])('%s matches the watch', (name, value, file) => {
    const result = defined(file, name);

    expect(result).toBe(value);
  });

  /** The watch starts a half width label past its inner edge by the number added to ROUND_INNER, so a page apart from it slides the label along the ring. */
  test('starts a half width label as far past its inner edge as the watch', () => {
    const match = /#define CURVED_LEAD \(ROUND_INNER \+ (\d+)\)/.exec(source('engine/panel_engine.c'));

    const result = match ? Number(match[1]) : NaN;

    expect(result).toBe(CURVED_LEAD_PAST);
  });

  /** The page fits a ring label at the default header font's ring size, so a size apart from it shrinks a label the watch draws whole. */
  test('draws a ring label at the default header font size the watch does', () => {
    const match = /s_header_fonts\[[^\]]*\] = \{\s*\{[^}]*CURVED\(\w+, (\d+)\)/.exec(source('draw/header_fonts.c'));

    const result = match ? Number(match[1]) : NaN;

    expect(result).toBe(CURVED_SIZE);
  });
});
