/**
 * Specs for the page the settings site serves.
 *
 * The site loads the page as a fresh phone with no plugins would open it, and that phone gets warnings to
 * fix the Pebble app's plugins. On the site those would tell a visitor to fix something they cannot.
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
});
