/**
 * Specs for Sidereel's settings page. page-checks.ts in the mosaic core holds the checks it shares with Gridlock,
 * and the rest are about what only this page has.
 *
 * watch-catalogue.ts in the mosaic core reads the C beside the page's panels, so the colours each panel borrows
 * and the parts it paints inside it stay the same on both sides. It also checks that the colours for every panel
 * fit the watch, and that both sides leave out the same heart panels on a round watch.
 *
 * The four face colours paint nothing until Custom Face Colours is on, so they and their reset
 * hide with it off.
 *
 * The phone battery's notes need a row marked for them, or they land in a card of their own at the foot.
 */

import path from 'node:path';
import { describe, test, expect } from 'vitest';
import config from './config';
import moduleMeta from './clay/module-meta';
import { checkPage } from '../../../../libs/panel-kit/src/pkjs/testing/page-checks';
import { checkHeartPanels, checkPanelColours } from '../../../../libs/panel-kit/src/pkjs/testing/watch-catalogue';
import { allItems } from '../../../../libs/panel-kit/paf/ts/clay/rows';
import type { ClayConfigItem } from '../../../../libs/panel-kit/paf/ts/clay/types';

checkPage({
  config: config as ClayConfigItem[],
  appinfoPath: path.resolve(import.meta.dirname, '../../pebble.appinfo.json'),
  meta: moduleMeta,
});
checkPanelColours(config, path.resolve(import.meta.dirname, '../..'));
checkHeartPanels(config, path.resolve(import.meta.dirname, '../..'));

describe('config page face colours', () => {
  /** A colour row left showing with the switch off reads as a setting that does something, and it does not. */
  test('the four colours and their reset show only while the switch is on', () => {
    const rows = allItems(config as ClayConfigItem[]);
    const reset = rows.find((row) => row.id === 'resetFaceColors') as ClayConfigItem & { resetKeys: string[] };
    const faceRows = [reset, ...rows.filter((row) => reset.resetKeys.includes(row.messageKey || ''))];

    const result = faceRows.map((row) => row.visibleWhen);

    expect(faceRows).toHaveLength(reset.resetKeys.length + 1);
    expect(result.every((rule) => JSON.stringify(rule) === JSON.stringify({ key: 'APPEARANCE_FACE_COLORS', in: [true] }))).toBe(true);
  });
});

describe('config page plugin notes', () => {
  /**
   * The phone battery only comes from the Phone plugin, so its note is how a wearer learns to turn it on.
   * With no row marked for it the note lands in a card of its own at the foot of the page, which the
   * settings app titles Settings.
   */
  test('one row is marked to take the phone notes', () => {
    const result = allItems(config as ClayConfigItem[]).filter((row) => row.pluginSourceRows === 'phone');

    expect(result).toHaveLength(1);
  });
});
