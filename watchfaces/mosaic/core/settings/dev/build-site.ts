#!/usr/bin/env node
/**
 * Builds each mosaic face's settings page for the settings site, in a folder of its own.
 *
 *   npm run settings:site -- [face...] [--out <folder>] [--serve] [--port <port>]
 *
 * With no face named it builds every face in the unit that has a settingsPage. Each lands in
 * <folder>/<face>/ with its pictures, its folded page for each watch, its README banner, and a site.json
 * the site's home page reads, by default under targets/settings-site/. Every path in it is relative, so it
 * works under any Pages path. The pebble-watchface-configuration repo runs this for each face at its release
 * tag, copies the face's folder into the site, and writes the home page. --serve then serves the folder at
 * /pebble-watchface-configuration/ on the port, 8080 by default, the path GitHub Pages serves the site from.
 *
 * Each page runs the settings app on the browser host with no made up plugins or picks, and keeps its
 * settings in the visitor's browser. Each reads the store's plugin list from the site's root. The build puts
 * the small sample list there when the folder has none, and the pebble-watchface-configuration repo takes the
 * whole list from the store into the same file. It runs in WSL with the rest of the unit's tools.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { isMainScript } from '../../../paf/tools/shared/entry.ts';
import { faceDir, listFaceNames } from '../../../paf/tools/shared/faces.ts';
import { buildDev, readAppinfo } from './build-dev.ts';
import { BANNER_FILE, CATALOGUE_FILE, SITE_FILE, sitePageFile } from './site-files.ts';
import type { SiteFace } from './site-files.ts';
import { foldedPages } from './site-pages.ts';

/** The path GitHub Pages serves the settings site from, which --serve copies. */
const BASE = '/pebble-watchface-configuration/';

/** This repo's root, five folders up from this file, where the README banners are. */
const THIS_REPO = path.resolve(import.meta.dirname, '..', '..', '..', '..', '..');

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

/** The whole folder's size on disk, and how many files it holds. */
function folderSize(dir: string): { bytes: number; files: number } {
  let bytes = 0;
  let files = 0;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true, recursive: true })) {
    if (entry.isFile()) {
      bytes += fs.statSync(path.join(entry.parentPath, entry.name)).size;
      files += 1;
    }
  }

  return { bytes, files };
}

/**
 * Builds each face's page into the site folder. A face whose settings are still Clay is skipped, since
 * the site names every face in a unit that has the site build.
 *
 * @param faces The faces to build.
 * @param out The site folder.
 */
export async function buildSite(faces: string[], out: string): Promise<void> {
  for (const face of faces) {
    const dir = path.join(out, face);
    const appinfo = readAppinfo(face);

    if (appinfo.settingsPage === undefined) {
      console.log(`${face} has no settings page of its own, so the site leaves it out`);
      continue;
    }

    const site: SiteFace = { name: appinfo.displayName, version: appinfo.version, platforms: appinfo.targetPlatforms };

    // a folder left from an earlier build could hold pictures this release no longer has
    fs.rmSync(dir, { recursive: true, force: true });
    await buildDev(face, dir, { entry: path.join(import.meta.dirname, 'site-entry.tsx') });

    for (const [platform, page] of Object.entries(await foldedPages(face, site.platforms))) {
      fs.writeFileSync(path.join(dir, sitePageFile(platform)), JSON.stringify(page));
    }

    const banner = path.join(THIS_REPO, '.github', 'images', path.basename(faceDir(face)), BANNER_FILE);

    if (fs.existsSync(banner)) {
      fs.copyFileSync(banner, path.join(dir, BANNER_FILE));
    }

    fs.writeFileSync(path.join(dir, SITE_FILE), JSON.stringify(site, null, 2) + '\n');
  }

  // the faces read the store's plugin list from the site's root, and a whole list taken there earlier is left as it is
  if (!fs.existsSync(path.join(out, CATALOGUE_FILE))) {
    fs.copyFileSync(path.join(import.meta.dirname, 'plugin-catalogue.sample.json'), path.join(out, CATALOGUE_FILE));
  }

  const { bytes, files } = folderSize(out);

  console.log(`the site in ${out} holds ${files} files, ${(bytes / 1024 / 1024).toFixed(1)} MB`);
}

/** Serves the folder at BASE, the way GitHub Pages serves the site, until the process is stopped. */
function serve(out: string, port: number): void {
  const server = http.createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost');

    if (!url.pathname.startsWith(BASE)) {
      response.writeHead(302, { location: BASE }).end();
      return;
    }

    let file: string;

    try {
      file = path.join(out, decodeURIComponent(url.pathname.slice(BASE.length)));
    } catch {
      response.writeHead(400).end('bad address');
      return;
    }

    if (path.relative(out, file).startsWith('..') || !fs.existsSync(file)) {
      response.writeHead(404).end('not found');
      return;
    }

    // Pages sends a folder without its slash to the folder with it, which the page's relative links need
    if (fs.statSync(file).isDirectory()) {
      if (!url.pathname.endsWith('/')) {
        response.writeHead(301, { location: url.pathname + '/' + url.search }).end();
        return;
      }

      serveFile(path.join(file, 'index.html'), response);
      return;
    }

    serveFile(file, response);
  });

  // only this computer can open it, and WSL still hands it to the Windows browser
  // the folder has no home page of its own, so it names each face's page
  server.listen(port, '127.0.0.1', () => {
    for (const face of fs.readdirSync(out).filter((name) => fs.existsSync(path.join(out, name, SITE_FILE)))) {
      console.log(`serving ${face} at http://localhost:${port}${BASE}${face}/`);
    }
  });
}

/** Sends one file, or a 404 when it is not there. */
function serveFile(file: string, response: http.ServerResponse): void {
  if (!fs.existsSync(file)) {
    response.writeHead(404).end('not found');
    return;
  }

  response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(response);
}

if (isMainScript(import.meta)) {
  const args = process.argv.slice(2);
  const valueOf = (flag: string) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
  const named = args.filter((arg, index) => !arg.startsWith('--') && args[index - 1] !== '--out' && args[index - 1] !== '--port');
  const faces = named.length > 0 ? named : listFaceNames();
  const out = path.resolve(valueOf('--out') ?? path.join(import.meta.dirname, '..', '..', '..', 'targets', 'settings-site'));

  if (faces.length === 0) {
    throw new Error('usage: build-site.ts [face...] [--out <folder>] [--serve] [--port <port>]');
  }

  buildSite(faces, out).then(() => {
    if (args.includes('--serve')) {
      serve(out, Number(valueOf('--port') ?? 8080));
    }
  });
}
