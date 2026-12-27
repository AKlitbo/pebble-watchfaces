/**
 * Keeps the layout builder's own keys with the page's settings, and off the watch.
 *
 * The settings page has no localStorage it can keep, so what it holds for itself lives in hidden stores the
 * phone saves with the rest of the page's settings. The watch has no use for them, so the save takes them
 * out of what it sends.
 */
import type { Feature } from '../../paf/ts/pkjs/feature';

/** The message key the builder's "Keep the watch in view" choice is saved under, `1` for pinned. */
export const PIN_KEY = 'LAYOUT_PIN';

/**
 * The message key the five layouts, their names, and their jobs are kept under. The watch reads only the
 * layouts that have a job, which go under their own keys, so the library would spend several hundred bytes
 * of its inbox on every save for nothing.
 */
export const LIBRARY_KEY = 'LAYOUT_SLOTS';

const PHONE_ONLY = [PIN_KEY, LIBRARY_KEY];

/**
 * The feature a face lists in startPebbleApp, which takes the builder's own keys out of every save and restore.
 *
 * @return The feature.
 */
export function phoneOnlyKeys(): Feature {
  return (context) => ({
    settingsOut: (dict) => {
      PHONE_ONLY.forEach((name) => {
        const key = context.messageKeys[name];

        if (key !== undefined) {
          delete dict[key];
        }
      });
    },
  });
}
