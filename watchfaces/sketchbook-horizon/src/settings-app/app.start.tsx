/**
 * Starts Sketchbook Horizon's settings app through the settings plugin: the host, the hand font, the model, and
 * the app under the shell's store.
 */

import type { Host } from '../../paf/plugins/settings/app/host/host.models';
import { drawShell, startSettingsApp } from '../../paf/plugins/settings/app/start.tsx';
import type { SettingsEntry } from '../../paf/plugins/settings/app/app.models';
import { MODEL, NAME, UUID, reduce, startState } from './face';
import type { HorizonChange, HorizonFace } from './models/doc.models';
import { HorizonApp } from './app.component.tsx';
import { KEPT_TYPES } from './app.sections';
import { HORIZON_SKIN } from './skin/skin';

/**
 * Draws the app into an element once the phone has answered.
 *
 * @param host The phone, or the browser host in a browser.
 * @param root Where the app goes.
 * @return Resolves once the app is on the page.
 */
export function startHorizon(host: Host, root: HTMLElement): Promise<void> {
  return startSettingsApp<HorizonFace, HorizonChange>(
    {
      name: NAME,
      skin: HORIZON_SKIN,
      keptTypes: KEPT_TYPES,
      model: () => MODEL,
      draw: drawShell({ model: MODEL, reduce, start: startState, host, App: HorizonApp }),
    },
    host,
    root
  );
}

/** Sketchbook Horizon's app as the settings plugin's dev page and site build start it. */
export const entry: SettingsEntry = { name: NAME, uuid: UUID, start: startHorizon };
