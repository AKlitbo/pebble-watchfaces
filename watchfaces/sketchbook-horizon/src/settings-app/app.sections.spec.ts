/**
 * Specs for where Sketchbook Horizon's rows go: which sections each tab and the Setups sheet draw, and which backup
 * group each key files under.
 *
 * The model writes each setup's look and the Tracks Readout, the Look tab draws the Style rows, and the Setups sheet
 * draws the night schedule. A row the Settings tab drew as well would be a second control over the same key, and a
 * row nobody draws nor the model writes is a setting the wearer can never reach. A backup that filed a key under
 * both groups would bring it back twice, and one that left a look key out of Setups would lose it on import.
 */

import { describe, expect, test } from 'vitest';
import config from '../pkjs/config';
import { filedGroups } from '../../paf/plugins/settings/app/backup/backup';
import { readPage } from '../../paf/plugins/settings/app/rows/page';
import { checkPageKeys } from '../../paf/plugins/settings/app/testing/page-keys';
import { MODEL } from './face';
import { SETUPS_SECTION } from '../../paf/plugins/settings/app/library/setups';
import { MODEL_KEYS } from './services/model';
import { KEPT_TYPES, layoutRows, settingsSections, styleRows } from './app.sections';

/** Every key a tab draws or the model writes, by where. */
function owners(platform: string): { look: string[]; settings: string[]; model: readonly string[] } {
  const page = readPage(config, platform, KEPT_TYPES);
  const keysOf = (rows: { key?: string }[]) => rows.map((row) => row.key).filter((key): key is string => Boolean(key));
  const sheet = page.sections.find((section) => section.id === SETUPS_SECTION);

  return {
    look: [...keysOf(styleRows(page.sections)?.rows || []), ...keysOf(sheet ? sheet.rows : [])],
    settings: settingsSections(page.sections).flatMap((section) => keysOf(section.rows)),
    model: MODEL_KEYS,
  };
}

describe.each(['emery', 'gabbro'])('the tabs on %s', (platform) => {
  /** A row of a type nobody draws would hold a setting the wearer could never reach. */
  test('leave no row of the folded page without an owner', () => {
    const result = checkPageKeys(config, platform, { keptTypes: KEPT_TYPES, keys: MODEL_KEYS.slice() });

    expect(result).toEqual([]);
  });

  /** Every keyed row is drawn by one tab or written by the model, and only one of them. */
  test('draw every key once', () => {
    const page = readPage(config, platform, KEPT_TYPES);
    const all = page.sections.flatMap((section) => section.rows.map((row) => row.key)).filter(Boolean);
    const found = owners(platform);
    const drawn = [...found.look, ...found.settings, ...found.model];

    const result = [all.filter((key) => !drawn.includes(key as string)), drawn.filter((key, index) => drawn.indexOf(key) !== index)];

    expect(result).toEqual([[], []]);
  });

  /** The Tracks Readout is the third spot's now, so Health has nothing left to draw on the Settings tab. */
  test('leave the Tracks Readout off the Settings tab', () => {
    const result = owners(platform).settings;

    expect(result).not.toContain('HEALTH_STEPS_MODE');
  });
});

describe('the new rows', () => {
  /** Quick View is a Pebble Time 2 choice, so it sits in the Look tab's Layout section there and nowhere on Round 2. */
  test.each([
    ['emery', true],
    ['gabbro', false],
  ])('draws Quick View on the Look tab on %s: %s', (platform, shown) => {
    const result = layoutRows(readPage(config, platform, KEPT_TYPES).sections).some((row) => row.key === 'APPEARANCE_QUICK_VIEW');

    expect(result).toBe(shown);
  });

  /** The wind speed unit is a weather setting, so it sits in Weather on the Settings tab. */
  test('draws the wind speed unit in Weather on the Settings tab', () => {
    const weather = settingsSections(readPage(config, 'emery', KEPT_TYPES).sections).find((section) => section.id === 'weather');

    const result = weather?.rows.map((row) => row.key);

    expect(result).toContain('WEATHER_WIND_UNIT');
  });
});

describe('the backup groups', () => {
  /** Setups holds every look key, the Style rows, and the night schedule, and no key sits in both groups. */
  test('file the looks under Setups and no key under both', () => {
    const groups = filedGroups(MODEL.backup, readPage(config, 'emery', KEPT_TYPES));
    const look = groups.find((group) => group.id === 'setups')?.keys ?? [];
    const settings = groups.find((group) => group.id === 'settings')?.keys ?? [];

    const wanted = ['APPEARANCE_THEME', 'APPEARANCE_SCENE', 'STATS_SPOT_1', 'STATS_SPOT_2', 'STATS_SPOT_3', 'APPEARANCE_NIGHT_SETUP', 'APPEARANCE_SETUPS', 'APPEARANCE_NIGHT_MODE', 'APPEARANCE_SHUFFLE_INTERVAL'];

    const result = [wanted.filter((key) => !look.includes(key)), settings.filter((key) => look.includes(key))];

    expect(result).toEqual([[], []]);
  });
});
