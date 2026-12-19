#!/usr/bin/env node
/**
 * Packs the pictures of a face's panels on a round watch into one image for the layout builder.
 *
 * A panel looks different in every spot of a round watch, so each has a strip: <face>/resources/round holds
 * one PNG a panel and size, as wide as the watch, with the panel in each row it can start in from the top down.
 * Two strips sit side by side, since the format stops at 16383 pixels tall.
 *
 *   <face>/src/pkjs/clay/round-panels.g.js
 *
 * The strips are named like the panel's thumbnail, and module-meta.ts turns that name into the panel's label.
 *
 * A face that draws more than its panels, such as Sidereel's reel, also keeps a face.png there: the watch with no
 * panels on it, which the page puts under them.
 *
 * That face keeps the same picture of the square watch in resources/face-square.png, which goes in the file as it is.
 *
 * Re-run after changing a strip:
 *   paf gen <face> round-panels
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { isMainScript } from '../../../paf/tools/shared/entry.ts';
import { faceDir } from '../../../paf/tools/shared/faces.ts';

/** How wide a strip is, which is the watch's width. */
const STRIP_W = 260;
const COLUMNS = 2;

/** Red, green, and blue. */
const CHANNELS = 3;

/** Where a strip landed in the image. */
interface Placed {
  file: string;
  x: number;
  y: number;
}

/** What the page gets: the image, its size, and where each panel's strip starts, as "x,y" by label and size. */
interface RoundPanels {
  image: string;
  width: number;
  height: number;
  at: Record<string, Record<string, string>>;
  /** Where the picture of the bare face starts, for a face that has one. */
  face?: string;
  /** The bare face on the square watch, as a data URL. */
  square?: string;
}

/** The picture of the bare face, beside the strips. */
const FACE_PICTURE = 'face.png';

/** Where a face keeps its strips. A face without the folder has none. */
function stripsDir(face: string): string {
  return path.join(faceDir(face), 'resources', 'round');
}

/** Where the packed image lands. */
function outPath(face: string): string {
  return path.join(faceDir(face), 'src', 'pkjs', 'clay', 'round-panels.g.js');
}

/**
 * Places the strips, each in the shorter column so far.
 *
 * @param strips The strips with their heights, in the order to place them.
 * @return Where each one goes, and how tall the image is.
 */
function placeStrips(strips: Array<{ file: string; height: number }>): { placed: Placed[]; height: number } {
  const bottoms: number[] = new Array(COLUMNS).fill(0);
  const placed = strips.map(({ file, height }) => {
    const column = bottoms.indexOf(Math.min(...bottoms));
    const spot = { file, x: column * STRIP_W, y: bottoms[column] };

    bottoms[column] += height;
    return spot;
  });

  return { placed, height: Math.max(...bottoms) };
}

/** The strips laid out, before they are packed into an image. */
interface Sheet {
  /** Three bytes a pixel. */
  pixels: Buffer;
  width: number;
  height: number;
  at: RoundPanels['at'];
  face?: string;
}

/** Lays a face's strips out on one sheet. */
async function layOut(face: string): Promise<Sheet> {
  const dir = stripsDir(face);
  const meta = (await import(pathToFileURL(path.join(faceDir(face), 'src', 'pkjs', 'clay', 'module-meta.ts')).href)).default as Record<string, { slug: string }>;
  const labels = new Map(Object.entries(meta).map(([label, { slug }]) => [slug, label]));
  const files = fs.readdirSync(dir).filter((file) => file.endsWith('.png')).sort();
  const strips = await Promise.all(files.map(async (file) => {
    const { data, info } = await sharp(path.join(dir, file)).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });

    if (info.width !== STRIP_W || info.channels !== CHANNELS) {
      throw new Error(`${file} is not a colour picture ${STRIP_W} pixels wide`);
    }

    return { file, height: info.height, data };
  }));
  const { placed, height } = placeStrips(strips);
  const at: RoundPanels['at'] = {};
  let bare: string | undefined;
  const width = COLUMNS * STRIP_W;
  const pixels = Buffer.alloc(width * height * CHANNELS);

  placed.forEach(({ file, x, y }, index) => {
    for (let row = 0; row < strips[index].height; row++) {
      const from = row * STRIP_W * CHANNELS;

      strips[index].data.copy(pixels, ((y + row) * width + x) * CHANNELS, from, from + STRIP_W * CHANNELS);
    }

    if (file === FACE_PICTURE) {
      bare = `${x},${y}`;
      return;
    }

    const [, slug, size] = /^(.+)-(\dx\d)\.png$/.exec(file) || [];
    const label = labels.get(slug);

    if (!label) {
      throw new Error(`${file} is not named for a panel in module-meta.ts`);
    }

    (at[label] = at[label] || {})[size] = `${x},${y}`;
  });

  return { pixels, width, height, at, face: bare };
}

/** The bare face on the square watch as a data URL, or undefined for a face with no picture of it. */
function squarePicture(face: string): string | undefined {
  const file = path.join(faceDir(face), 'resources', 'face-square.png');

  return fs.existsSync(file) ? 'data:image/png;base64,' + fs.readFileSync(file, 'base64') : undefined;
}

/** Packs a face's strips for the page. Every pixel is kept as it was. */
async function buildPanels(face: string): Promise<RoundPanels> {
  const { pixels, width, height, at, face: bare } = await layOut(face);
  const image = await sharp(pixels, { raw: { width, height, channels: CHANNELS } }).webp({ lossless: true, effort: 6 }).toBuffer();

  return { image: 'data:image/webp;base64,' + image.toString('base64'), width, height, at, face: bare, square: squarePicture(face) };
}

/** Writes a face's image, or nothing for a face with no strips. */
async function main(face: string): Promise<void> {
  if (!fs.existsSync(stripsDir(face))) {
    return;
  }

  const panels = await buildPanels(face);

  fs.writeFileSync(outPath(face), [
    '// generated by core/tools/round-panels/generate-round-panels.ts from resources/round',
    '// do not edit by hand: run `paf gen <face> round-panels` after changing a strip',
    'module.exports = ' + JSON.stringify(panels) + ';',
    '',
  ].join('\n'));
  console.log(`wrote ${path.relative(faceDir(face), outPath(face))} (${Math.round(panels.image.length / 1024)} KB)`);
}

if (isMainScript(import.meta)) {
  const face = process.argv[2];

  if (!face) {
    throw new Error('usage: generate-round-panels.ts <face>');
  }

  void main(face);
}

export { layOut, outPath, placeStrips, squarePicture, stripsDir };
export type { RoundPanels };
