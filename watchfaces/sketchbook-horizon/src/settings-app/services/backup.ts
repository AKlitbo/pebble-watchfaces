/**
 * Sketchbook Horizon's side of the full backup, its Setups group. The settings plugin's backup does the rest, and
 * reads and writes a backup through the face's model the way the page opens and saves.
 *
 * Setups holds every key the model writes, the Style rows the Look tab draws for every setup, the Tracks Readout,
 * and the night schedule, since the five setups, their jobs, when night comes, and the keys the watch wears them from only make
 * sense together. Settings holds every other row, the ones on the Settings tab. A backup from before the setups
 * holds only the look keys, so it reads the same way a phone moving from the Clay page does, as Setup 1 with the
 * Day job.
 */

import type { BackupModel } from '../../../paf/plugins/settings/app/backup/backup';
import { backupHas } from '../../../paf/plugins/settings/app/backup/backup';
import { SETUPS_SECTION, SETUP_NOUN } from '../../../paf/plugins/settings/app/library/setups';
import { LOOK_SECTIONS } from '../app.sections';
import type { HorizonFace } from '../models/doc.models';
import { MODEL_KEYS } from './model';

/** The Setups group's line: what it replaces, and how many setups the backup holds. */
function setupsLine(read: HorizonFace): string {
  const used = read.setups.filter((setup) => setup !== null).length;

  return 'Replaces all five setups, their Day, Night, and Quiet Time jobs, when night comes, and the Style rows. ' + backupHas(SETUP_NOUN, used);
}

/** Sketchbook Horizon's backup. */
export const HORIZON_BACKUP: BackupModel<HorizonFace> = {
  groups: [
    {
      id: 'setups',
      label: 'Setups',
      keys: MODEL_KEYS.slice(),
      // the night schedule says when the Night setup takes over, and the Tracks Readout is the third spot's now, so
      // both go with the setups rather than staying behind with Settings
      sections: [...LOOK_SECTIONS, SETUPS_SECTION, 'health'],
      line: setupsLine,
      take: (_face, read) => read,
    },
  ],
  local: [],
  holds: 'every setup and setting',
  noun: SETUP_NOUN,
};
