/**
 * Specs for the mask files the settings page reads.
 *
 * A mask is a palette PNG whose entry N is the grey (N, N, N), and the page takes each pixel's red channel as
 * its index. The packing is the one place the tool and the page have to agree byte for byte, so what is worth
 * pinning is the four bit packing, which puts two pixels in a byte, and the eight bit one past 16 formulas.
 */
import sharp from 'sharp';
import { describe, expect, test } from 'vitest';
import { maskPng } from './write-masks.ts';

/** A mask's pixels as the page reads them back, the red channel of each grey. */
async function readBack(png: Buffer): Promise<number[]> {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });

  return Array.from({ length: info.width * info.height }, (_unused, pixel) => data[pixel * 3]);
}

describe('maskPng', () => {
  /** An odd width leaves half a byte at the end of each row, and a nibble in the wrong half swaps two pixels. */
  test('packs a small mask at four bits and reads back index for index', async () => {
    const mask = { width: 3, height: 2, formulas: ['bg', 'a0', 'v0'], indices: Uint8Array.from([0, 1, 2, 2, 1, 0]) };

    const result = await readBack(maskPng(mask));

    expect(result).toEqual([0, 1, 2, 2, 1, 0]);
  });

  /** Past 16 formulas a four bit index wraps, and every pixel past the 16th formula paints as another. */
  test('packs a mask of more than 16 formulas at eight bits', async () => {
    const formulas = Array.from({ length: 17 }, (_unused, index) => `#${index.toString(16).padStart(2, '0')}`);
    const mask = { width: 2, height: 1, formulas, indices: Uint8Array.from([16, 3]) };

    const result = await readBack(maskPng(mask));

    expect(result).toEqual([16, 3]);
  });
});
