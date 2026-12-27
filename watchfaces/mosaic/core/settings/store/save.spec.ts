/**
 * Specs for the save that follows the wearer's changes.
 *
 * The Pebble app drops an ask still out when the settings screen goes, so a change has to reach the
 * phone the moment it is made. Saves still go one at a time with the newest winning, and a save the
 * phone did not take has to be tried again, since the bridge hands a failure back as an answer rather
 * than throwing.
 */

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { RETRY_MS, createSaver } from './save';
import type { SaveState } from './save';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

/** A saver over a recording target, whose answers the test hands in. */
function recording(answers: ({ error?: string } | void)[] = []) {
  const saves: Record<string, unknown>[] = [];
  const states: SaveState[] = [];
  const saver = createSaver({
    save: (values) => {
      saves.push(values);

      return Promise.resolve(answers.shift());
    },
    onState: (state) => states.push(state),
  });

  return { saves, states, saver };
}

/** A saver whose saves stay out until the test answers the newest one. */
function holding() {
  const saves: Record<string, unknown>[] = [];
  const answers: Array<(answer?: { error?: string }) => void> = [];
  const saver = createSaver({
    save: (values) => {
      saves.push(values);

      return new Promise<{ error?: string } | void>((resolve) => {
        answers.push(resolve);
      });
    },
    onState: () => undefined,
  });

  return { saves, answers, saver };
}

/** Lets the promise chains run without moving any timer. */
async function settle(): Promise<void> {
  for (let tick = 0; tick < 10; tick++) {
    await Promise.resolve();
  }
}

describe('createSaver', () => {
  /** A save held back on a timer is lost when the wearer backs out within it, since the Pebble app drops the ask with the screen. */
  test('sends a change to the phone at once', async () => {
    const { saves, saver } = recording();

    saver.change({ A: 1 });
    await settle();

    expect(saves).toEqual([{ A: 1 }]);
  });

  /** Two saves out at once could land out of order and leave the phone on the older values. */
  test('sends only the newest of the changes made while a save is out', async () => {
    const { saves, answers, saver } = holding();

    saver.change({ A: 1 });
    await settle();
    saver.change({ A: 2 });
    saver.change({ A: 3 });
    answers[0]();
    await settle();

    expect(saves).toEqual([{ A: 1 }, { A: 3 }]);
  });

  /** The bridge answers a failure with an error, so reading only a throw would show Synced for a save that never landed. */
  test('shows offline for a save the phone answered with an error', async () => {
    const { states, saver } = recording([{ error: 'no phone' }]);

    saver.change({ A: 1 });
    await settle();

    expect(states[states.length - 1]).toBe('offline');
  });

  /** A save that failed once has to go again on its own, or the watch keeps the old settings with no one told. */
  test('tries a failed save again after the retry wait', async () => {
    const { saves, saver } = recording([{ error: 'no phone' }]);

    saver.change({ A: 1 });
    await settle();
    await vi.advanceTimersByTimeAsync(RETRY_MS);

    expect(saves).toEqual([{ A: 1 }, { A: 1 }]);
  });

  /** A page closing cannot wait out the retry, so a flush sends a failed save straight away. */
  test('sends a failed save on a flush without waiting out the retry', async () => {
    const { saves, saver } = recording([{ error: 'no phone' }]);

    saver.change({ A: 1 });
    await settle();
    saver.flush();
    await settle();

    expect(saves).toEqual([{ A: 1 }, { A: 1 }]);
  });

  /** A reload or the Pebble app closing the page never runs a promise, so a save left for the next tick never went. */
  test('sends a change for a page about to go in the same call', () => {
    const { saves, saver } = recording();

    saver.change({ A: 1 }, true);

    expect(saves).toEqual([{ A: 1 }]);
  });

  /** The page is gone before the save out answers, so the last change would wait for an answer that never comes. */
  test('sends past a save still out for a page about to go', async () => {
    const { saves, saver } = holding();

    saver.change({ A: 1 });
    await settle();
    saver.change({ A: 2 }, true);

    expect(saves).toEqual([{ A: 1 }, { A: 2 }]);
  });

  /** The older save failing after the newer went would try it again and leave the phone on the older values. */
  test('never tries an older save again once a newer one went past it', async () => {
    const { saves, answers, saver } = holding();

    saver.change({ A: 1 });
    await settle();
    saver.change({ A: 2 }, true);
    answers[0]({ error: 'no phone' });
    answers[1]();
    await settle();
    await vi.advanceTimersByTimeAsync(RETRY_MS);

    expect(saves).toEqual([{ A: 1 }, { A: 2 }]);
  });
});
