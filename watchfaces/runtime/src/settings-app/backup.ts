/**
 * Runtime's side of the full backup: its Setups group, and how a backup's values are read and written. The
 * settings plugin's backup does the rest.
 *
 * Setups holds every key the model writes and the night schedule, since the five setups, their jobs, when night
 * comes, and the keys the watch wears them from only make sense together. Settings holds every other row,
 * Battery among them. A
 * backup from the Clay page holds only the seven look keys, so it reads the same way a phone moving from the
 * Clay page does, as Setup 1 with the Day job.
 */

import type { BackupApp, BackupModel } from '../../paf/plugins/settings/app/backup/backup';
import { count } from '../../paf/plugins/settings/app/backup/backup';
import { writeDoc } from '../../paf/plugins/settings/app/store/doc';
import { readSettings } from '../../paf/plugins/settings/app/store/values';
import type { FaceModel } from '../../paf/plugins/settings/app/types';
import type { RuntimeChange, RuntimeFace } from './model/doc';
import { MODEL_KEYS } from './model/model';
import { FACE_SECTIONS, SETUPS_SECTION } from './sections';

/** The most bytes a pasted backup can run to. The setups are a few hundred bytes and the settings a few more. */
export const BACKUP_BYTES_MAX = 16 * 1024;

/** The Setups group's id. */
export const SETUPS_GROUP = 'setups';

/**
 * The face a backup belongs to.
 *
 * @param name The face's name.
 * @param uuid The face's uuid.
 * @return The app a backup carries.
 */
export function backupApp(name: string, uuid: string): BackupApp {
  return { uuid, name };
}

/** The Setups group's line: what it replaces, and how many setups the backup holds. */
function setupsLine(read: RuntimeFace): string {
  const used = read.setups.filter((setup) => setup !== null).length;

  return 'Replaces all five setups, their Day, Night, and Quiet Time jobs, and when night comes. The backup has ' + count(used, 'setup') + ' in use.';
}

/**
 * Runtime's backup.
 *
 * @param model Runtime's model, which reads and writes the Setups group.
 * @return The backup's model.
 */
export function runtimeBackup(model: FaceModel<RuntimeFace, RuntimeChange>): BackupModel<RuntimeFace> {
  return {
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
    read: (values, page, platform, catalogue) => {
      const opened = model.read(values, page, platform, catalogue);

      return { doc: { settings: readSettings(page, values), face: opened.face }, notes: { [SETUPS_GROUP]: opened.toast ? opened.toast.text : '' } };
    },
    write: (doc) => writeDoc(model, doc).values,
  };
}
