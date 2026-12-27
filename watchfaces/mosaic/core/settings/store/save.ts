/**
 * The save that follows the wearer's changes. Each change goes to the phone the moment it is made, one
 * save at a time, and the phone previews it on the watch and commits it once the changes stop.
 *
 * The Pebble app sends each ask on the settings screen's own scope, which it cancels when the screen
 * goes, so a save held back on a timer is lost to the back arrow. The phone already spaces the previews
 * and waits out a pause before it commits, so the page holds nothing back. A change made while a save
 * is out waits for that one to answer, and only the newest goes then.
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
  /** Takes the newest values and saves them now, or once the save out answers. */
  change(values: Record<string, SettingValue>): void;
  /** Saves the waiting values now rather than after the retry wait, for a page about to close. */
  flush(): void;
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

  function send(): void {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }

    // one save at a time, so an older one can never land after a newer one. the values waiting go
    // once the save out answers
    if (!waiting || busy) {
      return;
    }

    const values = waiting;

    waiting = null;
    busy = true;

    Promise.resolve()
      .then(() => target.save(values))
      .then(
        (answer) => (answer && answer.error ? Promise.reject(new Error(answer.error)) : undefined)
      )
      .then(
        () => {
          busy = false;
          target.onState(waiting ? 'saving' : 'saved');
          send();
        },
        () => {
          busy = false;
          // the newer values win if the wearer changed something while this one was out
          waiting = waiting || values;
          target.onState('offline');
          timer = setTimeout(send, RETRY_MS);
        }
      );
  }

  return {
    change(values) {
      waiting = values;
      target.onState('saving');
      send();
    },
    flush() {
      send();
    },
  };
}
