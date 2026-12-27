/**
 * Undo and redo over the Doc. Every change pushes the Doc it replaced, and the list forgets the oldest
 * past fifty. The list lives only while the page is open, so a fresh visit starts with nothing to undo.
 */

/** The Doc now, with the ones before and after it. */
export interface History<T> {
  past: T[];
  now: T;
  future: T[];
}

/** How many changes undo reaches back. */
export const UNDO_MAX = 50;

/**
 * A history with nothing to undo.
 *
 * @param now The Doc the page opens on.
 * @return The history.
 */
export function startHistory<T>(now: T): History<T> {
  return { past: [], now, future: [] };
}

/**
 * Takes on a new Doc. A change that hands back the same Doc, a refused one, leaves the history alone,
 * so undo never steps through a change that did nothing.
 *
 * @param history The history.
 * @param next The new Doc.
 * @return The history with it.
 */
export function push<T>(history: History<T>, next: T): History<T> {
  if (next === history.now) {
    return history;
  }

  return { past: [...history.past, history.now].slice(-UNDO_MAX), now: next, future: [] };
}

/**
 * Steps back one change, or stays put with nothing to undo.
 *
 * @param history The history.
 * @return The history one change back.
 */
export function undo<T>(history: History<T>): History<T> {
  if (history.past.length === 0) {
    return history;
  }

  return { past: history.past.slice(0, -1), now: history.past[history.past.length - 1], future: [history.now, ...history.future] };
}

/**
 * Steps forward one change, or stays put with nothing to redo.
 *
 * @param history The history.
 * @return The history one change forward.
 */
export function redo<T>(history: History<T>): History<T> {
  if (history.future.length === 0) {
    return history;
  }

  return { past: [...history.past, history.now], now: history.future[0], future: history.future.slice(1) };
}
