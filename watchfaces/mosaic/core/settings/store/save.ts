/**
 * The save that follows the wearer's changes. Each change goes to the phone the moment it is made, one
 * save at a time, and the phone previews it on the watch and commits it once the changes stop.
 *
 * The Pebble app sends each ask on the settings screen's own scope, which it cancels when the screen
 * goes, so a save held back on a timer is lost to the back arrow. The phone already spaces the previews
 * and waits out a pause before it commits, so the page holds nothing back. A change made while a save
 * is out waits for that one to answer, and only the newest goes then. A page about to go sends at once
 * in the same call, past a save still out, since it never sees that answer.
 *
 * The bridge hands a failure back as an answer rather than throwing, so a failed save shows as offline
 * and tries again on the next tick until one goes through.
 */

import type { SettingValue } from '../data';

/** How long a failed save waits before it tries again. */
export const RETRY_MS = 2000;

export type SaveState = 'saved' | 'saving' | 'offline' | 'refused';

/** What the saver needs: where the values go, and who hears how it went. */
export interface SaveTarget {
  save(values: Record<string, SettingValue>): Promise<{ error?: string } | void>;
  onState(state: SaveState): void;
}

export interface Saver {
  /**
   * Takes the newest values and saves them now, or once the save out answers.
   *
   * @param values The values to save.
   * @param now True for a page about to go, which sends them in this call even past a save still out.
   */
  change(values: Record<string, SettingValue>, now?: boolean): void;
  /**
   * Saves the waiting values now rather than after the retry wait.
   *
   * @param now True for a page about to go, which sends them in this call even past a save still out.
   */
  flush(now?: boolean): void;
}

/**
 * Makes the saver.
 *
 * @param target Where the values go.
 * @return The saver.
 */
export function createSaver(target: SaveTarget): Saver {
  let waiting: Record<string, SettingValue> | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let busy = false;
  // counts the saves sent, so only the newest one's answer moves the saver on
  let sent = 0;

  function send(now = false): void {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }

    // one save at a time, so an older one can never land after a newer one. the values waiting go
    // once the save out answers. a page about to go cannot wait for that answer, so it sends at once,
    // and the bridge delivers the two in the order they went
    if (!waiting || (busy && !now)) {
      return;
    }

    const values = waiting;
    const mine = ++sent;

    waiting = null;
    busy = true;

    // a page about to go calls the host in this same call, since the page can be gone before a
    // promise runs. any other save waits one tick
    const out = now ? new Promise<{ error?: string } | void>((resolve) => resolve(target.save(values))) : Promise.resolve().then(() => target.save(values));

    out
      .then(
        (answer) => (answer && answer.error ? Promise.reject(new Error(answer.error)) : undefined)
      )
      .then(
        () => {
          if (mine !== sent) {
            return;
          }

          busy = false;
          target.onState(waiting ? 'saving' : 'saved');
          send();
        },
        () => {
          // a newer save went out past this one, so its answer is the one that counts
          if (mine !== sent) {
            return;
          }

          busy = false;
          // the newer values win if the wearer changed something while this one was out
          waiting = waiting || values;
          target.onState('offline');
          timer = setTimeout(send, RETRY_MS);
        }
      );
  }

  return {
    change(values, now = false) {
      waiting = values;
      target.onState('saving');
      send(now);
    },
    flush(now = false) {
      send(now);
    },
  };
}
