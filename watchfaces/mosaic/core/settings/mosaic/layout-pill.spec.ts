/**
 * Specs for the layout pill's words.
 *
 * The layout pill is the only place on Build that says which layout is open and what it does on the
 * watch, so a wrong job there sends the wearer to edit the night layout thinking it is the day one.
 */

import { describe, expect, test } from 'vitest';
import { ROLE_NONE } from '../layout/library';
import { pillLabel } from './layout-pill.ts';
import { emptyDoc } from '../testing/fixtures';

describe('pillLabel', () => {
  /** A layout the wearer never named reads by its number, as the Clay page names it. */
  test('names an unnamed spare layout by its number with no jobs', () => {
    const doc = emptyDoc();

    const result = pillLabel(doc, 1);

    expect(result).toEqual({ name: 'Layout 2', roles: '' });
  });

  /** One layout can be day and night at once, and the pill has to say both. */
  test('lists every job the layout does', () => {
    const doc = { ...emptyDoc(), night: 0 };

    doc.layouts[0] = { ...doc.layouts[0], name: 'Workday' };

    const result = pillLabel(doc, 0);

    expect(result).toEqual({ name: 'Workday', roles: 'Day, Night' });
  });

  /** Night switched off is ROLE_NONE, which must not read as a job on any layout. */
  test('gives no job for a role that is switched off', () => {
    const doc = { ...emptyDoc(), day: 3, night: ROLE_NONE, quiet: 3 };

    const result = pillLabel(doc, 3);

    expect(result.roles).toBe('Day, Quiet');
  });
});
