/**
 * Specs for Runtime's side of the full backup.
 *
 * A backup's setups name their plugin readouts by watch number, so the library has to come back with them, and a
 * Day slot showing a plugin readout has to come back too. That slot's key is a row of the page whose list holds
 * Runtime's own readouts alone, so an import reading it against the row would leave it out and the Day setup would
 * lose its readout.
 */

import { describe, expect, test } from 'vitest';
import config from '../../pkjs/config';
import { applyImport, backupApp, backupWith, makeBackup, planImport, startTicked } from '../../../paf/plugins/settings/app/backup/backup';
import { readPage } from '../../../paf/plugins/settings/app/rows/page';
import { writeDoc } from '../../../paf/plugins/settings/app/store/doc';
import { readSettings } from '../../../paf/plugins/settings/app/store/values';
import { MODEL } from '../face';
import type { RuntimeFace } from '../models/doc.models';
import { loadOpening, openFace } from '../testing/fixtures';
import { PICK_1, plugin, withSlots } from '../testing/plugin-fixtures';
import { KEPT_TYPES } from '../app.sections';

/** Runtime's backup with the face model's read and write filled in, as the backup card runs it. */
const FULL = backupWith(MODEL.backup, MODEL);

const PAGE = readPage(config, 'emery', KEPT_TYPES);

/** The Doc for a part, with the settings a phone holding its save would read. */
function docOf(face: RuntimeFace) {
  const values = writeDoc(MODEL, { settings: readSettings(PAGE, {}), face }).values;

  return { doc: { settings: readSettings(PAGE, values), face }, values };
}

describe('the backup', () => {
  /** A restore that left the Day slot out would hand the Day setup back without the readout the wearer saved. */
  test('brings back a plugin readout in a Day slot', () => {
    const made = docOf(withSlots(openFace(loadOpening('app-five-full')), [plugin('p1', 'Garage', 1)], 0, [8, PICK_1, 22, 21]));
    const file = makeBackup(MODEL.backup, { app: backupApp('Runtime', 'uuid'), page: PAGE, platform: 'emery', values: made.values });
    const fresh = docOf(openFace(loadOpening('fresh')));
    const plan = planImport(FULL, { page: PAGE, platform: 'emery', doc: fresh.doc, values: fresh.values }, file);

    const taken = applyImport(FULL, PAGE, fresh.doc, plan, startTicked(plan));

    const day = taken.face.setups[taken.face.day];

    expect([day?.look.slots, taken.face.library.map((panel) => panel.name)]).toEqual([[8, PICK_1, 22, 21], ['Garage']]);
  });
});
