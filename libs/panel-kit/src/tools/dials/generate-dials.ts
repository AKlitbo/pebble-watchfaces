#!/usr/bin/env node
/**
 * Packs a face's analog dials into one resource, so the whole set counts once toward the 256 an app can
 * hold.
 *
 * Each dial is a four colour PNG in <face>/resources/analog, and each of its colours stands for one the watch
 * paints in: nothing, the accent, the caption, and the value. The pack keeps two bits a pixel, so it holds which
 * of the four a pixel is, and time_analog.c puts the theme's colours in when it draws one.
 *
 *   <face>/resources/data/dials.g.bin
 *
 * Re-run after changing a dial:
 *   paf gen <face> dials
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { packIcons, type IconPixels } from '../../../paf/plugins/icons/icon-pack.ts';
import { isMainScript } from '../../../paf/tools/shared/entry.ts';
import { faceDir } from '../../../paf/tools/shared/faces.ts';

/** The grey each of the watch's colours is drawn in, with its number in time_analog.c: the accent, the caption, and the value. */
const INKS = new Map([[120, 1], [200, 2], [255, 3]]);

/** Where a face keeps its dials. A face without the folder has none. */
function dialsDir(face: string): string {
  return path.join(faceDir(face), 'resources', 'analog');
}

/** Where a face's pack lands. */
function packPath(face: string): string {
  return path.join(faceDir(face), 'resources', 'data', 'dials.g.bin');
}

/** The dials in the order the watch counts them: each style's tall one, then its short one. */
function dialNames(files: string[]): string[] {
  const styles = files.filter((file) => /^ANALOG_S\d+_TALL\.png$/.test(file)).length;

  return Array.from({ length: styles }, (_, style) => [`ANALOG_S${style}_TALL`, `ANALOG_S${style}_SHORT`]).flat();
}

/**
 * Turns a dial's greys into what the packer reads, which is white at one of four strengths.
 *
 * @param name The dial, for an error to say.
 * @param rgba The PNG's pixels, four bytes each. Changed in place.
 * @return The same pixels.
 */
function inkLevels(name: string, rgba: Uint8Array): Uint8Array {
  for (let at = 0; at < rgba.length; at += 4) {
    const ink = rgba[at + 3] === 0 ? 0 : INKS.get(rgba[at]);

    if (ink === undefined) {
      throw new Error(`${name} has a colour that is not one of a dial's four`);
    }

    rgba.fill(255, at, at + 3);
    rgba[at + 3] = ink * 85;
  }

  return rgba;
}

/** Packs every dial a face has. */
async function buildPack(face: string): Promise<Buffer> {
  const dir = dialsDir(face);
  const dials = await Promise.all(dialNames(fs.readdirSync(dir)).map(async (name): Promise<IconPixels> => {
    const { data, info } = await sharp(path.join(dir, `${name}.png`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

    return { name, width: info.width, height: info.height, rgba: inkLevels(name, data) };
  }));

  return packIcons('dials', dials);
}

/** Writes a face's pack, or nothing for a face with no dials. */
async function main(face: string): Promise<void> {
  if (!fs.existsSync(dialsDir(face))) {
    return;
  }

  fs.writeFileSync(packPath(face), await buildPack(face));
  console.log('wrote ' + path.relative(faceDir(face), packPath(face)));
}

if (isMainScript(import.meta)) {
  const face = process.argv[2];

  if (!face) {
    throw new Error('usage: generate-dials.ts <face>');
  }

  void main(face);
}

export { buildPack, dialNames, dialsDir, inkLevels, packPath };
