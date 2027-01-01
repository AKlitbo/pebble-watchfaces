/**
 * Specs for the analog dial packer.
 *
 * The watch picks a dial by its place in the pack and reads each pixel as one of four colours, so the order and
 * the grey to colour map are what would go wrong quietly. The stale check keeps the committed pack the same as
 * what the PNGs make.
 */
import fs from 'node:fs';
import { describe, expect, test } from 'vitest';
import { listFaceNames } from '../../../paf/tools/shared/faces.ts';
import { buildPack, dialNames, dialsDir, inkLevels, packPath } from './generate-dials';

describe('dialNames', () => {
  /** The watch counts two to a style, tall first. Any other order shows one style's dial for another's pick. */
  test('puts each tall dial before its short one, in style order', () => {
    const result = dialNames(['ANALOG_S1_SHORT.png', 'ANALOG_S0_TALL.png', 'ANALOG_S1_TALL.png', 'ANALOG_S0_SHORT.png']);

    expect(result).toEqual(['ANALOG_S0_TALL', 'ANALOG_S0_SHORT', 'ANALOG_S1_TALL', 'ANALOG_S1_SHORT']);
  });
});

describe('inkLevels', () => {
  /** Swapping two of these once painted every dial's frame in the caption's grey and its numerals in the accent. */
  test('gives nothing, the accent, the caption, and the value their own strengths', () => {
    const pixels = Uint8Array.from([0, 0, 0, 0, 120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]);

    const result = inkLevels('dial', pixels);

    expect([3, 7, 11, 15].map((at) => result[at])).toEqual([0, 85, 170, 255]);
  });

  /** A stray colour has no number on the watch, so it stops the run rather than turning into one of the four. */
  test('refuses a colour that is not one of the four', () => {
    expect(() => inkLevels('dial', Uint8Array.from([10, 20, 30, 255]))).toThrow('not one of a dial');
  });
});

describe('the committed pack', () => {
  /** A changed PNG without a new pack would leave the old dial on the watch. */
  test.each(listFaceNames().filter((face) => fs.existsSync(dialsDir(face))))('%s matches its dials', async (face) => {
    const result = await buildPack(face);

    expect(result.equals(fs.readFileSync(packPath(face)))).toBe(true);
  });
});
