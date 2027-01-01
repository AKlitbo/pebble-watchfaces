/**
 * The layout builder's own keys, which the framework's phoneOnlyKeys keeps with the page's settings and off
 * the watch.
 *
 * The settings page has no localStorage it can keep, so what the builder holds for itself lives in hidden
 * stores the phone saves with the rest of the page's settings. The watch has no use for them.
 */

/** The message key the builder's "Keep the watch in view" choice is saved under, `1` for pinned. */
export const PIN_KEY = 'LAYOUT_PIN';

/**
 * The message key the five layouts, their names, and their jobs are kept under. The watch reads only the
 * layouts that have a job, which go under their own keys, so the library would spend several hundred bytes
 * of its inbox on every save for nothing.
 */
export const LIBRARY_KEY = 'LAYOUT_SLOTS';

/** Both keys, as each face hands them to phoneOnlyKeys in startPebbleApp. */
export const BUILDER_KEYS = [PIN_KEY, LIBRARY_KEY];
