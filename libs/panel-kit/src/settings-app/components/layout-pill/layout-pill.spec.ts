/**
 * Specs for the layout pill's words.
 *
 * The layout pill is the only place on Build that says which layout is open, so it has to call a layout the
 * wearer never named the way the Clay page does. The jobs it lists come from the shell's roleTags.
 */

import { describe, expect, test } from 'vitest';
import { pillLabel } from './layout-pill.ts';
import { emptyDoc } from '../../testing/fixtures';

describe('pillLabel', () => {
  /** A layout the wearer never named reads by its number, as the Clay page names it. */
  test('names an unnamed spare layout by its number with no jobs', () => {
    const doc = emptyDoc();

    const result = pillLabel(doc, 1);

    expect(result).toEqual({ name: 'Layout 2', roles: '' });
  });
});
