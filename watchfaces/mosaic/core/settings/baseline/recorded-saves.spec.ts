// @vitest-environment jsdom
/**
 * Specs for the recorded saves: the settings the app hands the phone for a fixed script of edits, recorded
 * from main before the settings shell was split out of the mosaic core.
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

const SAVES = path.join(import.meta.dirname, 'saves');
const RECORDING = process.env.RECORD_BASELINE === '1';

/** Writes a recording in the unit's Prettier style, so paf format leaves it as it is. */
async function write(file: string, value: unknown): Promise<void> {
  const prettier = await import('prettier');
  const style = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../../../paf/plugins/code-style/prettier.config.json'), 'utf8'));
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

      const result = await runScene(scene);

      if (RECORDING) {
        await write(file, result);
      }

      expect(result).toEqual(JSON.parse(fs.readFileSync(file, 'utf8')));
    }, 60000);
  }
});
