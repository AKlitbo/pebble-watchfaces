/**
 * Specs for what a slot holding a plugin readout shows on the page's watch.
 *
 * The label is the first field's name cut to the desktop's form, and the value keeps its unit only while the two fit
 * the slot. Both have to match what plugin_text.c draws on the wrist, or the page shows a label or a value the
 * watch never writes.
 */

import { describe, expect, test } from 'vitest';
import { PLUGIN_WORDS, cutKeeping, pluginLabel, pluginText } from '../build/paint-slots';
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

  /** Desktop 2000 names its own readouts in titles, so a plugin's temperature has to read Temperature beside them as the watch writes it. */
  test.each([
    ['temperature', 'Temperature'],
    ['Garage door', 'Garage door'],
    ['2nd floor', '2nd floor'],
  ])('writes %j as the title %j', (words, title) => {
    const result = pluginLabel(words, 'title');

    expect(result).toBe(title);
  });

  /**
   * The wearer picked a Custom label, so the watch writes all of it, spaces included, in the desktop's own case: in
   * lowercase on a word or variable desktop, as typed on Desktop 2000, and as the code's three capitals.
   */
  test.each([
    ['word', 'back door'],
    ['variable', 'back door:'],
    ['code', 'BAC'],
    ['title', 'Back Door'],
  ] as const)('writes a Custom Back Door in the %s form as %j', (form, label) => {
    const result = pluginLabel('Back Door', form, true);

    expect(result).toBe(label);
  });

  /** Desktop 2000 raises an Auto label's first letter, but a Custom pH stays as the wearer typed it. */
  test('keeps a Custom label in its own case on a title desktop', () => {
    const result = [pluginLabel('pH', 'title', true), pluginLabel('pH', 'title')];

    expect(result).toEqual(['pH', 'PH']);
  });
});

describe('cutKeeping', () => {
  /** A cut Custom variable keeps its colon, and a space the cut leaves goes, so it reads back: and never back :. */
  test('keeps the colon and drops a space left at the end', () => {
    const fits = (text: string) => text.length <= 5;

    const result = cutKeeping('back door:', 1, fits);

    expect(result).toBe('back:');
  });

  /** However narrow the box, one character of the words stays, so the label never reads as a lone colon. */
  test('keeps one character before the colon', () => {
    const result = cutKeeping('back door:', 1, () => false);

    expect(result).toBe('b:');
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

    expect(result).toEqual({ readout: PICK_1, text: '', plugin: { label: 'value', value: 'Open', unit: '', own: false } });
  });

  /**
   * The watch reads only a Custom label of the header a panel saves, so a header saved off or on Source Name on
   * another face names the reading by its field, and a Custom one by the wearer's text.
   */
  test('names the reading by its field unless the label is Custom', () => {
    const label = (header: 'off' | 'own' | 'name') => pluginShow(PICK_1, { library: [plugin('p1', 'Garage', 1, { header, ownText: 'Door' })], catalogue: CATALOGUE }).plugin;

    const result = [label('off'), label('own'), label('name')].map((show) => [show?.label, show?.own]);

    expect(result).toEqual([
      ['value', false],
      ['Door', true],
      ['value', false],
    ]);
  });

  /**
   * A Custom text the phone cuts to nothing, or one only of symbols, would leave a code, word, or variable slot with
   * no label, so the watch names the reading the Auto way.
   */
  test('names a Custom label with no letters the Auto way', () => {
    const show = (ownText: string) => pluginShow(PICK_1, { library: [plugin('p1', 'Garage', 1, { header: 'own', ownText })], catalogue: CATALOGUE }).plugin;

    const result = [show('\u2605\u2605'), show('%--')].map((each) => [each?.label, each?.own]);

    expect(result).toEqual([
      ['value', false],
      ['value', false],
    ]);
  });

  /** A pick whose panel the library lost has no record on the watch either, which draws a dash under Plugin. */
  test('shows a dash under Plugin for a number no panel holds', () => {
    const result = pluginShow(PICK_2, { library: [plugin('p1', 'Garage', 1)], catalogue: CATALOGUE });

    expect(result).toEqual({ readout: PICK_2, text: '', plugin: { label: PLUGIN_WORDS, value: NO_READING, unit: '' } });
  });
});
