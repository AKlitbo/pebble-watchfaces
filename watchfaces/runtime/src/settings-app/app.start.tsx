/**
 * Starts Runtime's settings app through the settings plugin: the host, the Desktop 95 skin's fonts, the
 * model, and the app under the shell's store.
 */

import type { Host } from '../../paf/plugins/settings/app/host/host.models';
import { drawShell, startSettingsApp } from '../../paf/plugins/settings/app/start.tsx';
import type { SettingsEntry } from '../../paf/plugins/settings/app/app.models';
import { MODEL, NAME, UUID, reduce, startState } from './face';
import type { RuntimeChange, RuntimeFace } from './models/doc.models';
import { RuntimeApp } from './app.component.tsx';
import { KEPT_TYPES } from './app.sections';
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
      model: () => MODEL,
      draw: drawShell({ model: MODEL, reduce, start: startState, host, App: RuntimeApp }),
    },
    host,
    root
  );
}

/** Runtime's app as the settings plugin's dev page and site build start it. */
export const entry: SettingsEntry = { name: NAME, uuid: UUID, start: startRuntime };
