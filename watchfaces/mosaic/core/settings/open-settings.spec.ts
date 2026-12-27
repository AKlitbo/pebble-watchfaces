/**
 * Specs for opening the settings the phone keeps.
 *
 * After a reinstall the phone can open the page on the defaults when the watch never answered. The app
 * must not draw those, since the first change would save them over the watch's real settings.
 */

import { describe, expect, test } from 'vitest';
import type { Host, Opened } from './host';
import { openSettings } from './open-settings';

/** A phone that answers each open with the next of the given answers. */
function phoneAnswering(answers: Opened[]): Host & { opens: number } {
  const host = {
    opens: 0,
    getSettings() {
      host.opens++;

      return Promise.resolve(answers.shift() as Opened);
    },
  };

  return host as unknown as Host & { opens: number };
}

describe('openSettings', () => {
  /** Drawing the defaults the phone fell back on would let the first change replace the settings the watch holds. */
  test('asks again rather than open on defaults the watch never sent', async () => {
    const seeded: Opened = { page: [], values: { A: { value: 2 } }, platform: 'emery' };
    const host = phoneAnswering([{ page: [], values: {}, platform: 'emery', awaitingWatch: true }, seeded]);
    let retries = 0;

    const result = await openSettings(host, () => {
      retries++;

      return Promise.resolve();
    });

    expect(retries).toBe(1);
    expect(result).toBe(seeded);
  });
});
