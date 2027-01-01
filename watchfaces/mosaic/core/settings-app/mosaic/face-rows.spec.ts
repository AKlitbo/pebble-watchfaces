// @vitest-environment jsdom
/**
 * Specs for the switches a face shows the other way round.
 *
 * Sidereel's Animations switch saves Reduce Motion, which released watches read as on for a still reel. What is
 * worth pinning is that a wearer's saved choice reads the right way on the page, and that a tap saves the key
 * and value the watch already reads, so a choice made before the rename carries over.
 */

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { NOW, runScene, tap } from '../baseline/harness';
import type { Run } from '../baseline/harness';

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined })) as unknown as typeof window.matchMedia;
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

afterEach(() => {
  vi.useRealTimers();
});

/** The Animations switch on the page. */
function animationsSwitch(run: Run): HTMLElement {
  return run.row('APPEARANCE_REDUCE_MOTION').querySelector('[role="switch"]') as HTMLElement;
}

describe('the Animations switch', () => {
  /** A wearer who turned Reduce Motion on has a still reel, so the switch has to read off, and on for a scrolling one. */
  test.each([
    [true, 'false'],
    [false, 'true'],
  ])('reads a saved Reduce Motion of %s as checked %s', async (saved, shown) => {
    let checked: string | null = null;

    await runScene({ face: 'sidereel', platform: 'emery', kept: { APPEARANCE_REDUCE_MOTION: saved }, steps: [{ name: 'read the switch', run: (run) => void (checked = animationsSwitch(run).getAttribute('aria-checked')) }] });

    expect(checked).toBe(shown);
  });

  /** Turning animations off has to save Reduce Motion on, or the reel keeps scrolling on the watch. */
  test('saves Reduce Motion on when turned off', async () => {
    const result = await runScene({ face: 'sidereel', platform: 'emery', kept: { APPEARANCE_REDUCE_MOTION: false }, steps: [{ name: 'turn animations off', run: (run) => tap(run, animationsSwitch(run)) }] });

    expect(result.steps[1].sent.map((save) => save.APPEARANCE_REDUCE_MOTION)).toEqual([true]);
  });
});
