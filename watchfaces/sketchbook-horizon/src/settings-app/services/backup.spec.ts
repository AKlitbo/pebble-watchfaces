/**
 * Specs for Sketchbook Horizon's backup.
 *
 * The setups are the model's, not settings rows the shell keeps, so a backup only brings them back through the
 * face's Setups group. A backup that came back with the wearer's Day look but not their Night setup would look like
 * it worked and quietly leave the night behind.
 */

import { describe, expect, test } from 'vitest';
import config from '../../pkjs/config';
import { BACKUP_BYTES_MAX, applyImport, backupApp, backupWith, exportBackup, planImport, readBackup } from '../../../paf/plugins/settings/app/backup/backup';
import { readPage } from '../../../paf/plugins/settings/app/rows/page';
import { writeDoc } from '../../../paf/plugins/settings/app/store/doc';
import type { Doc } from '../../../paf/plugins/settings/app/store/doc';
import { readSettings } from '../../../paf/plugins/settings/app/store/values';
import { KEPT_TYPES } from '../app.sections';
import { MODEL, NAME, UUID } from '../face';
import type { HorizonFace } from '../models/doc.models';

const PAGE = readPage(config, 'emery', KEPT_TYPES);
const APP = backupApp(NAME, UUID);
const BACKUP = backupWith(MODEL.backup, MODEL);

/** The Doc the page opens on for the values the phone keeps. */
function opened(values: Record<string, unknown>): Doc<HorizonFace> {
  return { settings: readSettings(PAGE, values), face: MODEL.read(values, PAGE, 'emery', null).face };
}

/** A Doc's backup read back onto another Doc, taking the groups picked. */
function roundTrip(from: Doc<HorizonFace>, onto: Doc<HorizonFace>, picked: string[]): Doc<HorizonFace> {
  const text = exportBackup(BACKUP, { app: APP, page: PAGE, platform: 'emery', values: writeDoc(MODEL, from).values });
  const file = readBackup(BACKUP, text, APP, BACKUP_BYTES_MAX).file;
  const plan = planImport(BACKUP, { page: PAGE, platform: 'emery', doc: onto, values: writeDoc(MODEL, onto).values }, file!);

  return applyImport(BACKUP, PAGE, onto, plan, picked);
}

/** A wearer's look: Giza in Cyberpunk, with a complication in the middle spot and the last one off, and a Night setup. */
const SAVED = opened({ APPEARANCE_SCENE: '5', APPEARANCE_THEME: '6', STATS_SPOT_2: '7', STATS_SPOT_3: '0', APPEARANCE_NIGHT_SETUP: '8,5,0,0,1,2,3,0' });

/** A fresh watch, the one the backup goes onto. */
const FRESH = opened({});

describe('the backup', () => {
  /** Taking Setups brings back the Day look, every spot, and the Night setup, the whole of what the Look tab shows. */
  test('brings the Day look and the Night setup back together', () => {
    const result = writeDoc(MODEL, roundTrip(SAVED, FRESH, ['setups'])).values;

    expect([result.APPEARANCE_SCENE, result.APPEARANCE_THEME, result.STATS_SPOT_1, result.STATS_SPOT_2, result.STATS_SPOT_3, result.APPEARANCE_NIGHT_SETUP]).toEqual(['5', '6', '1', '7', '0', '8,5,0,0,1,2,3,0']);
  });

  /** Taking only Settings leaves the look on the watch as it is. */
  test('leaves the look alone when only Settings is taken', () => {
    const result = roundTrip(SAVED, FRESH, ['settings']).face;

    expect(result).toEqual(FRESH.face);
  });
});
