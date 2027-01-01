/**
 * Specs for the Phone section.
 *
 * The card holds nothing of its own, only the marks the phone puts the phone battery and music notes
 * under. The providers' last pass takes the empty marks off, so the card has to leave the page when no
 * note landed and stay when one did. Each test runs that pass with the framework's own dropRows.
 */

import { describe, test, expect } from 'vitest';
import { dropRows } from '../../../paf/ts/clay/rows';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import { phoneSection } from './phone-section';

/** The providers' last pass, which drops every mark that shows no text of its own. */
function dropMarks(page: ClayConfigItem[]): ClayConfigItem[] {
  dropRows(page, (item) => item.type === 'text' && item.pluginSourceRows !== undefined && item.defaultValue === undefined);

  return page;
}

describe('phoneSection', () => {
  /** With both plugins on, a card left behind would be a Phone heading over nothing. */
  test('leaves the page when no note lands under its marks', () => {
    const page = [phoneSection({ music: true })];

    const result = dropMarks(page);

    expect(result).toEqual([]);
  });

  /** A missing Phone plugin has to be said under a Phone heading, not in a stray card at the foot. */
  test('keeps the card with the note that landed under the phone mark', () => {
    const section = phoneSection({ music: true });
    const items = section.items as ClayConfigItem[];
    const note: ClayConfigItem = { type: 'pluginNote', defaultValue: 'Turn on the Phone plugin.' };

    items.splice(items.findIndex((row) => row.pluginSourceRows === 'phone') + 1, 0, note);

    const result = dropMarks([section]);

    expect(result).toEqual([{ type: 'section', items: [items[0], note] }]);
  });
});
