/**
 * Specs for the page the settings site serves.
 *
 * The site loads the page as a fresh phone with only a weather plugin would open it, and that phone gets
 * warnings to fix the Pebble app's other plugins. On the site those would tell a visitor to fix something
 * they cannot.
 */
import { describe, expect, test } from 'vitest';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import { sitePage } from './site-pages';

describe('sitePage', () => {
  /** A warning to enable a plugin in the Pebble app means nothing in a browser, and a card left with only its heading draws empty. */
  test('takes off every plugin note and a card left with only its heading', () => {
    const page = [
      { type: 'section', items: [{ type: 'heading', defaultValue: 'Stocks' }, { type: 'pluginNote', tone: 'warning', defaultValue: 'Update the Pebble app' }] },
      { type: 'section', items: [{ type: 'heading', defaultValue: 'Clock' }, { type: 'select', messageKey: 'CLOCK_TIME_FORMAT', defaultValue: '0' }] },
    ] as ClayConfigItem[];

    const result = sitePage(page);

    expect(result).toEqual([page[1]]);
  });

  /** The weather's Data Source moves its help into a note shown for one choice, so taking every note off left the select with no words on what it does. */
  test('keeps a note that shows for one choice of a select', () => {
    const page = [
      { type: 'section', items: [{ type: 'select', messageKey: 'WEATHER_PROVIDER' }, { type: 'pluginNote', tone: 'plain', defaultValue: 'Where the weather comes from.', visibleWhen: { key: 'WEATHER_PROVIDER', notIn: ['plugin'] } }] },
    ] as ClayConfigItem[];

    const result = sitePage(page);

    expect(result).toEqual(page);
  });
});
