/**
 * Specs for reading the phone's folded page.
 *
 * A row has to show and hide by the same rules the Clay page reads, or a wearer sees settings that do
 * nothing, or loses ones they need. Every row type both faces' pages use has to be one the app draws.
 */

import { describe, expect, test } from 'vitest';
import gridlock from '../../../gridlock/src/pkjs/config';
import sidereel from '../../../sidereel/src/pkjs/config';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import { hasCapabilities, readPage, shows } from './page';

describe('shows', () => {
  /** Clay hands a select back as text, so a rule naming the number has to match it. */
  test('matches a rule against a select kept as text', () => {
    const row = { type: 'select', visibleWhen: { key: 'MODE', in: [1, 2] } };

    const result = shows(row, { MODE: '2' });

    expect(result).toBe(true);
  });

  /** A notIn rule hides only the values it names. */
  test('hides a notIn row for a value it names', () => {
    const row = { type: 'select', visibleWhen: { key: 'MODE', notIn: [0] } };

    const result = [shows(row, { MODE: 0 }), shows(row, { MODE: 1 })];

    expect(result).toEqual([false, true]);
  });

  /** An anyOf entry holds when one of its conditions does. */
  test('shows an anyOf row when one condition holds', () => {
    const row = { type: 'toggle', visibleWhen: { anyOf: [{ key: 'A', in: [true] }, { key: 'B', in: [true] }] } };

    const result = shows(row, { A: false, B: true });

    expect(result).toBe(true);
  });

  /** An API key row means nothing while the weather comes from a plugin, so it hides then. */
  test('hides a row marked for a select that is on the plugin', () => {
    const row = { type: 'input', pluginSourceHides: 'WEATHER_PROVIDER' };

    const result = [shows(row, { WEATHER_PROVIDER: 'plugin' }), shows(row, { WEATHER_PROVIDER: '1' })];

    expect(result).toEqual([false, true]);
  });
});

describe('hasCapabilities', () => {
  /** The Analog Clock Style row is for the square watch, so a round watch's page leaves it out. */
  test('drops a NOT_PLATFORM_GABBRO row on a round watch', () => {
    const item = { capabilities: ['NOT_PLATFORM_GABBRO'] };

    const result = [hasCapabilities(item, 'emery'), hasCapabilities(item, 'gabbro')];

    expect(result).toEqual([true, false]);
  });
});

describe('readPage', () => {
  /** A row type the app cannot draw would vanish from the page, so both faces' pages must use only types it draws. */
  test.each([
    ['gridlock', gridlock],
    ['sidereel', sidereel],
  ])('%s uses only rows the app draws', (_, config) => {
    const result = readPage(config as ClayConfigItem[], 'emery').unknown;

    expect(result).toEqual([]);
  });
});
