/**
 * Specs for keeping the layout builder's own keys off the watch.
 *
 * The pin and the layout library are the page's own, and a key the watch was never built for only spends room
 * in its inbox, so a save that let one through is the bug worth pinning.
 */

import { describe, expect, test } from 'vitest';
import { phoneOnlyKeys, LIBRARY_KEY, PIN_KEY } from './phone-only-keys';

/** The feature started with the message keys a face gives it. */
function started(messageKeys: Record<string, number>) {
  return phoneOnlyKeys()({ messageKeys: messageKeys, defaults: {}, queueSend: () => {}, refetchDelayMs: 0, providers: null });
}

describe('phoneOnlyKeys', () => {
  /** The library reaching the watch spent up to 747 bytes of its inbox on every save, on a key no watch code reads. */
  test('takes the pin and the library out of what a save or restore sends the watch', () => {
    const hooks = started({ [PIN_KEY]: 10071, [LIBRARY_KEY]: 10070, LAYOUT: 10002 });
    const dict: Record<number, string | number> = { 10071: '1', 10070: '{"layouts":[]}', 10002: '6,0,0,2,1' };

    hooks.settingsOut?.(dict);

    expect(dict).toEqual({ 10002: '6,0,0,2,1' });
  });

  /** A face that never declared the keys has nothing to take out, and a throw would skip the hook. */
  test('leaves the save alone on a face without the keys', () => {
    const hooks = started({ LAYOUT: 10002 });
    const dict: Record<number, string | number> = { 10002: '6,0,0,2,1' };

    hooks.settingsOut?.(dict);

    expect(dict).toEqual({ 10002: '6,0,0,2,1' });
  });
});
