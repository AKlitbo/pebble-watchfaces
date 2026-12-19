/**
 * Specs for packing the round watch's panel pictures.
 *
 * The page finds a panel by where its strip starts, so a strip placed wrong shows another panel's picture. The
 * stale check compares pixels rather than the file, since the same picture can be written more than one way.
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import sharp from 'sharp';
import { describe, expect, test } from 'vitest';
import { listFaceNames } from '../../../paf/tools/shared/faces.ts';
import { layOut, outPath, placeStrips, squarePicture, stripsDir } from './generate-round-panels';
import type { RoundPanels } from './generate-round-panels';

describe('placeStrips', () => {
  /** The format stops at 16383 pixels tall, so the strips have to share the columns evenly. */
  test('puts each strip in the shorter column', () => {
    const result = placeStrips([{ file: 'a', height: 380 }, { file: 'b', height: 238 }, { file: 'c', height: 238 }, { file: 'd', height: 238 }]);

    expect(result).toEqual({
      placed: [{ file: 'a', x: 0, y: 0 }, { file: 'b', x: 260, y: 0 }, { file: 'c', x: 260, y: 238 }, { file: 'd', x: 0, y: 380 }],
      height: 618,
    });
  });
});

describe('the committed image', () => {
  const faces = listFaceNames().filter((face) => fs.existsSync(stripsDir(face)));

  /** A strip changed without packing it again would leave the page showing the old panel. */
  test.each(faces)('%s matches its strips', async (face) => {
    const committed = createRequire(import.meta.url)(outPath(face)) as RoundPanels;

    const pictures = await sharp(Buffer.from(committed.image.split(',')[1], 'base64')).removeAlpha().raw().toBuffer();

    const result = await layOut(face);

    expect(result.at).toEqual(committed.at);
    expect(result.face).toBe(committed.face);
    expect(squarePicture(face)).toBe(committed.square);
    expect(result.pixels.equals(pictures)).toBe(true);
  });
});
