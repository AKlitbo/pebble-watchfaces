/**
 * Specs for the storage the settings site and the dev page open with.
 *
 * With site data blocked, reading `window.localStorage` throws. The site read it as it loaded, so the page
 * opened blank. What is worth pinning is that the page still opens on nothing kept and every save says it
 * was not kept.
 */

import { describe, expect, test } from 'vitest';
import { browserHost } from '../browser-host';
import { pageStorage } from './page-storage';

/** A window whose localStorage throws, as Chrome's Block All Cookies makes it. */
const blocked = {
  get localStorage(): Storage {
    throw new DOMException('Access is denied for this document.', 'SecurityError');
  },
};

/** A browser host on the storage a blocked window hands back. */
function blockedHost() {
  return browserHost({ uuid: 'abc', platform: 'emery', page: () => Promise.resolve([]), storage: pageStorage(blocked) });
}

describe('pageStorage', () => {
  /** The site opened blank when the browser blocked site data, with nothing to edit or export. */
  test('opens on nothing kept when the browser blocks site data', async () => {
    const host = blockedHost();

    const result = await host.getSettings();

    expect(result.values).toEqual({});
  });

  /** A save that looked kept would lose the wearer's work on the next visit, so the top bar has to say Not Saved. */
  test('answers every save with an error when the browser blocks site data', async () => {
    const host = blockedHost();

    const result = await host.saveSettings({ LAYOUT: '0' });

    expect(result).toEqual({ error: 'This browser blocks site data' });
  });
});
