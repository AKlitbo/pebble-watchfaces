/**
 * Starts a mosaic face's settings app through the shell: the face shaped for the watch the page opened
 * from, its model, and the app under mosaic's store.
 */

import { App } from './mosaic/mosaic-app.tsx';
import { faceFor } from './face';
import type { FaceSetup } from './face';
import type { Host } from '../../paf/plugins/settings/app/host/host';
import type { SettingsEntry } from '../../paf/plugins/settings/app/types';
import { mosaicModel } from './mosaic/model';
import { KEPT_TYPES } from './mosaic/sections';
import { startSettingsApp } from '../../paf/plugins/settings/app/start.tsx';
import { StoreProvider } from './store/context';
import type { Toast } from './store/store';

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
      plugins: face.data.pluginFirstId !== null,
      model: (platform) => {
        shaped = faceFor(face, platform);

        return mosaicModel(shaped);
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
 * A mosaic face's app as the settings plugin's dev page and site build start it.
 *
 * @param face The face.
 * @return Its name, its uuid, and the start.
 */
export function settingsEntry(face: FaceSetup): SettingsEntry {
  return { name: face.name, uuid: face.uuid, start: (host, root) => startSettings(face, host, root) };
}
