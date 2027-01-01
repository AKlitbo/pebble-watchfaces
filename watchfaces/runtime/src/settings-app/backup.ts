/**
 * Runtime's side of the full backup, its Setups group. The settings plugin's backup does the rest, and reads
 * and writes a backup through Runtime's model the way the page opens and saves.
 *
 * Setups holds every key the model writes and the night schedule, since the five setups, their jobs, when night
 * comes, and the keys the watch wears them from only make sense together. Settings holds every other row,
 * Battery among them. A backup from the Clay page holds only the seven look keys, so it reads the same way a
 * phone moving from the Clay page does, as Setup 1 with the Day job.
 */

import type { BackupModel } from '../../paf/plugins/settings/app/backup/backup';
import { count } from '../../paf/plugins/settings/app/backup/backup';
import { SETUPS_SECTION } from '../../paf/plugins/settings/app/library/setups';
import type { RuntimeFace } from './model/doc';
import { MODEL_KEYS } from './model/model';
import { FACE_SECTIONS } from './sections';

/** The Setups group's id. */
const SETUPS_GROUP = 'setups';

/** The Setups group's line: what it replaces, and how many setups the backup holds. */
function setupsLine(read: RuntimeFace): string {
  const used = read.setups.filter((setup) => setup !== null).length;

  return 'Replaces all five setups, their Day, Night, and Quiet Time jobs, and when night comes. The backup has ' + count(used, 'setup') + ' in use.';
}

/** Runtime's backup. */
export const RUNTIME_BACKUP: BackupModel<RuntimeFace> = {
  groups: [
    {
      id: SETUPS_GROUP,
      label: 'Setups',
      keys: MODEL_KEYS.slice(),
      // the night schedule says when the Night setup takes over, so it goes with the setups rather than
      // staying behind with Settings
      sections: [...FACE_SECTIONS, SETUPS_SECTION],
      line: setupsLine,
      take: (_face, read) => read,
    },
  ],
  local: [],
  holds: 'every setup and setting',
  waits: 'Export waits until your setups can save.',
};
