/**
 * Shoots every page, sheet, and editor of the built dev page, on both faces and both watches, at a phone's
 * size and a desktop's, so a later step can show it changed no pixel. With --against it compares each shot
 * with the same one in another folder and says which differ.
 *
 *   node src/settings-app/testing/baseline/shots.ts --playwright <node_modules> --out <folder> [--against <folder>]
 *     [--pages <folder>] [--chromium <exe>] [--port <n>] [--only <face-platform-size>]
 *
 * It serves the dev pages from --pages, by default the unit's targets/settings-dev/, where npm run
 * settings:dev writes each face. Build both first. Playwright is not one of the unit's dependencies, so
 * --playwright names a node_modules folder that holds it, and --chromium a Chromium to drive when that
 * Playwright's own is not installed.
 *
 * Each run starts from an empty browser and taps through the same walk. The page's clock is Playwright's, fixed
 * and moved on by hand, and CSS animations and transitions are cut to nothing, so a toast or a fade lands the
 * same on every run. A page taller than the screen is shot once per screenful as it scrolls.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { isMainScript } from '../../../../paf/tools/shared/entry.ts';

/** The moment the page's clock starts at, the same summer afternoon the recorded saves run at. */
const NOW = Date.UTC(2026, 6, 1, 17, 0);

/** How far the clock moves after each tap, past the made up phone's slowest answer. */
const SETTLE_MS = 1500;

/** How long a real wait for the browser's frames lasts, in ms. */
const FRAME_WAIT_MS = 60;

/** How many frame waits a settle spends waiting for open requests and pictures before it shoots anyway. */
const LOAD_TRIES = 100;

/** The most screenfuls one shot takes as it scrolls. */
const MAX_SCROLLS = 16;

/** How much of the last screenful the next one shows again, so nothing falls between two shots. */
const OVERLAP = 80;

/** The sizes shot: a phone, and a desktop wide enough for the docked watch. */
const SIZES = [
  { name: 'phone', width: 390, height: 844, scale: 2, mobile: true },
  { name: 'desktop', width: 1440, height: 900, scale: 1, mobile: false },
];

const FACES = ['gridlock', 'sidereel'];
const PLATFORMS = ['emery', 'gabbro'];

/** Cuts every animation and transition to its end, and hides the text caret, so a shot never catches one midway. */
const STILL_CSS = '*, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; transition-duration: 0s !important; transition-delay: 0s !important; caret-color: transparent !important; }';

/** The command line, as flags with a value each. */
function flags(): Record<string, string> {
  const args = process.argv.slice(2);
  const out: Record<string, string> = {};

  for (let index = 0; index < args.length; index += 2) {
    out[args[index].replace(/^--/, '')] = args[index + 1];
  }

  return out;
}

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp' };

/**
 * The file a request asks for under the served folder, or why it gets none. A path that climbs out of the folder,
 * such as /../secret, is turned away, so the server only ever hands over the built pages.
 *
 * @param root The folder being served.
 * @param url The request's address, with any query.
 * @return The file's full path, or the status to answer with: 400 for a bad escape, 403 for a path outside.
 */
export function servedFile(root: string, url: string): string | 400 | 403 {
  let wanted: string;

  try {
    wanted = decodeURIComponent(url.split('?')[0]);
  } catch {
    return 400;
  }

  const base = path.resolve(root);
  const file = path.resolve(base, '.' + (wanted.startsWith('/') ? wanted : '/' + wanted));

  return file === base || file.startsWith(base + path.sep) ? file : 403;
}

/** Serves a folder of built pages on a port, on this machine only, with nothing cached. */
function serve(root: string, port: number): Promise<http.Server> {
  const server = http.createServer((request, response) => {
    const found = servedFile(root, request.url || '/');

    if (typeof found === 'number') {
      response.writeHead(found);
      response.end();
      return;
    }

    let file = found;

    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      file = path.join(file, 'index.html');
    }

    if (!fs.existsSync(file)) {
      response.writeHead(404);
      response.end();
      return;
    }

    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(response);
  });

  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

// Playwright comes from outside the unit, so its page is typed loosely here
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PwPage = any;

/** One walk: a face on a watch at a size, shooting into its own folder. */
class Walk {
  page: PwPage;
  folder: string;
  count = 0;
  missed: string[] = [];
  /** The requests the page has open, so a settle waits for the pictures a tap asked for. */
  open = 0;

  constructor(page: PwPage, folder: string) {
    this.page = page;
    this.folder = folder;
    page.on('request', () => {
      this.open += 1;
    });
    page.on('requestfinished', () => {
      this.open -= 1;
    });
    page.on('requestfailed', () => {
      this.open -= 1;
    });
  }

  /** Waits in real time until no request is open and every picture on the page has loaded, or gives up after a while. */
  async loaded(): Promise<void> {
    for (let tries = 0; tries < LOAD_TRIES; tries++) {
      const pictures = await this.page.evaluate(() => Array.from(document.images).every((image) => image.complete));

      if (this.open <= 0 && pictures) {
        return;
      }

      await this.page.waitForTimeout(FRAME_WAIT_MS);
    }
  }

  /**
   * Lets the browser draw a few real frames. A scroll or a resize reaches the page on the next real frame, and the
   * page's own clock does not move it, so a handler waiting on one would run after the shot without this.
   */
  async frames(): Promise<void> {
    await this.page.waitForTimeout(FRAME_WAIT_MS);
    await this.page.clock.runFor(100);
    await this.page.waitForTimeout(FRAME_WAIT_MS);
  }

  /** Moves the page's clock on, then waits for the pictures, fonts, and frames the move asked for. */
  async settle(ms = SETTLE_MS): Promise<void> {
    await this.frames();
    await this.page.clock.runFor(ms);
    await this.loaded();
    await this.page.evaluate(() => document.fonts.ready);
    await this.frames();
    await this.loaded();
  }

  /** Taps the first visible element a selector picks, with this text when given, or notes it missing. */
  async tap(selector: string, text?: string | RegExp): Promise<boolean> {
    let found = this.page.locator(selector).filter({ visible: true });

    if (text !== undefined) {
      found = found.filter({ hasText: text });
    }

    if ((await found.count()) === 0) {
      this.missed.push(selector + (text === undefined ? '' : ' ' + String(text)));
      return false;
    }

    await found.first().click();
    await this.settle();
    return true;
  }

  /** Shoots the screen, once per screenful of whatever scrolls on top: a sheet, a page, or Build. */
  async shoot(name: string): Promise<void> {
    this.count += 1;

    const base = String(this.count).padStart(2, '0') + '-' + name;
    const screens = await this.page.evaluate(
      ({ overlap, most }: { overlap: number; most: number }) => {
        const scrolls = (element: Element) => element.scrollHeight > element.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(element).overflowY);
        const sheets = Array.from(document.querySelectorAll('.sheet'));
        const sheet = sheets[sheets.length - 1];
        const page = Array.from(document.querySelectorAll('.page')).filter((each) => !each.classList.contains('is-away') && each.getClientRects().length > 0).pop();
        let scroller: Element | null;

        if (sheet) {
          scroller = [sheet, ...Array.from(sheet.querySelectorAll('*'))].find(scrolls) || null;
        } else if (page) {
          scroller = scrolls(page) ? page : null;
        } else {
          scroller = document.scrollingElement;
        }

        const element = scroller as HTMLElement | null;

        (window as unknown as { shotScroller: HTMLElement | null }).shotScroller = element;

        if (!element || element.scrollHeight <= element.clientHeight + 1) {
          return 1;
        }

        return Math.min(most, Math.ceil((element.scrollHeight - element.clientHeight) / (element.clientHeight - overlap)) + 1);
      },
      { overlap: OVERLAP, most: MAX_SCROLLS }
    );

    for (let screen = 0; screen < screens; screen++) {
      await this.page.evaluate(
        ({ at, overlap }: { at: number; overlap: number }) => {
          const element = (window as unknown as { shotScroller: HTMLElement | null }).shotScroller;

          if (element) {
            element.scrollTop = at * (element.clientHeight - overlap);
          }
        },
        { at: screen, overlap: OVERLAP }
      );
      await this.frames();
      await this.page.screenshot({ path: path.join(this.folder, base + (screens > 1 ? '-' + String(screen + 1).padStart(2, '0') : '') + '.png') });
    }

    // the next shot starts from the top, as the wearer finds a page they open again
    await this.page.evaluate(() => {
      const element = (window as unknown as { shotScroller: HTMLElement | null }).shotScroller;

      if (element) {
        element.scrollTop = 0;
      }
    });
  }

  /** Closes the sheet on top with its own close button. */
  async closeSheet(): Promise<void> {
    await this.tap('.sheet-close');
  }
}

/** The walk itself: every page, sheet, and editor in a fixed order, from a fresh browser. */
async function walk(run: Walk, face: string): Promise<void> {
  await run.shoot('build');

  // the placed panel's sheet, its colour picker, and the panel picker it swaps through
  await run.tap('.watch-preview-panel');
  await run.shoot('panel-sheet');
  await run.tap('.panel-editor-link');
  await run.shoot('panel-colour-picker');
  await run.tap('.colour-picker-button:not(.is-primary)');
  await run.tap('.panel-editor-foot-button', /Swap Panel/);
  await run.shoot('swap-picker');
  await run.closeSheet();
  await run.closeSheet();

  // a panel taken off leaves an open spot, whose picker is the other way in
  await run.tap('.watch-preview-panel');
  await run.tap('.panel-editor-foot-button.is-danger');
  await run.shoot('removed-toast');
  await run.tap('.watch-preview-spot-box');
  await run.shoot('spot-picker');
  await run.closeSheet();

  // the palette's other sizes and its whole list
  await run.tap('.palette-size', /Big/);
  await run.shoot('palette-big');
  await run.tap('.palette-all');
  await run.shoot('palette-all');

  await run.tap('.status-bar-pill');
  await run.shoot('layouts-sheet');
  await run.closeSheet();

  await run.tap('.tab-bar-tab', 'Plugins');
  await run.shoot('plugins-complications');
  await run.tap('.plugin-area-edit.is-end');
  await run.shoot('complication-editor');
  await run.tap('.page-back');
  await run.tap('.plugin-area-tab', /Plugin Panels/);
  await run.shoot('plugins-plugins');
  await run.tap('.plugin-area-new');
  await run.shoot('plugin-editor-new');
  await run.tap('.plugin-editor-plugin-name');
  await run.tap('.plugin-editor-field');
  await run.shoot('plugin-editor-field-picked');
  await run.tap('.page-back');
  await run.shoot('plugin-editor-leave');

  await run.tap('.tab-bar-tab', 'Look');
  await run.shoot('look');
  await run.tap('.colours-row');
  await run.shoot('look-colour-picker');
  await run.tap('.colour-picker-button:not(.is-primary)');

  await run.tap('.tab-bar-tab', 'Settings');
  await run.shoot('settings');
  await run.tap('.backup-card-button', 'Import Settings');
  await run.shoot('backup-import');
  await run.closeSheet();
  await run.tap('.backup-card-button', 'Export All Settings');
  await run.shoot('backup-export');
  await run.closeSheet();

  if (face === 'sidereel') {
    await run.tap('.tab-bar-tab', 'Look');
    await run.tap('[role="switch"][aria-label="Custom Face Colours"]');
    await run.tap('.settings-rows-colour');
    await run.shoot('face-colour-picker');
    await run.tap('.colour-picker-button:not(.is-primary)');
  }

  await run.tap('.tab-bar-tab', 'Build');
  await run.shoot('build-after');
}

/**
 * Compares two shots pixel by pixel in the browser, and writes a picture of where they differ.
 *
 * @return How many pixels differ, or -1 when the two are not the same size.
 */
async function differ(page: PwPage, a: string, b: string, out: string): Promise<number> {
  const data = (file: string) => 'data:image/png;base64,' + fs.readFileSync(file).toString('base64');
  const result = await page.evaluate(
    async ({ left, right }: { left: string; right: string }) => {
      const load = (source: string) =>
        new Promise<HTMLImageElement>((resolve) => {
          const image = new Image();

          image.onload = () => resolve(image);
          image.src = source;
        });
      const [one, two] = await Promise.all([load(left), load(right)]);

      if (one.width !== two.width || one.height !== two.height) {
        return { count: -1, picture: '' };
      }

      const pixels = (image: HTMLImageElement) => {
        const canvas = document.createElement('canvas');

        canvas.width = image.width;
        canvas.height = image.height;

        const context = canvas.getContext('2d') as CanvasRenderingContext2D;

        context.drawImage(image, 0, 0);

        return { canvas, context, data: context.getImageData(0, 0, image.width, image.height) };
      };
      const first = pixels(one);
      const second = pixels(two).data.data;
      let count = 0;

      for (let index = 0; index < second.length; index += 4) {
        const same = first.data.data[index] === second[index] && first.data.data[index + 1] === second[index + 1] && first.data.data[index + 2] === second[index + 2];

        if (!same) {
          count += 1;
        }

        // the picture greys what matches and paints what differs red
        const grey = same ? Math.round((first.data.data[index] + first.data.data[index + 1] + first.data.data[index + 2]) / 9) + 170 : 0;

        first.data.data[index] = same ? grey : 255;
        first.data.data[index + 1] = same ? grey : 0;
        first.data.data[index + 2] = same ? grey : 0;
      }

      first.context.putImageData(first.data, 0, 0);

      return { count, picture: count > 0 ? first.canvas.toDataURL('image/png') : '' };
    },
    { left: data(a), right: data(b) }
  );

  if (result.picture) {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, Buffer.from(result.picture.split(',')[1], 'base64'));
  }

  return result.count;
}

/** Every png under a folder, by its path from the folder. */
function shotsIn(folder: string): string[] {
  if (!fs.existsSync(folder)) {
    return [];
  }

  return fs
    .readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.png') && !file.startsWith('diff' + path.sep))
    .map((file) => file.split(path.sep).join('/'))
    .sort();
}

async function main(): Promise<void> {
  const args = flags();

  if (!args.playwright || !args.out) {
    throw new Error('usage: shots.ts --playwright <node_modules> --out <folder> [--against <folder>] [--pages <folder>] [--chromium <exe>] [--port <n>] [--only <face-platform-size>]');
  }

  const unit = path.resolve(import.meta.dirname, '../../../..');
  const pages = path.resolve(args.pages || path.join(unit, 'targets', 'settings-dev'));
  const out = path.resolve(args.out);
  const port = Number(args.port || 8860);
  const { chromium } = createRequire(path.join(path.resolve(args.playwright), 'x.js'))('playwright');
  const server = await serve(pages, port);
  const browser = await chromium.launch(args.chromium ? { executablePath: args.chromium } : {});
  const report: Record<string, { shots: number; missed: string[]; errors: string[] }> = {};

  try {
    for (const face of FACES) {
      for (const platform of PLATFORMS) {
        for (const size of SIZES) {
          const tag = face + '-' + platform + '-' + size.name;

          if (args.only && args.only !== tag) {
            continue;
          }

          const folder = path.join(out, tag);
          const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: size.scale, isMobile: size.mobile, hasTouch: size.mobile, reducedMotion: 'reduce', locale: 'en-CA', timezoneId: 'America/Toronto' });
          const errors: string[] = [];

          // shots already there are kept, since a baseline is the only copy of what the page looked like
          if (shotsIn(folder).length > 0) {
            throw new Error(folder + ' already holds shots. Pick another --out folder.');
          }

          fs.mkdirSync(folder, { recursive: true });
          await context.clock.install({ time: NOW });

          const page = await context.newPage();

          page.on('pageerror', (error: Error) => errors.push(String(error)));
          await page.goto(`http://127.0.0.1:${port}/${face}/index.html?platform=${platform}`);
          await page.addStyleTag({ content: STILL_CSS });

          const run = new Walk(page, folder);

          await run.settle();
          await walk(run, face);
          report[tag] = { shots: shotsIn(folder).length, missed: run.missed, errors };
          console.log(tag + ': ' + report[tag].shots + ' shots' + (run.missed.length ? ', missed ' + run.missed.join('; ') : '') + (errors.length ? ', errors ' + errors.join('; ') : ''));
          await context.close();
        }
      }
    }

    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');

    if (args.against) {
      const against = path.resolve(args.against);
      const page = await browser.newPage();
      const picked = (file: string) => !args.only || file.startsWith(args.only + '/');
      const mine = shotsIn(out).filter(picked);
      const theirs = shotsIn(against).filter(picked);
      const lines: string[] = [];
      const baseline = path.join(against, 'report.json');
      const before: typeof report = fs.existsSync(baseline) ? JSON.parse(fs.readFileSync(baseline, 'utf8')) : {};

      // a walk that threw, or missed a tap the baseline made, can still shoot the same pixels, so both count
      for (const [tag, now] of Object.entries(report)) {
        for (const error of now.errors) {
          lines.push('page error in ' + tag + ': ' + error);
        }

        if (before[tag] && JSON.stringify(before[tag].missed) !== JSON.stringify(now.missed)) {
          lines.push('missed taps changed in ' + tag + ': ' + (now.missed.join('; ') || 'none') + ', was ' + (before[tag].missed.join('; ') || 'none'));
        }
      }

      for (const file of theirs.filter((each) => !mine.includes(each))) {
        lines.push('missing: ' + file);
      }

      for (const file of mine.filter((each) => !theirs.includes(each))) {
        lines.push('new: ' + file);
      }

      for (const file of mine.filter((each) => theirs.includes(each))) {
        const a = path.join(against, file);
        const b = path.join(out, file);

        if (Buffer.compare(fs.readFileSync(a), fs.readFileSync(b)) === 0) {
          continue;
        }

        const count = await differ(page, a, b, path.join(out, 'diff', file));

        if (count !== 0) {
          lines.push((count < 0 ? 'resized: ' : count + ' pixels differ: ') + file);
        }
      }

      console.log(lines.length === 0 ? `no difference across ${mine.length} shots` : lines.join('\n'));
      process.exitCode = lines.length === 0 ? 0 : 1;
    }
  } finally {
    await browser.close();
    server.close();
  }
}

if (isMainScript(import.meta)) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
