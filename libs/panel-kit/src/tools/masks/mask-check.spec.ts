/**
 * The mask check: every committed panel mask, painted in the looks its reference shots were taken in, has to
 * match those shots pixel for pixel.
 *
 * The settings page paints a panel's picture from its mask in the wearer's colours, so a mask that paints the
 * reference wrong paints the wearer's colours wrong too. Reshooting the shots without the masks, or the other
 * way, fails here, and it needs no emulator. The round watch's strips are checked the same way.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, test } from 'vitest';
import { faceDir } from '../../../paf/tools/shared/faces.ts';
import { differing, paintReference } from '../../../paf/plugins/thumbnails/masks/check.ts';
import type { MaskIndex } from '../../../paf/plugins/thumbnails/masks/mask-file.ts';
import type { Mask } from '../../../paf/plugins/thumbnails/masks/scheme.ts';
import { readPicture } from '../../../paf/plugins/thumbnails/masks/shots.ts';
import { panelKitScheme } from './scheme.ts';

for (const [face, folder] of ['gridlock', 'sidereel'].flatMap((name) => [[name, 'thumbnails'], [name, 'round']])) {
  const thumbs = path.join(faceDir(face), 'resources', folder);
  const index: MaskIndex = JSON.parse(fs.readFileSync(path.join(thumbs, 'masks.json'), 'utf8'));

  describe(`${face} ${folder} masks`, () => {
    const files = Object.keys(index.files);
    const scheme = panelKitScheme(face, folder === 'round');

    /** A mask painted wrong in a reference look paints a wearer's colours wrong on the settings page. */
    test.each(files)('%s paints its reference shots', async (name) => {
      const [set, file] = name.split('/');
      const formulas = index.files[name].map((at) => index.formulas[at]);
      const mask = await readMask(path.join(thumbs, name), formulas);
      const looks = scheme.referenceLooks(file);
      const checks = scheme.sets[set].checks;
      const wrong = [];

      for (const variant of checks) {
        const painted = paintReference(scheme, mask, scheme.sets[set], looks[variant]);
        const shot = await readPicture(path.join(thumbs, scheme.references[variant], file));

        wrong.push(differing(painted, shot));
      }

      expect(wrong).toEqual(checks.map(() => 0));
    });
  });
}

/** A mask file read back, each pixel's index the red channel of its grey, the way the page reads it. */
async function readMask(file: string, formulas: string[]): Promise<Mask> {
  const { data, info } = await sharp(fs.readFileSync(file)).removeAlpha().raw().toBuffer({ resolveWithObject: true });

  return { width: info.width, height: info.height, formulas, indices: Uint8Array.from({ length: info.width * info.height }, (_unused, pixel) => data[pixel * 3]) };
}
