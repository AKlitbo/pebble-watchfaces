/**
 * Specs for the picture names the page asks for, against the folders the phone serves.
 *
 * The phone serves only what settingsPage.assets names, so a picture the page asks for that no folder holds
 * shows blank on the phone while Chrome, reading files beside the page, shows it fine. That is the bug worth
 * pinning, with every look a setup can hold asking for a picture that is there, and nothing served that no
 * look asks for.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { readSettingsPage } from '../../../paf/tools/manifest/build-manifests';
import { pageAssetFiles } from '../../../paf/tools/pkjs/own-page';
import { GLYPH_ICONS } from '../build/paint';
import { DESKTOP_COUNT, DESKTOP_THEME_COUNT, THEME_COUNT } from '../model/look';
import { desktopCard, lookCard, watchPicture } from './pictures';
import data from './settings-data.g';

/** The face's root, where the asset paths are read from. */
const ROOT = path.resolve(import.meta.dirname, '../../..');

/** Every name the asset list serves. */
function served(): Set<string> {
  const assets = Object.entries(data.assets).map(([name, folder]) => ({ name, path: path.join(ROOT, folder), folder: true }));

  return new Set(Object.keys(pageAssetFiles(assets, 'runtime')));
}

/** Every name the page can ask for: each look's Build watch and card for every theme pair a setup can hold, and each desktop's card. */
function asked(): string[] {
  const names: string[] = [];

  for (let desktop = 0; desktop < DESKTOP_COUNT; desktop++) {
    names.push(desktopCard(desktop));

    for (let theme = 0; theme < THEME_COUNT; theme++) {
      for (let desktopTheme = 0; desktopTheme < DESKTOP_THEME_COUNT; desktopTheme++) {
        const look = { desktop, theme, desktopTheme };

        names.push(watchPicture(look), lookCard(look));
      }
    }
  }

  return names;
}

describe('served pictures', () => {
  /** A picture no folder serves shows blank on the phone alone. */
  test('serves every picture the page asks for', () => {
    const names = served();

    const result = asked().filter((name) => !names.has(name));

    expect(result).toEqual([]);
  });

  /** A picture served that the page never asks for is carried in the phone code for nothing. */
  test('serves no picture the page never asks for', () => {
    const wanted = new Set(asked());

    const result = [...served()].filter((name) => !wanted.has(name));

    expect(result).toEqual([]);
  });

  /**
   * The appinfo's settingsPage.assets has to carry the asset list. A folder left out there is never carried to
   * the phone, so its pictures show blank there alone. It waits for the appinfo to have a settingsPage.
   */
  test.skipIf(!JSON.parse(fs.readFileSync(path.join(ROOT, 'pebble.appinfo.json'), 'utf8')).settingsPage)('the appinfo serves every folder in the asset list', () => {
    const appinfo = JSON.parse(fs.readFileSync(path.join(ROOT, 'pebble.appinfo.json'), 'utf8'));
    const page = readSettingsPage(appinfo, 'runtime', ROOT);
    const names = new Set(Object.keys(pageAssetFiles(page ? page.assets : [], 'runtime')));

    const result = [...served()].filter((name) => !names.has(name));

    expect(result).toEqual([]);
  });
});

describe('glyph icons', () => {
  /**
   * The appinfo serves each glyph icon by its own name. One it leaves out draws no glyph on the phone alone, and
   * one no readout draws is carried in the phone code for nothing.
   */
  test('the appinfo serves the icons the glyph desktops draw and no other', () => {
    const appinfo = JSON.parse(fs.readFileSync(path.join(ROOT, 'pebble.appinfo.json'), 'utf8'));

    const result = Object.keys(appinfo.settingsPage.assets).filter((name) => name.endsWith('.png')).sort();

    expect(result).toEqual([...GLYPH_ICONS].sort());
  });
});

describe('lookCard', () => {
  /** VS Code's look is its theme, so a setup on VS Code that also holds a Desktop Theme still shows its theme's card. */
  test('picks a VS Code card by the theme and not the Desktop Theme', () => {
    const result = lookCard({ desktop: 0, theme: 3, desktopTheme: 2 });

    expect(result).toBe('cards/vscode-cyberpunk.png');
  });
});
