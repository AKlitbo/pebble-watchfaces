/**
 * Specs for the reel styles against the watch's own C.
 *
 * The page sends a style by number and paints its panel pictures in the style's Signature colours, while the watch
 * keeps its own list and its own table of colours. Both compile on their own, so a style in one and not the other
 * would draw as the wrong reel, and a colour changed on one side would leave the page showing panels the watch does
 * not draw. Which ink a panel takes is worked out on both sides too, by its group on the page and by what it reads
 * on the watch.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import config from '../../pkjs/config';
import { REEL_STYLES } from './reel-styles';
import { face } from '../face';
import { layoutModules } from '../../../../../libs/panel-kit/src/pkjs/testing/page-keys';
import { readWatchCatalogue, watchPanelOf } from '../../../../../libs/panel-kit/src/settings-app/testing/watch-catalogue';
import { colourGroupOf } from '../../../../../libs/panel-kit/src/settings-app/models/catalogue';
import { signatureKind } from '../../../../../libs/panel-kit/src/settings-app/models/panel-colours';
import type { SignatureLook } from '../../../../../libs/panel-kit/src/settings-app/models/panel-colours';
import { shapeOf } from '../../../../../libs/panel-kit/src/settings-app/models/watch-shape';
import { barePicture } from '../../../../../libs/panel-kit/src/settings-app/pages/build/components/watch-preview/watch-preview';
import { readSettingsPage } from '../../../../../libs/panel-kit/paf/tools/manifest/build-manifests';
import { pageAssetFiles } from '../../../../../libs/panel-kit/paf/tools/pkjs/own-page';
import { STYLE_DAY, themesFor } from '../../../../../libs/panel-kit/src/settings-app/services/library/layout-library';

const FACE = path.resolve(import.meta.dirname, '../../..');

/** One of the face's screen files. */
function source(file: string): string {
  return fs.readFileSync(path.join(FACE, 'src/c/screen', file), 'utf8');
}

/** The style names in reel_style.h in the order the watch numbers them, such as TAPE_MEASURE. */
function watchStyles(): string[] {
  const list = /typedef enum\s*\{([\s\S]*?)REEL_STYLE_COUNT/.exec(source('reel_style.h'));

  return [...(list ? list[1] : '').matchAll(/REEL_STYLE_(\w+)/g)].map((match) => match[1]);
}

/** One colour out of a style's row in chrome.c, by its field, as the name the page's palette gives it. */
function watchColour(style: string, field: string): string {
  const row = source('chrome.c').split(`[REEL_STYLE_${style}] = {`)[1].split('},')[0];
  const match = new RegExp(`\\.${field} = GColor(\\w+)`).exec(row);

  return (match ? match[1] : '').replace(/(?<=[a-z])(?=[A-Z])/g, ' ');
}

/** The panel colours a style's row in chrome.c gives, in the shape the page keeps them. */
function watchSignature(name: string): SignatureLook {
  return { background: watchColour(name, 'background'), status: watchColour(name, 'status_ink'), time: watchColour(name, 'time_ink'), weather: watchColour(name, 'weather_ink') };
}

describe('the reel styles', () => {
  /** A list in another order would send the watch the number of the style beside the one picked. */
  test('the picker lists every style the watch draws, in its order', () => {
    const result = REEL_STYLES.list.map((style) => [style.value, style.name.toUpperCase().replace(' ', '_')]);

    expect(result.length).toBeGreaterThan(5);
    expect(result).toEqual(watchStyles().map((name, value) => [value, name]));
  });

  /** With the two markers apart, a night layout taken off would leave the watch on a style nobody picked. */
  test('the watch knows the marker for the day style', () => {
    const result = /#define REEL_STYLE_DAY (\d+)/.exec(source('reel_style.h'));

    expect(Number(result && result[1])).toBe(STYLE_DAY);
  });

  /** A colour changed in chrome.c alone would leave the page painting panels in one the watch no longer draws. */
  test('each Signature has the colours the watch gives its panels', () => {
    const result = REEL_STYLES.list.map((style) => style.signature);

    expect(result).toEqual(watchStyles().map(watchSignature));
  });

  /** A picture the phone is not served leaves the watch on the Build page an empty box under its panels. */
  test('the phone is served a picture of every style in every theme, on both watches', () => {
    const page = readSettingsPage(JSON.parse(fs.readFileSync(path.join(FACE, 'pebble.appinfo.json'), 'utf8')), 'sidereel', FACE);
    const served = Object.keys(pageAssetFiles(page ? page.assets : [], 'sidereel'));

    const result = ['emery', 'gabbro'].flatMap((platform) => REEL_STYLES.list.flatMap((style) => themesFor(face).map((theme) => barePicture(face, shapeOf(face, platform), theme.value, style.value))));

    expect(result).toHaveLength(96);
    expect(result.filter((name) => !name || !served.includes(name))).toEqual([]);
  });

  /** The page sorts panels by group and the watch by what they read, so one sorted apart would show in the wrong ink. */
  test('every panel takes the ink on the page that it takes on the watch', () => {
    const catalogue = readWatchCatalogue(FACE);
    const panels = layoutModules(config).filter((module) => module.value !== 0 && (module.sizes || []).length > 0);

    /** signature_palette in chrome.c, over the names of what a panel reads. */
    const kindOnWatch = (features: string[]) => (features.includes('WEATHER') ? 'weather' : features.includes('TIME') && !features.includes('SYSTEM') ? 'time' : 'status');

    const result = panels
      .map((panel) => {
        const owner = panels.find((each) => each.value === colourGroupOf(face.data, panel.value)) ?? panel;

        return { label: panel.label, page: signatureKind(face.data, owner.value), watch: kindOnWatch(watchPanelOf(catalogue, owner)?.features ?? []) };
      })
      .filter((panel) => panel.page !== panel.watch);

    expect(panels.length).toBeGreaterThan(20);
    expect(result).toEqual([]);
  });
});
