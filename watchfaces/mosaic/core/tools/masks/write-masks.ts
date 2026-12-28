#!/usr/bin/env node
/**
 * Writes a mosaic face's panel masks from the crops of its mask walk, and the reference shots beside them.
 *
 * The mask walk in paf.dev.config.json shoots every panel in its variants, and `paf tool <face> thumbnails
 * --out=<folder>` crops each variant into a folder of its own. This reads that folder, decodes each panel's
 * mask, paints it in Vibrant and both Mono themes, and keeps it only when every pixel matches the shots. A panel
 * that fails either way is listed as plain and keeps its shots. Then it writes into resources/thumbnails:
 *
 *   mask/<panel>-<size>.png        the mask with the header on
 *   mask-bare/<panel>-<size>.png   the mask with the header off, for a size the watch can head
 *   masks.json                     the formulas, the formula each mask index stands for, and the plain panels
 *   the reference shots            Vibrant in the folder itself, mono-white, mono-black, and bare, so the
 *                                  masks and the shots they are checked against always come from one shoot
 *
 * A mask is a palette PNG whose entry N is the grey (N, N, N), 4 bit when it holds 16 formulas or fewer, with no
 * gamma or colour profile chunk, so a page reads each pixel's red channel back as its index.
 *
 * It writes every mask afresh from the crops, so the folder has to hold every walk of the shoot. A folder of a
 * few reshot panels would leave the rest out of masks.json.
 *
 * Gridlock's walks shoot into the one folder in turn: masks for every panel, masks_am for the time panels on a
 * morning clock, and masks_sun for the Sun 2x2 on a clock that keeps the sun's soft edge off the arc's soft edge.
 * Where the two meet, a pixel mixes three colours, which no formula names. Next Alarm and Beats read the watch's
 * own clock rather than the clock the dev build pins, so a minute or a beat that turns over between a panel's
 * shots draws two readings and leaves the panel plain. Hold the emulator's clock at the walk's clock while it
 * shoots, on either watch, by running `pebble emu-set-time` every second or so.
 *
 * With --round the crops are the round watch's strips, one folder a variant as well, cut from the round mask runs.
 * They go to resources/round, headed only, and their rim words are read as nine sample mixes.
 *
 * Usage: node core/tools/masks/write-masks.ts <face> --crops=<folder> [--round]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import prettier from 'prettier';
import sharp from 'sharp';
import { faceDir } from '../../../paf/tools/shared/faces.ts';
import { isMainScript } from '../../../paf/tools/shared/entry.ts';
import { pixelsOf, samePixels } from '../../../paf/plugins/dev/thumbnails.ts';
import { readPalettes } from './generate-probes.ts';
import { decodeMask } from './decode.ts';
import { panelIds, referenceLook } from './looks.ts';
import { THEME_MONO, THEME_MONO_INVERSE, THEME_VIBRANT, paintMask, type Mask, type Picture } from './roles.ts';
import { rgbOfShot } from './shot-colours.ts';
import type { ProbePalettes } from './probes.ts';

/** What masks.json holds. */
export type MaskIndex = {
  /** Every formula a face's masks use, once each. */
  formulas: string[];
  /** For each mask file, the formula each of its indices stands for, by its place in formulas. */
  files: Record<string, number[]>;
  /** The mask files a panel has none of, since its decode or its check failed, so it keeps its shots. */
  plain: string[];
};

/** The variants one mask folder is decoded from, and the reference variants it is checked against with each one's theme. */
export type MaskSet = { probes: string[]; white: string; noBorder: string; checks: Record<string, number> };

/** Each mask folder's variants, headed and bare. */
export const MASK_SETS: Record<string, MaskSet> = {
  mask: { probes: ['probe-a', 'probe-b', 'probe-c'], white: 'mono-black', noBorder: 'probe-a-no-border', checks: { vibrant: THEME_VIBRANT, 'mono-white': THEME_MONO, 'mono-black': THEME_MONO_INVERSE } },
  'mask-bare': { probes: ['bare-probe-a', 'bare-probe-b', 'bare-probe-c'], white: 'bare-mono-black', noBorder: 'bare-probe-a-no-border', checks: { bare: THEME_VIBRANT } },
};

/** The unit's Prettier settings, which paf format checks the JSON files with. */
const PRETTIER_CONFIG = path.resolve(import.meta.dirname, '..', '..', '..', 'paf', 'plugins', 'code-style', 'prettier.config.json');

/** Where each reference variant's shots go, inside resources/thumbnails. */
export const REFERENCES: Record<string, string> = { vibrant: '.', 'mono-white': 'mono-white', 'mono-black': 'mono-black', bare: 'bare' };

/**
 * Reads a screenshot crop as the watch colour of each pixel.
 *
 * The file is read whole before sharp decodes it, since sharp opening it by path is about 15 times slower on a
 * Windows drive under WSL.
 *
 * @param file The PNG.
 * @return Its pixels, as 6 bit rgb.
 */
export async function readPicture(file: string): Promise<Picture> {
  const { data, info } = await sharp(fs.readFileSync(file)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const rgb = new Uint8Array(info.width * info.height);

  for (let pixel = 0; pixel < rgb.length; pixel++) {
    const shot = (data[pixel * 3] << 16) | (data[pixel * 3 + 1] << 8) | data[pixel * 3 + 2];
    const colour = rgbOfShot(shot);

    if (colour < 0) {
      throw new Error(`${file} has #${shot.toString(16).padStart(6, '0')} at ${pixel % info.width},${Math.floor(pixel / info.width)}, which is not how a screenshot shows any Pebble colour`);
    }

    rgb[pixel] = colour;
  }

  return { width: info.width, height: info.height, rgb };
}

/** A PNG chunk with its length and check. */
function chunk(type: string, body: Buffer): Buffer {
  const head = Buffer.alloc(4);
  const tail = Buffer.alloc(4);
  const typed = Buffer.concat([Buffer.from(type, 'ascii'), body]);

  head.writeUInt32BE(body.length);
  tail.writeUInt32BE(zlib.crc32(typed));
  return Buffer.concat([head, typed, tail]);
}

/**
 * A mask as a palette PNG, entry N the grey (N, N, N).
 *
 * @param mask The mask.
 * @return The file's bytes.
 */
export function maskPng(mask: Mask): Buffer {
  const depth = mask.formulas.length <= 16 ? 4 : 8;
  const rowBytes = Math.ceil((mask.width * depth) / 8);
  const raw = Buffer.alloc((rowBytes + 1) * mask.height);

  for (let y = 0; y < mask.height; y++) {
    for (let x = 0; x < mask.width; x++) {
      const index = mask.indices[y * mask.width + x];
      const at = y * (rowBytes + 1) + 1 + (depth === 8 ? x : x >> 1);

      raw[at] |= depth === 8 ? index : x % 2 === 0 ? index << 4 : index;
    }
  }

  const header = Buffer.alloc(13);

  header.writeUInt32BE(mask.width, 0);
  header.writeUInt32BE(mask.height, 4);
  header.set([depth, 3, 0, 0, 0], 8);

  const palette = Buffer.from(mask.formulas.flatMap((_formula, index) => [index, index, index]));

  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header), chunk('PLTE', palette), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/** How many pixels two pictures differ in. */
function differing(first: Picture, second: Picture): number {
  if (first.width !== second.width || first.height !== second.height) {
    return first.rgb.length;
  }

  return first.rgb.reduce((count, colour, pixel) => count + (colour === second.rgb[pixel] ? 0 : 1), 0);
}

/**
 * Decodes one mask from its crops and paints it in each reference look.
 *
 * @param crops The crops folder.
 * @param file The panel's file name, such as `battery-1x2.png`.
 * @param set Which variants to read, headed or bare.
 * @param panel The panel's module id.
 * @param palettes The probe palettes.
 * @param round Whether the crops are the round watch's strips, whose rim words mix over nine samples.
 * @return The mask, or why there is none.
 */
async function decodeChecked(crops: string, file: string, set: MaskSet, panel: number, palettes: ProbePalettes, round: boolean): Promise<Mask | string> {
  const read = (variant: string) => readPicture(path.join(crops, variant, file));

  try {
    const mask = decodeMask({ probes: await Promise.all(set.probes.map(read)), white: await read(set.white), noBorder: await read(set.noBorder) }, palettes, file.replace(/\.png$/, ''), round);

    for (const [variant, theme] of Object.entries(set.checks)) {
      const wrong = differing(paintMask(mask, referenceLook(theme, panel), true), await read(variant));

      if (wrong > 0) {
        return `painted in ${variant} it differs from the shot in ${wrong} pixels`;
      }
    }

    return mask;
  } catch (error) {
    return (error as Error).message;
  }
}

/**
 * Decodes, checks, and writes every mask the crops hold, and copies the reference shots in.
 *
 * @param face The face.
 * @param crops The folder the thumbnails tool cropped the mask walk into, or the round strips were cut into.
 * @param round Whether the crops are the round watch's strips, which go to resources/round with no bare masks.
 * @return The index written to masks.json.
 */
export async function writeMasks(face: string, crops: string, round = false): Promise<MaskIndex> {
  const thumbs = path.join(faceDir(face), 'resources', round ? 'round' : 'thumbnails');
  const ids = panelIds(face);
  const palettes = readPalettes();
  const index: MaskIndex = { formulas: [], files: {}, plain: [] };
  const masks: Record<string, Mask> = {};

  for (const file of fs.readdirSync(path.join(crops, MASK_SETS.mask.probes[0])).sort()) {
    const slug = file.replace(/-[a-z0-9]+\.png$/, '');
    const panel = ids[slug];

    if (panel === undefined) {
      throw new Error(`${file} has no module in ${face}'s panels block, so its colours cannot be worked out. Add ${slug} to panels.ids`);
    }

    for (const [folder, set] of Object.entries(MASK_SETS).filter(([name]) => !round || name === 'mask')) {
      if (!fs.existsSync(path.join(crops, set.probes[0], file))) {
        continue;
      }

      const result = await decodeChecked(crops, file, set, panel, palettes, round);

      if (typeof result === 'string') {
        index.plain.push(`${folder}/${file}`);
        console.log(`   plain ${folder}/${file}: ${result}`);
        continue;
      }

      masks[`${folder}/${file}`] = result;
    }
  }

  for (const [name, mask] of Object.entries(masks)) {
    index.files[name] = mask.formulas.map((formula) => {
      const at = index.formulas.indexOf(formula);

      return at === -1 ? index.formulas.push(formula) - 1 : at;
    });
  }

  for (const folder of round ? ['mask'] : ['mask', 'mask-bare']) {
    fs.rmSync(path.join(thumbs, folder), { recursive: true, force: true });
    fs.mkdirSync(path.join(thumbs, folder), { recursive: true });
  }

  for (const [name, mask] of Object.entries(masks)) {
    fs.writeFileSync(path.join(thumbs, name), maskPng(mask));
  }

  for (const [variant, folder] of Object.entries(REFERENCES).filter(([name]) => !round || name !== 'bare')) {
    const from = path.join(crops, variant);

    fs.mkdirSync(path.join(thumbs, folder), { recursive: true });

    for (const file of fs.existsSync(from) ? fs.readdirSync(from) : []) {
      const to = path.join(thumbs, folder, file);

      // a PNG encoder packs the same picture into other bytes, so a shot that draws what is committed is left alone
      if (!fs.existsSync(to) || !samePixels(await pixelsOf(path.join(from, file)), await pixelsOf(to))) {
        fs.copyFileSync(path.join(from, file), to);
      }
    }
  }

  // laid out the way the unit's format check wants it, so a fresh shoot passes paf format as it is
  const style = JSON.parse(fs.readFileSync(PRETTIER_CONFIG, 'utf8'));

  fs.writeFileSync(path.join(thumbs, 'masks.json'), await prettier.format(JSON.stringify(index), { ...style, parser: 'json' }));
  return index;
}

async function main(): Promise<void> {
  const [face, ...rest] = process.argv.slice(2);
  const crops = rest.find((arg) => arg.startsWith('--crops='))?.slice('--crops='.length);

  if (!face || !crops) {
    console.error('usage: node core/tools/masks/write-masks.ts <face> --crops=<folder> [--round]');
    process.exit(2);
  }

  const index = await writeMasks(face, path.resolve(crops), rest.includes('--round'));

  console.log(`${Object.keys(index.files).length} masks, ${index.formulas.length} formulas, ${index.plain.length} plain`);
}

if (isMainScript(import.meta)) {
  void main();
}
