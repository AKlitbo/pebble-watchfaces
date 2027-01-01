/**
 * Specs for the settings data generator.
 *
 * Each face commits its settings-data.g.ts, so the stale check rebuilds it and compares, which stops a
 * panel or picture change from reaching the settings app without a rerun. A picture is named only when its
 * file is there, or the palette shows a broken image. Every picture the page asks for has to be one the phone
 * serves, or it shows blank on the phone alone.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import gridlockData from '../../../../../watchfaces/gridlock/src/settings-app/data/settings-data.g';
import sidereelData from '../../../../../watchfaces/sidereel/src/settings-app/data/settings-data.g';
import { readSettingsPage } from '../../../paf/tools/manifest/build-manifests';
import { pageAssetFiles } from '../../../paf/tools/pkjs/own-page';
import { squarePicture, stripPicture } from '../../settings-app/components/panel-picture/panel-picture';
import { THEME_MONO_INVERSE, THEME_MONO, THEME_VIBRANT } from '../../settings-app/models/panel-colours';
import type { SettingsData } from '../../settings-app/models/settings-data.models';
import { generate, headerFontsOf, monoOf, outPath, outlinePath, picturesOf } from './generate-settings-data';

const FACE_DATA: Record<string, SettingsData> = { gridlock: gridlockData, sidereel: sidereelData };

describe('picturesOf', () => {
  /** A picture named with no file behind it would show as a broken image in the palette. */
  test('names a picture only when its file is there', () => {
    const result = picturesOf({ Steps: { slug: 'steps' } }, ['1x2', '2x2'], ['steps-1x2.png']);

    expect(result).toEqual({ Steps: { '1x2': 'steps-1x2.png' } });
  });
});

describe('monoOf', () => {
  let dir = '';

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  /** Makes a picture folder holding the given files, each path from the folder. */
  function folder(files: string[]): string {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mono-of-'));

    for (const file of files) {
      fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      fs.writeFileSync(path.join(dir, file), '');
    }

    return dir;
  }

  /** A shot in the wrong folder would show white on black panels on a black on white layout. */
  test('lists each Mono folder under its own name', () => {
    const pictures = { Steps: { '1x2': 'steps-1x2.png' }, Sleep: { '1x2': 'sleep-1x2.png' } };
    const thumbs = folder(['steps-1x2.png', 'sleep-1x2.png', 'mono-white/steps-1x2.png', 'mono-black/sleep-1x2.png']);

    const result = monoOf(thumbs, pictures);

    expect(result).toEqual({ 'mono-white': ['steps-1x2.png'], 'mono-black': ['sleep-1x2.png'] });
  });

  /** The page swaps a Mono shot in for the Vibrant picture it picked, so a shot with no Vibrant picture is never reached. */
  test('leaves out a shot whose Vibrant picture is not listed', () => {
    const thumbs = folder(['steps-1x2.png', 'mono-white/steps-1x2.png', 'mono-white/old-1x2.png']);

    const result = monoOf(thumbs, { Steps: { '1x2': 'steps-1x2.png' } });

    expect(result['mono-white']).toEqual(['steps-1x2.png']);
  });

  /** A face with no Mono shots keeps the grey toned Vibrant pictures rather than failing to generate. */
  test('lists nothing for a face with no Mono folders', () => {
    const thumbs = folder(['steps-1x2.png']);

    const result = monoOf(thumbs, { Steps: { '1x2': 'steps-1x2.png' } });

    expect(result).toEqual({ 'mono-white': [], 'mono-black': [] });
  });
});

describe('outlinePath', () => {
  /** A curve read as a corner would draw every round letter, such as the O in a sample, with flat sides. */
  test('keeps a bend between two points as a curve', () => {
    const outline = [
      { x: 0, y: 0, on: true },
      { x: 10, y: 10, on: false },
      { x: 20, y: 0, on: true },
    ];

    const result = outlinePath(outline, 1);

    expect(result).toBe('M0 0Q10 -10 20 0Z');
  });

  /** TrueType leaves out the point between two bends in a row, so the path has to put it back or the curve kinks. */
  test('passes through the point halfway between two bends in a row', () => {
    const outline = [
      { x: 0, y: 0, on: true },
      { x: 10, y: 10, on: false },
      { x: 30, y: 10, on: false },
    ];

    const result = outlinePath(outline, 1);

    expect(result).toBe('M0 0Q10 -10 20 -10Q30 -10 0 0Z');
  });
});

describe('headerFontsOf', () => {
  /** A Header Font value with no font behind it would leave its sample blank, so the run stops and says which. */
  test('refuses a Header Font value it has no font for', () => {
    const config = [{ type: 'select', messageKey: 'APPEARANCE_HEADER_FONT', options: [{ label: 'Missing', value: 99 }] }];

    expect(() => headerFontsOf('gridlock', config)).toThrow('Header Font value 99');
  });
});

describe('served pictures', () => {
  const THEMES = [THEME_MONO, THEME_VIBRANT, THEME_MONO_INVERSE];
  const WHITE = { accent: '#FFFFFF', value: '#FFFFFF', icon: '#FFFFFF', subtitle: '#FFFFFF', background: '#000000' };

  /** Every name settingsPage.assets serves the face's pictures under, as the phone build reads it. */
  function served(face: string): Set<string> {
    const dir = path.resolve(import.meta.dirname, '../../../../../watchfaces', face);
    const page = readSettingsPage(JSON.parse(fs.readFileSync(path.join(dir, 'pebble.appinfo.json'), 'utf8')), face, dir);

    return new Set(Object.keys(pageAssetFiles(page ? page.assets : [], face)));
  }

  /** Every name the page asks for a square picture by, in each theme, with the header on and off. */
  function squareAsked(data: SettingsData): string[] {
    const files = Object.values(data.pictures).flatMap((sizes) => Object.values(sizes));
    const paints = THEMES.flatMap((theme) => [true, false].map((header) => ({ theme, slots: [WHITE], border: true, header })));

    return files.flatMap((file) => paints.map((paint) => squarePicture(data, file, '', paint))).flatMap((picture) => ('src' in picture ? [picture.src] : []));
  }

  /** Every name the page asks for a round picture by, in each theme, and the bare face under the panels. */
  function roundAsked(data: SettingsData): string[] {
    const files = Object.values(data.round.pictures).flatMap((sizes) => Object.values(sizes));
    const spot = { x: 0, y: 0, width: 128, height: 42 };
    const watch = { left: 0, top: 0, radius: 130 };
    const strips = files.flatMap((file) => THEMES.map((theme) => stripPicture(data, file, '', { theme, slots: [WHITE], border: true, header: true }, spot, watch)));

    return [...strips.flatMap((picture) => ('src' in picture ? [picture.src] : [])), ...(data.round.face ? [data.round.face] : [])];
  }

  /**
   * The phone serves only what settingsPage.assets names, straight inside each folder or one file under its
   * own name, so a picture left out shows blank on the phone while Chrome shows it fine.
   */
  test.each(Object.entries(FACE_DATA))('%s serves every picture the page asks for', (face, data) => {
    const names = served(face);

    const result = [...new Set([...squareAsked(data), ...roundAsked(data)])].filter((name) => !names.has(name));

    expect(result).toEqual([]);
  });

  /** The page paints masks in every theme, so a panel shot served beside them only makes the phone carry it. */
  test.each(Object.entries(FACE_DATA))('%s serves no panel picture the page never asks for', (face, data) => {
    const asked = new Set([...squareAsked(data), ...roundAsked(data)]);

    const result = [...served(face)].filter((name) => /^(thumbs|round)/.test(name) && !asked.has(name));

    expect(result).toEqual([]);
  });
});

describe('stale check', () => {
  /** A change to the panels without paf gen would ship a settings app offering the old ones. */
  test.each(['gridlock', 'sidereel'])('%s settings-data.g.ts is not stale', async (face) => {
    const result = await generate(face);

    expect(result).toBe(fs.readFileSync(outPath(face), 'utf8'));
  });
});
