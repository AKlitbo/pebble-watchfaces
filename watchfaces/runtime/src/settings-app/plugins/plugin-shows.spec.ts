/**
 * Specs for what a slot holding a plugin readout shows on the page's watch.
 *
 * The label is the first field's name cut to the desktop's form, and the value keeps its unit only while the two fit
 * the slot. Both have to match what plugin_text.c draws on the wrist, or the page shows a label or a value the
 * watch never writes.
 */

import { describe, expect, test } from 'vitest';
import { PLUGIN_WORDS, pluginLabel, pluginText } from '../build/paint-slots';
import { CATALOGUE, PICK_1, PICK_2, plugin } from '../model/testing/plugins';
import { NO_READING, pluginShow } from './plugin-shows';

describe('pluginLabel', () => {
  /** The watch takes a code, a word, or a variable from the first word alone, so the page has to as well. */
  test.each([
    ['code', 'GAR'],
    ['title', 'Garage Door'],
    ['word', 'garage'],
    ['variable', 'gara:'],
    ['glyph', ''],
  ] as const)('writes Garage Door in the %s form as %j', (form, label) => {
    const result = pluginLabel('Garage Door', form);

    expect(result).toBe(label);
  });
});

describe('pluginText', () => {
  /** A one letter unit joins straight on, the way the face writes its own 21C, and a longer one takes a space. */
  test('joins a unit on while the two fit', () => {
    const fits = () => true;

    const result = [pluginText({ label: '', value: '21', unit: 'C' }, false, fits), pluginText({ label: '', value: '1016', unit: 'hPa' }, false, fits), pluginText({ label: '', value: '1016', unit: 'hPa' }, true, fits)];

    expect(result).toEqual(['21C', '1016 hPa', '1016hPa']);
  });

  /** A value too long for the slot drops its unit and then its last letters, keeping at least one. */
  test('drops the unit and then cuts the value until it fits', () => {
    const fits = (text: string) => text.length <= 4;

    const result = [pluginText({ label: '', value: '1016', unit: 'hPa' }, false, fits), pluginText({ label: '', value: 'Unlocked', unit: '' }, false, () => false)];

    expect(result).toEqual(['1016', 'U']);
  });
});

describe('pluginShow', () => {
  /**
   * The phone's last reading is what the wrist shows, so the slot paints it beside its field's name. Both keep the
   * plugin's own case, since the watch writes a value as it came and each desktop shapes the label its own way.
   */
  test('shows the field name and the phone reading', () => {
    const result = pluginShow(PICK_1, { library: [plugin('p1', 'Garage', 1)], catalogue: CATALOGUE });

    expect(result).toEqual({ readout: PICK_1, text: '', plugin: { label: 'value', value: 'Open', unit: '' } });
  });

  /** The watch ignores the header a panel saves, so a header saved off or custom on another face changes nothing. */
  test('names the reading the same whatever header the panel saves', () => {
    const label = (header: 'off' | 'own' | 'name') => pluginShow(PICK_1, { library: [plugin('p1', 'Garage', 1, { header, ownText: 'Door' })], catalogue: CATALOGUE }).plugin?.label;

    const result = [label('off'), label('own'), label('name')];

    expect(result).toEqual(['value', 'value', 'value']);
  });

  /** A pick whose panel the library lost has no record on the watch either, which draws a dash under Plugin. */
  test('shows a dash under Plugin for a number no panel holds', () => {
    const result = pluginShow(PICK_2, { library: [plugin('p1', 'Garage', 1)], catalogue: CATALOGUE });

    expect(result).toEqual({ readout: PICK_2, text: '', plugin: { label: PLUGIN_WORDS, value: NO_READING, unit: '' } });
  });
});
