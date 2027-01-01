/**
 * Specs for finding a look in the generated tables.
 *
 * The model keeps its own counts of desktops, themes, and readouts for the setup code's limits, and the tables
 * come from the C, so the two have to agree or a setup could name a look the page has no colours for. A look
 * number past the last has to read as the watch reads it, or the page shows one look while the watch wears
 * another.
 */
import { describe, expect, test } from 'vitest';
import { DESKTOP_COUNT, DESKTOP_THEME_COUNT, READOUT_COUNT, SLOT_COUNT, THEME_COUNT } from './runtime-look';
import { DESKTOP_THEMES, DESKTOPS, VSCODE_THEMES } from '../data/desktop-colours.g';
import { lookPlace } from './look-place';
import { READOUTS, SLOT_ZONES } from '../data/slots.g';

describe('the tables against the model', () => {
  /** A desktop, theme, or readout the C gained without the model's count moving would be cut from every setup code. */
  test('hold as many desktops, looks, readouts, and slots as the model counts', () => {
    const result = [DESKTOPS.length, VSCODE_THEMES.length, DESKTOP_THEMES.length, READOUTS.length, SLOT_ZONES[0].slots.length];

    expect(result).toEqual([DESKTOP_COUNT, THEME_COUNT, DESKTOP_THEME_COUNT, READOUT_COUNT, SLOT_COUNT]);
  });
});

describe('lookPlace', () => {
  /** A Desktop Theme past the last falls through every look in layout.c and keeps Classic. */
  test('reads a Desktop Theme past the last as Classic', () => {
    const result = lookPlace({ desktop: 3, theme: 0, desktopTheme: 9 });

    expect(result).toEqual({ desktop: 3, look: 0 });
  });

  /** theme.c gives Dark for a theme it does not know, so the page has to paint Dark's colours too. */
  test('reads a VS Code theme past the last as Dark', () => {
    const result = lookPlace({ desktop: 0, theme: 12, desktopTheme: 0 });

    expect(result).toEqual({ desktop: 0, look: 0 });
  });
});
