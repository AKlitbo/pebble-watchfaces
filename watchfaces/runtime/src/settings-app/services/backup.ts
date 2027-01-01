/**
 * Runtime's side of the full backup, its Setups group. The settings plugin's backup does the rest, and reads
 * and writes a backup through Runtime's model the way the page opens and saves.
 *
 * Setups holds every key the model writes, the plugin readout library among them, and the night schedule, since
 * the five setups, their jobs, when night comes, the readouts they place, and the keys the watch wears them from
 * only make sense together. Where each reading sits on this watch stays behind, and the save works it out again.
 * Settings holds every other row, Battery among them. A backup from the Clay page holds only the seven look
 * keys, so it reads the same way a phone moving from the Clay page does, as Setup 1 with the Day job.
 */

import type { BackupModel } from '../../../paf/plugins/settings/app/backup/backup';
import { backupHas } from '../../../paf/plugins/settings/app/backup/backup';
import { SETUPS_SECTION, SETUP_NOUN } from '../../../paf/plugins/settings/app/library/setups';
import { KEPT_KEY, PANELS_KEY } from '../../../paf/plugins/settings/app/plugins/numbered-panels';
import type { RuntimeFace } from '../models/doc.models';
import { PICK_COUNT } from '../models/runtime-look';
import { MODEL_KEYS } from './runtime-model';
import { LIBRARY_KEY as SETUPS_KEY, LOOK_KEYS } from './read';
import { FACE_SECTIONS } from '../app.sections';

/** The Setups group's id. */
const SETUPS_GROUP = 'setups';

/**
 * The keys no backup carries: where each reading sits on this watch and the panels it keeps for a reinstall, which
 * the save works out again from the setups and the library.
 */
const LOCAL_KEYS: readonly string[] = [PANELS_KEY, KEPT_KEY];

/** The Setups group's line: what it replaces, and how many setups and plugin readouts the backup holds. */
function setupsLine(read: RuntimeFace): string {
  const used = read.setups.filter((setup) => setup !== null).length;

  return 'Replaces all five setups, their Day, Night, and Quiet Time jobs, when night comes, and the plugin readouts. ' + backupHas(SETUP_NOUN, used, read.library);
}

/** Runtime's backup. */
export const RUNTIME_BACKUP: BackupModel<RuntimeFace> = {
  groups: [
    {
      id: SETUPS_GROUP,
      label: 'Setups',
      keys: MODEL_KEYS.filter((key) => !LOCAL_KEYS.includes(key)),
      // the night schedule says when the Night setup takes over, so it goes with the setups rather than
      // staying behind with Settings
      sections: [...FACE_SECTIONS, SETUPS_SECTION],
      library: { looks: SETUPS_KEY },
      line: setupsLine,
      take: (_face, read) => read,
    },
  ],
  local: LOCAL_KEYS.slice(),
  // a Day slot showing a plugin readout holds a pick past the page's list of Runtime's own readouts, which the slot
  // row would turn away, and the Day setup would then lose its readout to the slots the phone holds now
  holdsValue: (key, value) => ((LOOK_KEYS.slots as readonly string[]).includes(key) ? /^[0-9]+$/.test(String(value)) && Number(value) < PICK_COUNT : undefined),
  holds: 'every setup and setting',
  noun: SETUP_NOUN,
};
