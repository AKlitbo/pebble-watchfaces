/**
 * Writes Runtime's part of the Doc back to the keys the watch reads.
 *
 * The Day setup goes out through the seven ordinary keys, the Night and Quiet Time setups as their codes, and
 * the whole library on the key the phone keeps for itself. Every value goes out as text, the form the Clay
 * page saved a select in, so a save right after opening writes what the watch already holds, and a move back
 * to a Clay page reads each key as it always did.
 */

import { jobCode, libraryText } from '../../../paf/plugins/settings/app/library/setup-library';
import type { Settings } from '../../../paf/plugins/settings/app/app.models';
import { SETUP_CODES } from './codec';
import type { RuntimeFace } from '../models/doc.models';
import { LIBRARY_KEY, LOOK_KEYS, ROLE_KEYS } from './read';

/**
 * Every key Runtime's part writes.
 *
 * @param face The part. Its Day setup has to hold a look.
 * @return The values by key, or null when the Day setup is empty and there is no look to write.
 */
export function writeFace(face: RuntimeFace): Settings | null {
  const daySetup = face.setups[face.day];

  if (!daySetup) {
    return null;
  }

  const day = daySetup.look;
  const values: Settings = {
    [LOOK_KEYS.desktop]: String(day.desktop),
    [LOOK_KEYS.theme]: String(day.theme),
    [LOOK_KEYS.desktopTheme]: String(day.desktopTheme),
    [ROLE_KEYS.night]: jobCode(face, face.night, SETUP_CODES),
    [ROLE_KEYS.quiet]: jobCode(face, face.quiet, SETUP_CODES),
    [LIBRARY_KEY]: libraryText(face, SETUP_CODES),
  };

  LOOK_KEYS.slots.forEach((key, slot) => {
    values[key] = String(day.slots[slot]);
  });

  return values;
}
