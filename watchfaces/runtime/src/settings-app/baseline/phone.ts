/**
 * The recorded saves' phone: Runtime's own phone code, built the way the phone build builds it, running on a
 * stand-in phone, handed each save the Clay page recorded.
 *
 * preparePhone compiles the face into a sandbox of its own under targets/ and fills it the way clay-preview
 * does, so the build's swaps are there: the providers list narrows the weather rows and the plugin define
 * brings its plugin code. runScene then loads it on a fresh phone with the scene's opening kept and its
 * plugins listed, starts it with ready as the phone does, then opens the page once for each step and closes
 * it with the step's recorded save. What the phone sends the watch at the start and on each save, the page it
 * opened, and what it keeps at the end are what gets recorded.
 *
 * Clay is the real one, with one change: each page it opens is kept, so the folded page can be read. The
 * message keys are the face's own with the ones its features bring, as the build adds them, each under a
 * made up id, and the sends are read back by name. Time is fake and fixed, and nothing touches the network.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { vi } from 'vitest';
import { cleanEmit, compile, facePaths, writeTsconfig } from '../../../paf/tools/pkjs/build-pkjs.ts';
import type { FacePaths } from '../../../paf/tools/pkjs/build-pkjs.ts';
import { fillPreviewEmit } from '../../../paf/plugins/dev/clay-preview.ts';
import { forgetCompiled, messageKeysFrom, startFacts } from '../../../paf/tools/pkjs/settings-page.ts';
import { withAddedKeys } from '../../../paf/tools/manifest/feature-keys.ts';
import { displayNameOf, readAppinfo, readDefines } from '../../../paf/tools/manifest/build-manifests.ts';
import { readProviders } from '../../../paf/tools/manifest/providers.ts';
import { appinfoPath } from '../../../paf/tools/shared/faces.ts';
import { stubModuleLoad } from '../../../paf/ts/testing/module-load.ts';
import { withFakePebble } from '../../../paf/ts/testing/pebble.ts';
import { installFakeXhr } from '../../../paf/ts/testing/xhr.ts';
import { PANEL_CATALOGUE_TYPE } from '../../../paf/ts/readings/plugin-panels.ts';
import type { Scene } from './scenes.ts';

const FACE = 'runtime';
const BASELINE = import.meta.dirname;
const UNIT = path.resolve(BASELINE, '../../..');
const requireUnit = createRequire(path.join(UNIT, 'package.json'));

/** The module the phone code builds its Clay from. */
const CLAY = '@rebble/clay/src/js/index';

/** The moment every scene runs at, a summer afternoon. */
export const NOW = Date.UTC(2026, 6, 1, 17, 0);

/** How long the phone gets after each save, past the queue's answer and a feature's 250 ms refetch delay. */
const SETTLE_MS = 1000;

/** A string longer than this in the folded page is a picture, which the record keeps as a hash. */
const LONG_TEXT = 1000;

/** The compiled face and its message keys, built once for every scene. */
export interface Phone {
  paths: FacePaths;
  keys: Record<string, number>;
}

/** A value the phone sends, keeps, or reads. */
type Value = string | number | boolean | null;

/**
 * A send as the record holds it. A save, which carries SETTINGS_FRESH, is held against the save before it,
 * an ask for the watch's settings, which carries SETTINGS_REQUEST, against the ask before it, and anything
 * else, such as the weather a save sets off, against the last send of neither kind. The first of each kind
 * is whole, and each later one holds only the keys that differ, with null for one left out.
 */
export type SentRecord = Record<string, Value>;

/** One step as the record holds it: its name and every send to the watch it made. */
export interface StepRecord {
  step: string;
  sent: SentRecord[];
}

/** What a scene records. */
export interface SceneRecord {
  steps: StepRecord[];
  /** What the phone keeps once the last step is done, by its localStorage key. */
  stored: Record<string, unknown>;
}

/** What a scene's run hands back: its record, and the page the phone opened first. */
export interface SceneRun {
  record: SceneRecord;
  folded: unknown;
}

/** One recorded visit to the page: its name and the save Clay handed the phone. */
export interface PageStep {
  step: string;
  sent: unknown;
}

/**
 * Compiles Runtime's phone code into its own sandbox and works out its message keys.
 *
 * @return The sandbox and the keys.
 */
export function preparePhone(): Phone {
  const appinfo = readAppinfo(FACE);
  const defines = readDefines(appinfo, FACE);
  const paths = facePaths('baseline-phone', FACE);

  cleanEmit(paths);
  writeTsconfig(FACE, paths);
  compile(paths);
  fillPreviewEmit(paths, defines, readProviders(appinfo, FACE, defines), displayNameOf(appinfo));

  // the face's keys with its defines' keys, and then the ones its features bring, as the build adds them
  const keys = messageKeysFrom(appinfoPath(FACE));
  const listed = Object.keys(keys);
  const added = withAddedKeys(listed, startFacts(paths, FACE, listed, ['emery']).featureKeys, FACE) as string[];

  added.slice(listed.length).forEach((key, index) => {
    keys[key] = 10000 + listed.length + index;
  });

  return { paths, keys };
}

/** A localStorage held in a map, so each scene starts on an empty phone and its kept values can be read back. */
function mapStorage(): Storage & { items: Map<string, string> } {
  const items = new Map<string, string>();

  return {
    items,
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    key: (index: number) => [...items.keys()][index] ?? null,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, String(value));
    },
    removeItem: (key: string) => {
      items.delete(key);
    },
  };
}

/** Swaps a global for a stand-in, and gives back what puts it back. */
function swapGlobal(name: string, value: unknown): () => void {
  const host = globalThis as unknown as Record<string, unknown>;
  const before = Object.getOwnPropertyDescriptor(host, name);

  Object.defineProperty(host, name, { configurable: true, writable: true, value });

  return () => {
    if (before) {
      Object.defineProperty(host, name, before);
    } else {
      delete host[name];
    }
  };
}

/** A send with its keys back as names. */
function byName(dict: Record<string, unknown>, names: Map<number, string>): Record<string, Value> {
  const named: Record<string, Value> = {};

  for (const [key, value] of Object.entries(dict)) {
    named[names.get(Number(key)) ?? key] = value as Value;
  }

  return named;
}

/** A send against the one before it, or whole for the first. */
function against(before: Record<string, Value> | null, now: Record<string, Value>): SentRecord {
  if (!before) {
    return now;
  }

  const changed: SentRecord = {};

  for (const key of new Set([...Object.keys(before), ...Object.keys(now)])) {
    if (!(key in now)) {
      changed[key] = null;
    } else if (before[key] !== now[key]) {
      changed[key] = now[key];
    }
  }

  return changed;
}

/** The page with each long string kept as its length and a hash, so a changed picture still shows as a change. */
function shortened(value: unknown): unknown {
  if (typeof value === 'string') {
    return value.length > LONG_TEXT ? 'long text, ' + value.length + ' characters, sha256 ' + createHash('sha256').update(value).digest('hex').slice(0, 16) : value;
  }

  if (Array.isArray(value)) {
    return value.map(shortened);
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, shortened(inner)]));
  }

  return value;
}

/** What the phone keeps, each value parsed where it is JSON. */
function kept(storage: Map<string, string>): Record<string, unknown> {
  const out: Record<string, unknown> = {};

  for (const key of [...storage.keys()].sort()) {
    const text = storage.get(key) as string;

    try {
      out[key] = JSON.parse(text);
    } catch {
      out[key] = text;
    }
  }

  return out;
}

/**
 * Runs one scene on a fresh phone: opens the page for each step and closes it with the step's recorded save.
 *
 * @param phone The compiled face and its keys.
 * @param scene The scene, for its opening and its phone.
 * @param pages Each step's recorded save, in order.
 * @return What the phone sent and kept, and the page it first opened.
 */
export async function runScene(phone: Phone, scene: Scene, pages: PageStep[]): Promise<SceneRun> {
  const names = new Map(Object.entries(phone.keys).map(([name, id]) => [id, name]));
  const storage = mapStorage();
  const opened: unknown[] = [];

  if (scene.opening) {
    storage.setItem('clay-settings', fs.readFileSync(path.join(BASELINE, 'openings', scene.opening + '.json'), 'utf8'));
  }

  vi.useFakeTimers({ now: NOW });

  const restores = [swapGlobal('localStorage', storage), swapGlobal('XMLHttpRequest', undefined)];

  if (typeof (globalThis as { window?: unknown }).window === 'undefined') {
    restores.push(swapGlobal('window', {}));
  }

  installFakeXhr();

  const pebble = withFakePebble({ plugins: scene.phone !== null });
  const bridge = (globalThis as unknown as { Pebble: Record<string, unknown> }).Pebble;

  // the account and watch tokens the phone code reads as it starts, which the stand-in leaves out
  bridge.getAccountToken = () => '';
  bridge.getWatchToken = () => '';

  if (scene.phone) {
    pebble.plugins = JSON.parse(fs.readFileSync(path.join(BASELINE, 'phones', scene.phone + '.json'), 'utf8')).plugins;
  }

  let recording: unknown;
  const restoreLoad = stubModuleLoad((id) => {
    if (id === 'message_keys') {
      return phone.keys;
    }

    return id === CLAY ? recording : undefined;
  });

  try {
    // Clay reads message_keys as it loads, so it comes in once the stand-in is there
    const RealClay = requireUnit(CLAY) as new (...args: unknown[]) => { config: unknown; generateUrl(): string };

    // the real Clay, keeping the page each open hands it
    recording = class RecordingClay extends RealClay {
      constructor(...args: unknown[]) {
        super(...args);

        // the settings app draws the plugin readout catalogue's row itself, and no Clay component does. the
        // phone folds the app's page with no Clay components at all, so a stand in for this one keeps the fold
        // here from falling back to the page Clay was built with, which the phone never opens for the app
        const components = (this as unknown as { components?: Record<string, unknown> }).components;

        if (components) {
          components[PANEL_CATALOGUE_TYPE] = { name: PANEL_CATALOGUE_TYPE, template: '<div></div>' };
        }
      }

      generateUrl(): string {
        opened.push(JSON.parse(JSON.stringify(this.config)));

        return super.generateUrl();
      }
    };

    forgetCompiled(phone.paths);
    requireUnit(path.join(phone.paths.emitPkjs, 'index.js'));

    const steps: StepRecord[] = [];
    const last: Record<'save' | 'ask' | 'other', Record<string, Value> | null> = { save: null, ask: null, other: null };

    // runs one moment on the phone and records every send it made, each against the last of its kind
    const record = async (step: string, act: () => void): Promise<void> => {
      const before = pebble.sendAppMessage.mock.calls.length;
      const sent: SentRecord[] = [];

      act();
      await vi.advanceTimersByTimeAsync(SETTLE_MS);

      for (const [dict] of pebble.sendAppMessage.mock.calls.slice(before)) {
        const now = byName(dict, names);
        const kind = 'SETTINGS_FRESH' in now ? 'save' : 'SETTINGS_REQUEST' in now ? 'ask' : 'other';

        sent.push(against(last[kind], now));
        last[kind] = now;
      }

      steps.push({ step, sent });
    };

    // a phone always starts the app before the page opens, which asks the watch for its settings and
    // starts each feature. the watch never answers here, so the ask stays at its first send
    await record('ready', () => pebble.fire('ready'));

    for (const page of pages) {
      await record(page.step, () => {
        pebble.fire('showConfiguration');
        pebble.fire('webviewclosed', { response: encodeURIComponent(JSON.stringify(page.sent)) });
      });
    }

    return { record: { steps, stored: kept(storage.items) }, folded: shortened(opened[0]) };
  } finally {
    restoreLoad();
    pebble.restore();
    restores.reverse().forEach((restore) => restore());
    vi.useRealTimers();
  }
}
