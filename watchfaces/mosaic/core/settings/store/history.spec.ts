/**
 * Specs for undo and redo.
 *
 * The edges worth pinning are a refused change, which must not leave a step that undoes nothing, and
 * the cap, which keeps a long session from growing without end.
 */

import { describe, expect, test } from 'vitest';
import { UNDO_MAX, push, redo, startHistory, undo } from './history';

describe('history', () => {
  /** A refused drop that still pushed would make the next Undo look like it did nothing. */
  test('leaves the history alone for a change that hands back the same value', () => {
    const history = startHistory({ n: 1 });

    const result = push(history, history.now);

    expect(result).toBe(history);
  });

  /** Undo then redo has to land back on the change, not a copy of the one before it. */
  test('redoes what undo took back', () => {
    const second = { n: 2 };
    const history = push(startHistory({ n: 1 }), second);

    const result = redo(undo(history)).now;

    expect(result).toBe(second);
  });

  /** A new change after an undo starts a new branch, so redo cannot bring back the old one over it. */
  test('clears redo once a new change lands', () => {
    const history = undo(push(startHistory(1), 2));

    const result = push(history, 3).future;

    expect(result).toEqual([]);
  });

  /** The page stays open for a long session, so the list keeps only the last fifty steps. */
  test('forgets the oldest step past the cap', () => {
    let history = startHistory(0);

    for (let n = 1; n <= UNDO_MAX + 5; n++) {
      history = push(history, n);
    }

    expect(history.past).toHaveLength(UNDO_MAX);
  });
});
