/**
 * Specs for what each slot draws over a look's empty screen on the Build page.
 *
 * The page sets slots as text, so what is worth pinning is the part the browser cannot work out: which of a slot's
 * sizes a value takes, how its unit joins on, and the label's words. A font a slot names with no web font behind
 * it would draw in the phone's own, and a tile cut to the slot's whole box would carry the desktop's chrome.
 */

import { describe, expect, test } from 'vitest';
import { SLOT_ZONES } from '../../data/slots.g';
import { SLOT_FONTS, slotBox, slotDraw, tileBox } from './screen-slots';
import type { SlotShow } from './screen-slots';

/** A plugin readout reading a value with a unit, in the first plugin pick. */
function reading(value: string, unit: string): SlotShow {
  return { readout: 24, text: '', plugin: { label: 'temperature', value, unit } };
}

/** Each desktop's look on its first theme. */
const VSCODE = { desktop: 0, theme: 0, desktopTheme: 0 };
const DESKTOP_95 = { desktop: 1, theme: 0, desktopTheme: 0 };

describe('slotDraw', () => {
  /** A one letter unit joins straight on, the way the face writes its own 21C, and a longer one takes a space. */
  test('joins a unit with a space only where the desktop leaves room', () => {
    const result = [slotDraw(VSCODE, 0, reading('21', 'C')).value?.unit, slotDraw(VSCODE, 0, reading('1016', 'hPa')).value?.unit, slotDraw(DESKTOP_95, 0, reading('1016', 'hPa')).value?.unit];

    expect(result).toEqual(['C', ' hPa', 'hPa']);
  });

  /** A value that fits the big size with its unit keeps the big size, as zone.c picks the first that fits. */
  test('keeps the first size while the value and its unit fit', () => {
    const result = slotDraw(VSCODE, 0, reading('20.5', 'C')).value?.font;

    expect(result).toBe('FONT_STM_14');
  });

  /** A unit with no room in any size drops before the value shrinks, as plugin_text_value drops it first. */
  test('takes the first size the value fits alone once its unit fits none', () => {
    const result = slotDraw(DESKTOP_95, 0, reading('-1234.5', 'kWh')).value?.font;

    expect(result).toBe('FONT_VT_20');
  });

  /** A value too long for every size takes the smallest, where the page clips it, rather than the biggest. */
  test('takes the smallest size for a value too long for any', () => {
    const result = slotDraw(VSCODE, 0, reading('Closed, locked!!', '')).value?.font;

    expect(result).toBe('FONT_STM_12');
  });

  /** A Custom label is the wearer's text in the desktop's case, and an Auto one is the field's name cut to its form. */
  test('writes a plugin label in the desktop form', () => {
    const own: SlotShow = { readout: 24, text: '', plugin: { label: 'Back Door', value: '1', unit: '', own: true } };
    const label = (look: typeof VSCODE, show: SlotShow) => {
      const drawn = slotDraw(look, 0, show).label;

      if (!drawn) {
        return null;
      }

      return 'text' in drawn ? drawn.text : drawn.icon;
    };

    const result = [label(DESKTOP_95, reading('1', '')), label({ desktop: 3, theme: 0, desktopTheme: 0 }, own), label(VSCODE, own)];

    expect(result).toEqual(['TEM', 'back door', 'readout-plug.png']);
  });
});

describe('the slot fonts', () => {
  /** A font a slot is set in with no web font behind it would draw that slot's words in the phone's own font. */
  test('cover every font a slot or a Quiet Time word is set in', () => {
    const fonts = SLOT_ZONES.flatMap((desktop) => [...(desktop.quiet ? [desktop.quiet.font] : []), ...desktop.slots.flatMap((slot) => [slot.label.font, ...slot.tiers.map((tier) => tier.font)])]);

    const result = fonts.filter((font) => font !== null && !(font in SLOT_FONTS));

    expect(result).toEqual([]);
  });
});

describe('tileBox', () => {
  /**
   * The rows over and under a slot's words hold the desktop's chrome, such as DOS Norton Commander's Info header
   * and the line under Desktop 95's command, which a tile showed as part of the readout.
   */
  test("leaves DOS Norton Commander's Info header off slot 1", () => {
    const result = [slotBox(3, 0).y, tileBox(3, 0).y];

    expect(result).toEqual([87, 94]);
  });
});
