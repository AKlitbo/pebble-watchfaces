/**
 * Starts a face's settings app on the phone, inside the framework's loader page.
 *
 * The loader leaves its `ask` on the window before it runs the app. The app pings the phone while it
 * is open, so the phone knows when the wearer has backed out, and hands the pictures over the bridge.
 */

import { startSettings } from './main';
import type { FaceSetup } from './face';
import { ALIVE_MS, phoneHost } from './phone-host';
import type { Ask } from './phone-host';
import { setPictureSource } from './pictures';

declare global {
  interface Window {
    /** The loader's ask, which the framework's loader page leaves here before it runs the app. */
    ownPageAsk?: Ask;
  }
}

/**
 * Starts the app for one face.
 *
 * @param face The face.
 */
export function startOnPhone(face: FaceSetup): void {
  const root = document.getElementById('app') as HTMLElement;
  const ask = window.ownPageAsk;

  // the loader marks its waiting line as a status, which the whole app must not stay
  root.removeAttribute('role');

  if (!ask) {
    root.textContent = 'Update the Pebble app to change these settings.';
    return;
  }

  const host = phoneHost(ask);

  setPictureSource((name) => host.picture(name));

  // a ping that fails is only a missed beat, and the next one goes on time
  setInterval(() => {
    ask('alive', {}).catch(() => undefined);
  }, ALIVE_MS);

  startSettings(face, host, root).catch((error: unknown) => {
    root.textContent = 'Settings could not open: ' + (error instanceof Error ? error.message : String(error));
  });
}
