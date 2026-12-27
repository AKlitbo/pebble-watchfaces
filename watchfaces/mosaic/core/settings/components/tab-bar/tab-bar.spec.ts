/**
 * Specs for the bottom bar.
 *
 * The bar opens every page past Build, so a tab for a page the face has nothing for opens an empty page.
 * The count on Plugins comes from the picked complications a layout lacks and has room for, which
 * model/budget.spec.ts pins.
 */

import { describe, expect, test } from 'vitest';
import { tabsFor } from './tab-bar.ts';

describe('tabsFor', () => {
  /** A Plugins tab on a face with no plugin panels would open an empty page. */
  test('leaves out Plugins on a face without plugin panels', () => {
    const result = tabsFor(false).map((tab) => tab.label);

    expect(result).toEqual(['Build', 'Look', 'Settings']);
  });
});
