#!/usr/bin/env node
/**
 * Builds a face's settings app as a page to click through in a browser, on the browser host with the made
 * up phone in fixture.ts.
 *
 *   npm run settings:dev -- <face> [--out <folder>] [--watch]
 *
 * It writes index.html, app.js, app.css, and the face's panel pictures into the folder, by default
 * targets/settings-dev/<face>/, and reports each file's size and gzipped size. The pictures are the ones the
 * face's settingsPage.assets names, under the names the phone serves them by, so Chrome asks for what the phone
 * would. Serve the folder with any static server and open index.html. --watch rebuilds on every change.
 *
 * It runs in WSL with the rest of the unit's tools, since esbuild's binary there is the Linux one.
 */
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { context } from 'esbuild';
import type { Plugin } from 'esbuild';
import { faceDir } from '../../../paf/tools/shared/faces.ts';
import { isMainScript } from '../../../paf/tools/shared/entry.ts';
import { readSettingsPage } from '../../../paf/tools/manifest/build-manifests.ts';
import { pageAssetFiles } from '../../../paf/tools/pkjs/own-page.ts';
import { sassPlugin } from '../../tools/settings-page/page-plugins.ts';
import { CATALOGUE_FILE } from './site-files.ts';

const SETTINGS = path.resolve(import.meta.dirname, '..');

/** Points the dev entry's `face:setup` and `face:config` at the face. */
function facePlugin(face: string): Plugin {
  const dir = faceDir(face);

  return {
    name: 'face',
    setup(build) {
      build.onResolve({ filter: /^face:setup$/ }, () => ({ path: path.join(dir, 'src', 'settings', 'main.ts') }));
      build.onResolve({ filter: /^face:config$/ }, () => ({ path: path.join(dir, 'src', 'pkjs', 'config.ts') }));
    },
  };
}

/**
 * The page around the app. Its links carry the build's time, so a plain reload fetches the new app rather
 * than one the browser kept from an earlier build.
 */
function pageHtml(title: string): string {
  const version = Date.now().toString(36);

  return [
    '<!DOCTYPE html>',
    '<html lang="en-CA">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    `<title>${title}</title>`,
    `<link rel="stylesheet" href="app.css?v=${version}">`,
    '</head>',
    '<body>',
    '<div id="app"></div>',
    `<script src="app.js?v=${version}"></script>`,
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

/** Each file's size, and gzipped, for the report. */
function sizes(out: string): string[] {
  return ['app.js', 'app.css', 'index.html'].map((file) => {
    const bytes = fs.readFileSync(path.join(out, file));

    return `${file}: ${(bytes.length / 1024).toFixed(1)} KB, ${(gzipSync(bytes).length / 1024).toFixed(1)} KB gzipped`;
  });
}

/**
 * The face's appinfo, with the fields the page and site builds read.
 *
 * @param face The face.
 * @return Its appinfo.
 */
export function readAppinfo(face: string): { displayName: string; version: string; targetPlatforms: string[]; settingsPage?: unknown } {
  return JSON.parse(fs.readFileSync(path.join(faceDir(face), 'pebble.appinfo.json'), 'utf8'));
}

/** Copies every picture the face's settingsPage.assets serves into the folder, each under the name the page asks for. */
function copyPictures(face: string, out: string): void {
  const page = readSettingsPage(readAppinfo(face), face, faceDir(face));

  for (const [name, file] of Object.entries(pageAssetFiles(page ? page.assets : [], face))) {
    fs.mkdirSync(path.dirname(path.join(out, name)), { recursive: true });
    fs.copyFileSync(file, path.join(out, name));
  }
}

/** What a build of the page can change. */
export interface BuildOptions {
  /** Whether to keep rebuilding on every change. */
  watch?: boolean;
  /** The app's entry, by default the dev page with its watch log. */
  entry?: string;
}

/**
 * Builds the page once, or keeps building it while --watch is on.
 *
 * @param face The face.
 * @param out The folder to write into.
 * @param options Whether to keep rebuilding, and the entry to build from.
 */
export async function buildDev(face: string, out: string, options: BuildOptions = {}): Promise<void> {
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'index.html'), pageHtml(readAppinfo(face).displayName + ' Settings'));
  copyPictures(face, out);

  // the dev page's ?site reads the sample store list beside it. the site build puts its list at the site's root
  if (!options.entry) {
    fs.copyFileSync(path.join(SETTINGS, 'dev', 'plugin-catalogue.sample.json'), path.join(out, CATALOGUE_FILE));
  }

  const built = await context({
    entryPoints: { app: options.entry ?? path.join(SETTINGS, 'dev', 'dev-entry.tsx') },
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'es2019',
    jsx: 'automatic',
    jsxImportSource: 'preact',
    outdir: out,
    logLevel: 'warning',
    loader: { '.png': 'empty', '.json': 'json' },
    plugins: [sassPlugin, facePlugin(face)],
  });

  await built.rebuild();
  console.log(`built ${face}'s settings into ${out}`);
  sizes(out).forEach((line) => console.log('  ' + line));

  if (options.watch) {
    await built.watch();
    console.log('watching for changes');
  } else {
    await built.dispose();
  }
}

if (isMainScript(import.meta)) {
  const args = process.argv.slice(2);
  const face = args.find((arg) => !arg.startsWith('--') && args[args.indexOf(arg) - 1] !== '--out');
  const outAt = args.indexOf('--out');

  if (!face) {
    throw new Error('usage: build-dev.ts <face> [--out <folder>] [--watch]');
  }

  const out = outAt >= 0 ? path.resolve(args[outAt + 1]) : path.join(faceDir(face), '..', 'targets', 'settings-dev', face);

  buildDev(face, out, { watch: args.includes('--watch') });
}
