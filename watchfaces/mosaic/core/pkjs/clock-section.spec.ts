/**
 * Specs for the family's Clock section.
 *
 * The alternate time zone row has to stay a time zone search, since the watch reads an offset from it rather
 * than a place.
 */

import { describe, test, expect } from 'vitest';
import { timeZoneItem } from './clock-section';

describe('timeZoneItem', () => {
  /** Without the time zone flag the search saves a place, and the watch wants an offset from this key. */
  test('is a time zone search on the CLOCK_TIMEZONE_1 key', () => {
    const result = timeZoneItem();

    expect(result).toMatchObject({ type: 'locationsearch', messageKey: 'CLOCK_TIMEZONE_1', timeZone: true });
  });
});
