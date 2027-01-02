// @vitest-environment jsdom
/**
 * Specs for the recorded saves: the settings the app hands the phone for a fixed script of edits, recorded
 * from main before the settings shell was split out of panel-kit.
 *
 * Gridlock and Sidereel wearers have to see nothing change while the app is cut in two and lifted into the
 * framework. What the page sends is the whole of what reaches the watch and the phone, so every step's save
 * and toast, and what the browser keeps at the end, has to match the recording exactly. A save that differs
 * is a change a wearer would see, and stops the step that made it.
 *
 * Each scene is one face on one watch, opened fresh, from the 2.0.0 Clay page with a ~3 Look string, or with
 * a full plugin library. scenes.ts holds the scripts and harness.ts the page they run on.
 *
 * RECORD_BASELINE=1 writes the recordings afresh in place of checking them. Only do that on main, never to
 * make a later step pass.
 */

import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { NOW, runScene } from './harness';
import { scenes } from './scenes';
import type { FaceName, SceneRecord } from './harness';

const SAVES = path.join(import.meta.dirname, 'saves');
const RECORDING = process.env.RECORD_BASELINE === '1';

/**
 * The keys each face's page adds to main's, with the value a save that never touches them sends. A job with no
 * layout of its own sends 31 as its style, and one with a layout sends the style that layout is in, which is 0.
 */
const ADDED_KEYS: Record<FaceName, (stored: Record<string, unknown>) => Record<string, unknown>> = {
  gridlock: () => ({}),
  sidereel: (stored) => ({
    APPEARANCE_LOW_BATTERY_REST: true,
    APPEARANCE_REEL_STYLE: '0',
    LAYOUT_NIGHT_REEL_STYLE: stored.LAYOUT_NIGHT === '0' ? '31' : '0',
    LAYOUT_QUIET_REEL_STYLE: stored.LAYOUT_QUIET === '0' ? '31' : '0',
  }),
};

/** A save or the kept settings with a face's added keys taken out, which is what main's page would have held. */
function withoutAdded<Value>(face: FaceName, values: Record<string, Value>): Record<string, Value> {
  return Object.fromEntries(Object.entries(values).filter(([key]) => !(key in ADDED_KEYS[face]({}))));
}

/** A record with a face's added keys taken out of every save and of what the browser keeps. */
function withoutAddedKeys(face: FaceName, record: SceneRecord): SceneRecord {
  return {
    steps: record.steps.map((step) => ({ ...step, sent: step.sent.map((values) => withoutAdded(face, values)) })),
    stored: withoutAdded(face, record.stored),
  };
}

/** Writes a recording in the unit's Prettier style, so paf format leaves it as it is. */
async function write(file: string, value: unknown): Promise<void> {
  const prettier = await import('prettier');
  const style = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../../../../paf/plugins/code-style/prettier.config.json'), 'utf8'));
  const text = await prettier.format(JSON.stringify(value), { ...style, parser: 'json', filepath: file });

  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  // the page is drawn at phone width, so the wide layout stays off
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined })) as unknown as typeof window.matchMedia;
  // jsdom draws no canvas, so the panel pictures stay blank rather than each one logging that it cannot
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

afterEach(() => {
  vi.useRealTimers();
});

describe('recorded saves', () => {
  for (const [name, scene] of Object.entries(scenes())) {
    /** A save, a toast, or a kept value that differs from main's is a change Gridlock or Sidereel wearers would see. */
    test(`${name} saves what main saved`, async () => {
      const file = path.join(SAVES, name + '.json');

      const record = await runScene(scene);
      const result = withoutAddedKeys(scene.face, record);

      if (RECORDING) {
        await write(file, result);
      }

      expect(result).toEqual(JSON.parse(fs.readFileSync(file, 'utf8')));
      // an added setting nobody has touched goes out on its default
      expect(record.stored).toMatchObject(ADDED_KEYS[scene.face](record.stored));
    }, 60000);
  }
});
