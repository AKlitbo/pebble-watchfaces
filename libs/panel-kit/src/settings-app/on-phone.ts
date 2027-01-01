/** Starts a panel-kit face's settings app on the phone, inside the framework's loader page. */

import { startSettings } from './main';
import type { FaceSetup } from './face';
import { startOnPhone as startShellOnPhone } from '../../paf/plugins/settings/app/host/on-phone';

/**
 * Starts the app for one face.
 *
 * @param face The face.
 */
export function startOnPhone(face: FaceSetup): void {
  startShellOnPhone((host, root) => startSettings(face, host, root));
}
