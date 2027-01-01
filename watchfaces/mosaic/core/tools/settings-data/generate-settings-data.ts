#!/usr/bin/env node
/**
 * Writes the data the mosaic settings app draws a face's page from, into
 * `<face>/src/settings-app/settings-data.g.ts`.
 *
 * It reads the panels off the face's own settings page, the layout builder's row in config.ts. It keeps:
 *
 *   modules   each panel the face has, with its sizes, palette group, colours, and appearance rows
 *   pictures  the thumbnail file for each panel at each size, from resources/thumbnails
 *   mono      the thumbnails shot in each Mono theme, from the mono-white and mono-black folders inside
 *             resources/thumbnails, each named like the Vibrant picture it stands in for, kept only for
 *             pictures with no mask
 *   masks     the square panel masks from resources/thumbnails/masks.json, headed and bare
 *   round     the round watch's strip for each panel at each size, from resources/round, the strips
 *             shot in each Mono theme from the same folders inside it, kept only for strips with no mask,
 *             the round masks from its masks.json, and the bare face under them
 *             for a face that draws more than its panels
 *
 * The settings rows are not here. The phone hands the app the page as it folds it each time the
 * settings open, with the plugin choices and notes added, so the rows come from that.
 *
 * config.ts imports generated JavaScript, JSON, and TypeScript without extensions, which node cannot load
 * on its own, so esbuild bundles it for node first and the bundle is read back.
 *
 * Re-run after changing the panels or their pictures:
 *   paf gen <face> settings-data
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import * as prettier from 'prettier';
import { faceDir } from '../../../paf/tools/shared/faces.ts';
import { isMainScript } from '../../../paf/tools/shared/entry.ts';
import { allItems } from '../../../paf/ts/clay/rows.ts';
import type { ClayConfigItem } from '../../../paf/ts/clay/types.ts';
import { MONO_SETS } from '../../settings-app/data.ts';
import type { MonoFiles, PanelMasks } from '../../settings-app/data.ts';
import type { MaskIndex } from '../../../paf/plugins/thumbnails/masks/mask-file.ts';

/** The fields of a module option the app reads. The thumbnails and other heavy fields stay behind. */
const MODULE_FIELDS = ['value', 'label', 'sizes', 'group', 'vibrant', 'vibrantValue', 'vibrantIcon', 'themeRows', 'alwaysHeaderless', 'colourOf', 'inner'];

/** Where the face's generated data lands. */
export function outPath(face: string): string {
  return path.join(faceDir(face), 'src', 'settings-app', 'settings-data.g.ts');
}

/**
 * Bundles the face's config.ts and its module meta for node and loads them.
 *
 * @param face The face's name.
 * @return The config array, the module meta, and the thumbnail sizes.
 */
export async function loadFace(face: string): Promise<{ config: unknown[]; meta: Record<string, { slug?: string }>; sizes: string[] }> {
  const dir = faceDir(face);
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'settings-data-'));
  const entry = path.join(temp, 'entry.ts');
  const out = path.join(temp, 'entry.cjs');
  const slash = (file: string) => file.split(path.sep).join('/');

  fs.writeFileSync(
    entry,
    [
      `export { default as config } from '${slash(path.join(dir, 'src', 'pkjs', 'config'))}';`,
      `export { default as meta, thumbnailSizes as sizes } from '${slash(path.join(dir, 'src', 'pkjs', 'clay', 'module-meta'))}';`,
    ].join('\n')
  );

  try {
    await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'error', loader: { '.png': 'empty' } });

    const loaded = createRequire(import.meta.url)(out);

    return { config: loaded.config, meta: loaded.meta, sizes: loaded.sizes };
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

/** Every row on the page, as plain objects, since the builders' rows hold fields ClayConfigItem does not name. */
function rowsOf(config: unknown[]): Record<string, unknown>[] {
  return allItems(config as ClayConfigItem[]) as unknown as Record<string, unknown>[];
}

/**
 * The face's panels, from the layout builder's own option list, cut to the fields the app reads.
 *
 * @param config The face's config array.
 * @return The panels, Empty left out.
 */
export function modulesOf(config: unknown[]): Record<string, unknown>[] {
  const builder = rowsOf(config).find((item) => item.type === 'layoutBuilder');
  const options = builder && Array.isArray(builder.moduleOptions) ? (builder.moduleOptions as Record<string, unknown>[]) : [];

  return options
    .filter((option) => option.value !== 0)
    .map((option) => Object.fromEntries(MODULE_FIELDS.filter((field) => option[field] !== undefined).map((field) => [field, option[field]])));
}

/**
 * The picture file for each panel at each size it has one for, keyed by the panel's label.
 *
 * @param meta The face's module meta, whose slug names each file.
 * @param sizes The sizes the face has room for.
 * @param files The file names in resources/thumbnails.
 * @return The file for each label and size.
 */
export function picturesOf(meta: Record<string, { slug?: string }>, sizes: string[], files: string[]): Record<string, Record<string, string>> {
  const pictures: Record<string, Record<string, string>> = {};

  for (const label of Object.keys(meta)) {
    const slug = meta[label].slug;

    for (const size of sizes) {
      const file = `${slug}-${size}.png`;

      if (slug && files.includes(file)) {
        pictures[label] = { ...pictures[label], [size]: file };
      }
    }
  }

  return pictures;
}

/** The id of the face's first Plugin panel, which the colour editor row carries. A face without one stops the run. */
export function pluginFirstIdOf(config: unknown[]): number {
  const editor = rowsOf(config).find((item) => item.type === 'themeBuilder');

  if (!editor || typeof editor.pluginFirstId !== 'number') {
    throw new Error('the colour editor row carries no pluginFirstId, so the page cannot number Plugin panels');
  }

  return editor.pluginFirstId;
}

/** The bare round face's picture beside the strips. */
const ROUND_FACE = 'face.png';

/**
 * The name the settings page asset serves the bare round face under. An asset name holds no slash, so the face
 * gets one of its own rather than coming in with the whole round folder and every strip in it.
 */
const ROUND_FACE_ASSET = 'round-face.png';

/** The file names in a folder, sorted, or none for a folder the face does not have. */
function filesIn(dir: string): string[] {
  return fs.existsSync(dir) ? fs.readdirSync(dir).sort() : [];
}

/**
 * The pictures in each Mono folder inside a picture folder.
 *
 * A shot is listed only when its Vibrant picture is listed too, since the page swaps a Mono shot in for the
 * Vibrant picture it has already picked. A face with no Mono folders lists none, and the page tones the
 * Vibrant pictures grey in their place.
 *
 * @param dir The folder of the Vibrant pictures.
 * @param pictures The Vibrant pictures listed for it.
 * @return The files in each Mono folder, sorted.
 */
export function monoOf(dir: string, pictures: Record<string, Record<string, string>>): MonoFiles {
  const listed = new Set(Object.values(pictures).flatMap((sizes) => Object.values(sizes)));
  const each = (set: string) => filesIn(path.join(dir, set)).filter((file) => listed.has(file));

  return Object.fromEntries(MONO_SETS.map((set) => [set, each(set)])) as MonoFiles;
}

/**
 * The face's panel masks on one watch. A face needs its masks shot before its settings data can be made, since
 * the page paints every masked picture.
 *
 * @param dir The face's resources/thumbnails or resources/round.
 * @return The formulas, and each mask's index table, headed and bare on the square watch.
 */
export function masksOf(dir: string): PanelMasks {
  const file = path.join(dir, 'masks.json');

  if (!fs.existsSync(file)) {
    throw new Error(file + ' is missing. Shoot the panel masks before making the settings data.');
  }

  const index: MaskIndex = JSON.parse(fs.readFileSync(file, 'utf8'));

  return { formulas: index.formulas, files: index.files };
}

/**
 * The Mono shots the page still shows. The page paints a masked panel in every theme, so only a
 * picture with no headed mask needs its Mono shot.
 *
 * @param mono The files in each Mono folder.
 * @param masks The face's masks on the same watch.
 * @return The files in each Mono folder the page shows.
 */
export function unmaskedMono(mono: MonoFiles, masks: PanelMasks): MonoFiles {
  const shown = (file: string) => !masks.files['mask/' + file];

  return Object.fromEntries(MONO_SETS.map((set) => [set, mono[set].filter(shown)])) as MonoFiles;
}

/**
 * The generated file's text.
 *
 * @param face The face's name.
 * @return The TypeScript to write.
 */
export async function generate(face: string): Promise<string> {
  const { config, meta, sizes } = await loadFace(face);
  const thumbs = path.join(faceDir(face), 'resources', 'thumbnails');
  const round = path.join(faceDir(face), 'resources', 'round');
  const strips = filesIn(round);
  const pictures = picturesOf(meta, sizes, filesIn(thumbs));
  const masks = masksOf(thumbs);
  const roundPictures = picturesOf(meta, sizes, strips);
  const roundMasks = masksOf(round);
  const data = {
    pluginFirstId: pluginFirstIdOf(config),
    modules: modulesOf(config),
    pictures,
    mono: unmaskedMono(monoOf(thumbs, pictures), masks),
    masks,
    round: {
      pictures: roundPictures,
      mono: unmaskedMono(monoOf(round, roundPictures), roundMasks),
      masks: roundMasks,
      face: strips.includes(ROUND_FACE) ? ROUND_FACE_ASSET : null,
    },
  };

  const text = [
    '// generated by core/tools/settings-data/generate-settings-data.ts',
    '// do not edit by hand: run `paf gen <face> settings-data` after changing the panels or their pictures',
    "import type { SettingsData } from '../../../core/settings-app/data';",
    '',
    `const data: SettingsData = ${JSON.stringify(data, null, 2)};`,
    '',
    'export default data;',
    '',
  ].join('\n');

  // written in the house style the lint checks, single quotes and trailing commas, so it passes as hand written code does
  return prettier.format(text, { parser: 'typescript', singleQuote: true, trailingComma: 'all', printWidth: 160 });
}

if (isMainScript(import.meta)) {
  const face = process.argv[2];

  if (!face) {
    throw new Error('usage: generate-settings-data.ts <face>');
  }

  const out = outPath(face);

  generate(face).then((text) => {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, text);
    console.log('wrote ' + path.relative(faceDir(face), out));
  });
}
