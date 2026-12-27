/**
 * The browser's storage for the site and the dev page, or a stand in when the browser blocks it. With site data
 * blocked, such as Chrome's Block All Cookies or Firefox with cookies off, reading `window.localStorage` itself
 * throws, and a page that reads it as it loads opens blank.
 */

import type { KeptStorage } from '../browser-host';

/** A store that holds nothing and refuses every write, so each save fails and the top bar says Not Saved. */
const BLOCKED: KeptStorage = {
  getItem: () => null,
  setItem: () => {
    throw new Error('This browser blocks site data');
  },
  removeItem: () => undefined,
};

/**
 * The window's localStorage, or the blocked stand in when reaching it throws.
 *
 * @param from Where to read it from, the window in a browser.
 * @return The storage the browser host keeps the settings in.
 */
export function pageStorage(from: { readonly localStorage: Storage }): KeptStorage {
  try {
    return from.localStorage;
  } catch {
    return BLOCKED;
  }
}
