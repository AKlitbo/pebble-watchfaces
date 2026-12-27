/**
 * Specs for the colours a panel paints with, worked out the way the watch does.
 *
 * The swatches, the picker's example, and the painted pictures show these, so a step out of the watch's order
 * shows the wearer a colour the watch never paints: the theme's base, the Vibrant table by colour group under
 * Vibrant, then the panel's own Look colours, each unset channel keeping what is under it. Each panel has its own
 * Look colours, so a colour on one panel of a group showing on another is the bug these catch, and so is a part
 * drawn inside a panel taking that panel's colours rather than its own.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../gridlock/src/settings/main';
import { THEME_MONO_INVERSE, THEME_MONO, THEME_VIBRANT, panelColours, panelSlots } from './colours';

/** Big Hour's id, which shares the Digital Clock's Vibrant colour. */
const BIG_HOUR = 53;

/** The Digital Clock's id, the head of Big Hour's colour group. */
const DIGITAL_CLOCK = 1;

/** Red on an accent, as the appearance string keeps it. */
const RED = { accent: 0xf0, value: null, icon: null, subtitle: null };

describe('panelColours', () => {
  /** Each theme starts the panel somewhere else, and only Vibrant brings the table's colour. */
  test.each([
    ['Mono', THEME_MONO, { accent: '#FF0000', value: '#FFFFFF', icon: '#FFFFFF', subtitle: '#FF0000' }],
    ['Black on White', THEME_MONO_INVERSE, { accent: '#FF0000', value: '#000000', icon: '#000000', subtitle: '#FF0000' }],
    ['Vibrant', THEME_VIBRANT, { accent: '#FF0000', value: '#00AAFF', icon: '#00AAFF', subtitle: '#FF0000' }],
  ])('lays the panel\'s own Look colours over %s', (_name, theme, expected) => {
    const result = panelColours(face.data, { colors: { [BIG_HOUR]: RED } }, theme, BIG_HOUR);

    expect(result).toEqual(expected);
  });

  /** The Digital Clock's colours are its own, so Big Hour beside it stays in the theme's. */
  test('leaves a panel plain when only its group\'s head is coloured', () => {
    const result = panelColours(face.data, { colors: { [DIGITAL_CLOCK]: RED } }, THEME_MONO, BIG_HOUR);

    expect(result).toEqual({ accent: '#FFFFFF', value: '#FFFFFF', icon: '#FFFFFF', subtitle: '#AAAAAA' });
  });

  /** The watch keeps the Vibrant table by group, so Big Hour with no Look colours shows the Digital Clock's blue. */
  test('takes the Vibrant colour by the panel\'s group', () => {
    const result = panelColours(face.data, { colors: {} }, THEME_VIBRANT, BIG_HOUR);

    expect(result).toEqual({ accent: '#00AAFF', value: '#00AAFF', icon: '#00AAFF', subtitle: '#AAAAAA' });
  });

  /** The watch paints Stock's price and icon White under its green accent, so a swatch all in green shows colours it never paints. */
  test('keeps Stock\'s own White value and icon under its Vibrant accent', () => {
    const result = panelColours(face.data, { colors: {} }, THEME_VIBRANT, 29);

    expect(result).toEqual({ accent: '#00FFAA', value: '#FFFFFF', icon: '#FFFFFF', subtitle: '#AAAAAA' });
  });
});

describe('panelSlots', () => {
  /** Watch & Phone Battery draws the Phone Battery inside it, which takes Phone Battery's colours, not Watch & Phone Battery's. */
  test('paints a part inside a panel in its own panel\'s colours', () => {
    const doc = { colors: { 76: RED, 75: { accent: 0xc3, value: null, icon: null, subtitle: null } } };

    const result = panelSlots(face.data, doc, THEME_MONO, 76).map((slot) => slot.accent);

    expect(result).toEqual(['#FF0000', '#0000FF']);
  });
});
