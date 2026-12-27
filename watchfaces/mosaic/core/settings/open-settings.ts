/**
 * Opens the settings the phone keeps, holding the app back while the watch has not sent its own.
 *
 * After a reinstall the phone keeps nothing until the watch sends its settings. If the watch does not
 * answer in time, the phone opens the page on the defaults and says so. A change made from those would
 * be saved over the settings the watch really holds, so the app does not draw until the phone has them.
 */

import type { Host, Opened } from './host';

/**
 * Asks the phone for the settings until it has the watch's.
 *
 * @param host The phone, or the browser host in a browser.
 * @param waitForRetry Tells the wearer the watch has not answered, and resolves once they ask to try again.
 * @return What the phone opened with, once it holds the watch's settings.
 */
export async function openSettings(host: Host, waitForRetry: () => Promise<void>): Promise<Opened> {
  for (;;) {
    const opened = await host.getSettings();

    if (!opened.awaitingWatch) {
      return opened;
    }

    await waitForRetry();
  }
}
