/**
 * Specs for Sidereel's settings page. page-checks.ts in the mosaic core holds the checks it shares with Gridlock,
 * and the rest are about what only this page has.
 *
 * The page and the round watch each leave the heart panels out on their own. A panel on one list and not the
 * other is either a blank tile on a Round 2 or one its palette never offers, so the two are read side by side.
 *
 * The four face colours paint nothing until Set Face Colours Yourself is on, so they and their reset
 * hide with it off.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, test, expect } from 'vitest';
import config from './config';
import moduleMeta from './clay/module-meta';
import { checkPage } from '../../../core/pkjs/testing/page-checks';
import { layoutModules } from '../../../core/pkjs/testing/page-keys';
import { HEART_PANELS } from '../../../core/pkjs/clay/builder/ts/layout/watch';
import { allItems } from '../../../paf/ts/clay/rows';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';

checkPage({
  config: config as ClayConfigItem[],
  appinfoPath: path.resolve(import.meta.dirname, '../../pebble.appinfo.json'),
  meta: moduleMeta,
});

describe('panels on a round watch', () => {
  /** The Pebble Round 2 has no heart rate sensor, so a panel only one side leaves out is a blank tile there. */
  test('the watch skips the same heart panels the palette leaves out', () => {
    const catalog = fs.readFileSync(path.resolve(import.meta.dirname, '../c/engine/catalog.c'), 'utf8');
    const check = /#if !defined\(PBL_PLATFORM_GABBRO\)([\s\S]*?)#endif/.exec(catalog);

    const result = [...(check ? check[1] : '').matchAll(/case (MOD_\w+):/g)].map((match) => match[1]);

    expect(layoutModules(config).map((module) => module.label).filter((label) => HEART_PANELS.includes(label))).toEqual(['Heart Rate', 'HR Graph']);
    expect(result).toEqual(['MOD_HEALTH_HEARTRATE', 'MOD_HEALTH_HR_GRAPH']);
  });
});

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
