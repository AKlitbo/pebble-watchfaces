/**
 * Specs for the phone host, the settings app's side of the settings page bridge.
 *
 * The bridge hands back what the phone answered, or a failure, and a phone code that stopped can leave
 * an answer waiting for good. What is worth pinning is that a failure reaches the save as an error, so
 * the page shows offline and tries again, that a picture split over the bridge comes back whole, and
 * that the plugin catalogue is read out of the page the phone folded.
 */

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ASK_WAIT_MS, catalogueIn, guarded, phoneHost } from './phone-host';
import type { Ask } from './phone-host';
import type { ClayConfigItem } from '../../paf/ts/clay/types';

describe('guarded', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** A phone code that stopped never answers, and a save waiting on it would leave the page saying Saving for good. */
  test('gives up on an answer that never comes', async () => {
    const silent: Ask = () => new Promise(() => undefined);
    const ask = guarded(silent);

    const result = ask('alive').catch((error: Error) => error.message);

    await vi.advanceTimersByTimeAsync(ASK_WAIT_MS);

    await expect(result).resolves.toBe('the phone did not answer');
  });
});

describe('phoneHost', () => {
  /** The saver reads a failed save from its error, so a throw from the bridge has to arrive as one or the page shows Saved. */
  test('hands a failed save back as an error', async () => {
    const host = phoneHost(() => Promise.reject(new Error('no script called pkjs')));

    const result = await host.saveSettings({ LAYOUT: 'x' });

    expect(result).toEqual({ error: 'no script called pkjs' });
  });

  /** A picture larger than one bridge message comes in pieces, and a missing piece would draw a broken tile. */
  test('puts a picture split over the bridge back together', async () => {
    const pieces = ['AAA', 'BBB', 'CCC'];
    const host = phoneHost((_method, params) => Promise.resolve({ data: pieces[(params as { chunk: number }).chunk], count: pieces.length }));

    const result = await host.picture('thumbs/clock.png');

    expect(result).toBe('data:image/png;base64,AAABBBCCC');
  });
});

describe('catalogueIn', () => {
  /** The installed plugins ride in the catalogue's row, wherever the page puts it, and missing it empties the plugin editor. */
  test('reads the catalogue from its row inside a section', () => {
    const catalogue = { plugins: [{ uuid: 'u', name: 'Home Hub', sources: [] }], copy: {}, complications: [] };
    const page = [{ type: 'section', items: [{ type: 'pluginPanelCatalogue', defaultValue: JSON.stringify(catalogue) }] }] as ClayConfigItem[];

    const result = catalogueIn(page);

    expect(result).toEqual(catalogue);
  });

  /** A damaged row would throw as the page opens, which would leave the wearer with no settings at all. */
  test('reads a damaged row as an empty catalogue', () => {
    const page = [{ type: 'pluginPanelCatalogue', defaultValue: '{not json' }] as ClayConfigItem[];

    const result = catalogueIn(page);

    expect(result).toEqual({ plugins: [], copy: {}, complications: [] });
  });
});
