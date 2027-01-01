/**
 * Specs for what a slot holding a plugin readout shows on the page's watch.
 *
 * The label is the panel's header cut to the desktop's form, and a value in a tight column loses its spaces and
 * keeps seven letters. Both have to match what readout.c draws on the wrist, or the page shows a label the watch
 * never writes.
 */

import { describe, expect, test } from 'vitest';
import { pluginLabel } from '../build/paint-slots';
import { CATALOGUE, PICK_1, PICK_2, plugin } from '../model/testing/plugins';
import { NO_READING, pluginShow, pluginValue } from './plugin-shows';

describe('pluginLabel', () => {
  /** Spaces counting toward the letters would write GA for GARAGE DOOR, which reads as nothing. */
  test.each([
    ['code', 'GAR'],
    ['title', 'Garage Door'],
    ['word', 'garage door'],
    ['variable', 'gara:'],
    ['glyph', ''],
  ] as const)('writes Garage Door in the %s form as %j', (form, label) => {
    const result = pluginLabel('Garage Door', form);

    expect(result).toBe(label);
  });
});

describe('pluginValue', () => {
  /** A tight column fits seven letters, so a longer value would run into the next slot. */
  test('squeezes the spaces out and keeps seven letters in a tight form', () => {
    const result = [pluginValue('1016.4 hPa', 'code'), pluginValue('1016.4 hPa', 'title')];

    expect(result).toEqual(['1016.4h', '1016.4 hPa']);
  });
});

describe('pluginShow', () => {
  /** The phone's last reading is what the wrist shows, so the slot paints it under the panel's header. */
  test('shows the panel header and the phone reading', () => {
    const result = pluginShow(PICK_1, 'title', { library: [plugin('p1', 'Garage', 1)], catalogue: CATALOGUE });

    expect(result).toEqual({ readout: PICK_1, text: 'OPEN', plugin: { label: 'GARAGE DOOR' } });
  });

  /** A pick whose panel the library lost has no record on the watch either, which draws a dash and no label. */
  test('shows a dash with no label for a number no panel holds', () => {
    const result = pluginShow(PICK_2, 'title', { library: [plugin('p1', 'Garage', 1)], catalogue: CATALOGUE });

    expect(result).toEqual({ readout: PICK_2, text: NO_READING, plugin: { label: null } });
  });
});
