/**
 * Starts Runtime's settings app through the settings plugin: the host, the Desktop 95 skin's fonts, the
 * model, and the app under the shell's store.
 */

import { ShellProvider } from '../../paf/plugins/settings/app/context.tsx';
import type { Host } from '../../paf/plugins/settings/app/host/host';
import { startSettingsApp } from '../../paf/plugins/settings/app/start.tsx';
import type { SettingsEntry } from '../../paf/plugins/settings/app/types';
import { MODEL, NAME, UUID, reduce, startState } from './face';
import type { RuntimeToast } from './face';
import type { RuntimeChange, RuntimeFace } from './model/doc';
import { RuntimeApp } from './runtime-app.tsx';
import { KEPT_TYPES } from './sections';
import { RUNTIME_SKIN } from './skin/skin';

/**
 * Draws the app into an element once the phone has answered.
 *
 * @param host The phone, or the browser host in a browser.
 * @param root Where the app goes.
 * @return Resolves once the app is on the page.
 */
export function startRuntime(host: Host, root: HTMLElement): Promise<void> {
  return startSettingsApp<RuntimeFace, RuntimeChange>(
    {
      name: NAME,
      skin: RUNTIME_SKIN,
      keptTypes: KEPT_TYPES,
      // the readout sheet's Complications and Plugins tiles read the phone's plugins, so the page asks for them
      // before it opens
      plugins: true,
      model: () => MODEL,
      draw: (opened) => (
        <ShellProvider model={MODEL} reduce={reduce} start={() => startState(opened.doc, opened.toast as RuntimeToast | null)} host={host} platform={opened.platform} page={opened.page} notKept={opened.notKept} assignment={opened.handout} catalogue={opened.catalogue}>
          <RuntimeApp />
        </ShellProvider>
      ),
    },
    host,
    root
  );
}

/** Runtime's app as the settings plugin's dev page and site build start it. */
export const entry: SettingsEntry = { name: NAME, uuid: UUID, start: startRuntime };
