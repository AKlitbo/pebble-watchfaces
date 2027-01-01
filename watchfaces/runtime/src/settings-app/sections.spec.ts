/**
 * Specs for where Runtime's rows go: which sections the Settings page draws, which rows the Setups sheet takes,
 * and which backup group each key files under.
 *
 * The Build and Look pages draw the model's keys for the open setup, Look draws Battery once for every setup,
 * and the Setups sheet draws the night schedule, so a section left on the Settings page as well would draw a
 * second control over the same key. A backup that filed a key under both groups would bring it back twice,
 * one that filed Battery under Setups would leave it behind when only Settings is taken, and one that left
 * the night schedule under Settings would bring back the Night setup without saying when it comes.
 */

import { describe, expect, test } from 'vitest';
import config from '../pkjs/config';
import { filedGroups } from '../../paf/plugins/settings/app/backup/backup';
import { setupRows } from '../../paf/plugins/settings/app/library/setups';
import { readPage } from '../../paf/plugins/settings/app/rows/page';
import { writeDoc } from '../../paf/plugins/settings/app/store/doc';
import { readSettings } from '../../paf/plugins/settings/app/store/values';
import { checkPageKeys } from '../../paf/plugins/settings/app/testing/page-keys';
import { MODEL } from './face';
import { STYLE_KEYS } from './look/look.ts';
import { MODEL_KEYS, runtimeModel } from './model/model';
import { loadOpening, openFace } from './model/testing/fixtures';
import type { OpeningName } from './model/testing/fixtures';
import { KEPT_TYPES, settingsSections } from './sections';

/** The page as the phone folds it for the watch. */
const PAGE = readPage(config, 'emery', KEPT_TYPES);

/** The night schedule's keys, in the order the Setups sheet draws them. */
const NIGHT_KEYS = ['APPEARANCE_NIGHT_MODE', 'APPEARANCE_NIGHT_START', 'APPEARANCE_NIGHT_END'];

/** The night schedule the first save after opening writes, as the phone keeps it. */
function savedSchedule(name: OpeningName): unknown[] {
  const opening = loadOpening(name);
  const values = writeDoc(runtimeModel(), { settings: readSettings(PAGE, opening), face: openFace(opening) }).values;

  return NIGHT_KEYS.map((key) => values[key]);
}

describe('settingsSections', () => {
  /** A slot, a desktop, Battery, or the night schedule drawn here too would be a second control over the same key. */
  test('draws no key the Build and Look pages and the Setups sheet draw', () => {
    const drawn = settingsSections(PAGE.sections).flatMap((section) => section.rows.map((row) => row.key));

    const result = drawn.filter((key) => key !== undefined && (MODEL_KEYS.includes(key) || STYLE_KEYS.includes(key) || NIGHT_KEYS.includes(key)));

    expect(result).toEqual([]);
  });

  /** The page reads as every face's Settings page does, the clock first and Bluetooth last. */
  test('draws its sections in the Settings page’s order', () => {
    const result = settingsSections(PAGE.sections).map((section) => section.id);

    expect(result).toEqual(['clock', 'weather', 'weather-location', 'bluetooth']);
  });

  /** A row of a type nobody draws would hold a setting the wearer could never reach. */
  test('leaves no row of the folded page without an owner', () => {
    const result = checkPageKeys(config, 'emery', { keptTypes: KEPT_TYPES, keys: MODEL_KEYS.slice() });

    expect(result).toEqual([]);
  });
});

describe('setupRows', () => {
  /** The night schedule sits with the job it decides, so the Setups sheet has to find its rows on the folded page. */
  test('takes the night schedule from the Saved Setups section', () => {
    const result = setupRows(PAGE.sections)?.rows.map((row) => row.key);

    expect(result).toEqual(NIGHT_KEYS);
  });
});

describe('the night schedule', () => {
  /** The schedule the wearer set has to come back as it was, or the first save moves when night comes. */
  test('saves the schedule the phone holds as it was', () => {
    const result = savedSchedule('app-five-full');

    expect(result).toEqual(['2', '44', '12']);
  });

  /** A schedule never set saves the watch's own defaults, Never, 21:00, and 07:00, so the first save changes nothing on the wrist. */
  test('saves the watch defaults for a schedule never set', () => {
    const result = savedSchedule('clay-3.0.0');

    expect(result).toEqual([0, 42, 14]);
  });
});

describe('the backup groups', () => {
  /**
   * A key in both groups comes back twice, Battery under Setups stays behind when only Settings is taken, and
   * the night schedule under Settings would bring back the Night setup without when it comes. Where each reading
   * sits on this watch belongs to the watch and stays out of both.
   */
  test('file every model key and the night schedule under Setups and Battery under Settings, and no key under both', () => {
    const groups = filedGroups(MODEL.backup, PAGE);
    const setups = groups.find((group) => group.id === 'setups')?.keys ?? [];
    const settings = groups.find((group) => group.id === 'settings')?.keys ?? [];

    const result = [[...MODEL_KEYS, ...NIGHT_KEYS].filter((key) => !setups.includes(key) && !MODEL.backup.local.includes(key)), settings.filter((key) => setups.includes(key)), settings.includes('BATTERY_DISPLAY')];

    expect(result).toEqual([[], [], true]);
  });
});
