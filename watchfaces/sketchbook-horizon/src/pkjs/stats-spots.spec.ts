/**
 * Specs for opening an unsaved third stats spot on the distance the Tracks Readout shows.
 *
 * A wearer updating with the tracks on miles or kilometres has no third spot pick saved, and the pick opens on
 * Steps. Worth pinning are that each distance lands on its own pick, since the two lists number them apart, that
 * a saved pick always wins, that the page and the watch both get the distance while nothing is saved, and that a
 * save from the page is never changed.
 */

import { afterEach, describe, expect, test, vi } from 'vitest';
import type { ClayConfigItem } from '../../paf/ts/clay/types';
import statsSpots, { unsavedThirdSpot } from './stats-spots';

const KEYS = { HEALTH_STEPS_MODE: 10, STATS_SPOT_3: 11 };

/** Starts the feature on a phone holding these saved settings. */
function startWith(saved: Record<string, unknown>) {
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(saved) });

  return statsSpots({
    messageKeys: KEYS,
    defaults: { HEALTH_STEPS_MODE: 0, STATS_SPOT_3: 3 },
    queueSend: () => {},
    refetchDelayMs: 0,
    providers: null,
  });
}

/** A page with the third spot's row inside a section, as config.ts lays it out. */
function page(): ClayConfigItem[] {
  return [{ type: 'section', items: [{ type: 'select', messageKey: 'STATS_SPOT_3', defaultValue: 3 }] }];
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('unsavedThirdSpot', () => {
  /** The case this exists for. A page opening on Steps would turn a wearer's miles into a step count on their first save. */
  test('gives Distance in miles when the tracks show miles', () => {
    const result = unsavedThirdSpot({ HEALTH_STEPS_MODE: '1' }, {});

    expect(result).toBe(4);
  });

  /** The Tracks Readout's kilometres is 2, which as a spot pick is Heart Rate, so a straight copy would land there. */
  test('gives Distance in kilometres when the tracks show kilometres', () => {
    const result = unsavedThirdSpot({ HEALTH_STEPS_MODE: '2' }, {});

    expect(result).toBe(5);
  });

  /** The Tracks Readout's Steps is already the third spot's default, so there is nothing to change. */
  test('gives nothing when the tracks show steps', () => {
    const result = unsavedThirdSpot({ HEALTH_STEPS_MODE: '0' }, {});

    expect(result).toBeNull();
  });

  /** A wearer who picked Steps on purpose must keep it, whatever the tracks showed before. */
  test('gives nothing once a third spot pick is saved, even Steps', () => {
    const result = unsavedThirdSpot({ HEALTH_STEPS_MODE: '1', STATS_SPOT_3: '3' }, {});

    expect(result).toBeNull();
  });
});

describe('page', () => {
  /** The row sits inside a section, so a walk of the top level alone would leave it on Steps. */
  test('opens the row on Distance in miles for a wearer on miles', () => {
    const hooks = startWith({ HEALTH_STEPS_MODE: '1' });

    const result = hooks.page?.(page());

    expect(result?.[0].items?.[0].defaultValue).toBe(4);
  });
});

describe('settingsOut', () => {
  /** An update restores the watch from the phone's saved settings, which hold no third spot pick yet. */
  test('adds Distance in kilometres to a restore that carries no third spot pick', () => {
    const hooks = startWith({ HEALTH_STEPS_MODE: '2' });
    const dict: AppMessageDict = { [KEYS.HEALTH_STEPS_MODE]: '2' };

    hooks.settingsOut?.(dict);

    expect(dict[KEYS.STATS_SPOT_3]).toBe(5);
  });

  /** The page always sends the row, so what the wearer picked there goes to the watch unchanged. */
  test('leaves a third spot pick the dict already carries', () => {
    const hooks = startWith({ HEALTH_STEPS_MODE: '1' });
    const dict: AppMessageDict = { [KEYS.HEALTH_STEPS_MODE]: '1', [KEYS.STATS_SPOT_3]: '3' };

    hooks.settingsOut?.(dict);

    expect(dict[KEYS.STATS_SPOT_3]).toBe('3');
  });
});
