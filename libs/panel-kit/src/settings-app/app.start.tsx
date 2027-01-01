/**
 * Starts a panel-kit face's settings app through the shell: the face shaped for the watch the page opened
 * from, its model, and the app under panel-kit's store.
 */

import { App } from './app.component.tsx';
import { faceFor } from './models/face.models';
import type { FaceSetup } from './models/face.models';
import type { Host } from '../../paf/plugins/settings/app/host/host.models';
import type { SettingsEntry } from '../../paf/plugins/settings/app/app.models';
import { panelKitModel } from './services/store/panel-kit-model';
import { KEPT_TYPES } from './app.sections';
import { startSettingsApp } from '../../paf/plugins/settings/app/start.tsx';
import { StoreProvider } from './services/store/store.context';
import type { Toast } from './services/store/store';

/**
 * Draws the app into an element once the phone has answered.
 *
 * @param face The face.
 * @param host The phone, or the browser host in a browser.
 * @param root Where the app goes.
 * @return Resolves once the app is on the page.
 */
export function startSettings(face: FaceSetup, host: Host, root: HTMLElement): Promise<void> {
  let shaped = face;

  return startSettingsApp(
    {
      name: face.name,
      keptTypes: KEPT_TYPES,
      model: (platform) => {
        shaped = faceFor(face, platform);

        return panelKitModel(shaped);
      },
      draw: (opened) => (
        <StoreProvider face={shaped} page={opened.page} host={host} platform={opened.platform} doc={opened.doc} toast={opened.toast as Toast | null} notKept={opened.notKept} assignment={opened.handout} catalogue={opened.catalogue}>
          <App />
        </StoreProvider>
      ),
    },
    host,
    root
  );
}

/**
 * A panel-kit face's app as the settings plugin's dev page and site build start it.
 *
 * @param face The face.
 * @return Its name, its uuid, and the start.
 */
export function settingsEntry(face: FaceSetup): SettingsEntry {
  return { name: face.name, uuid: face.uuid, start: (host, root) => startSettings(face, host, root) };
}
