/**
 * Specs for the colour picker's logic.
 *
 * The picker stages colours on several channels at once and only lands them on Apply, so the parts worth
 * pinning are the ones that touch every channel together: Reset, and the tabs that show what each channel
 * holds. The swatch grid's order and arrow keys are pinned too, since a wrong step drops the focus on the
 * wrong colour. A tap outside keeps the picker up while a pick is staged, so what counts as staged is pinned too.
 */

import { describe, expect, test } from 'vitest';
import { UNSET, allReset, allUnset, channelTabs, familyOrder, gridMove, hasStaged, pickedName, swatchesOf } from './colour-picker.ts';
import { PALETTE } from '../../model/colours';

const CHANNELS = [
  { key: 'accent', label: 'Accent' },
  { key: 'value', label: 'Value' },
  { key: 'icon', label: 'Icon' },
  { key: 'subtitle', label: 'Sub' },
] as const;

const KEYS = CHANNELS.map((channel) => channel.key);

describe('allUnset', () => {
  /** Reset on the Accent tab that left Value or Icon coloured would keep a colour the wearer asked to drop. */
  test('stages every channel unset, not only the one showing', () => {
    const result = allUnset([...KEYS]);

    expect(result).toEqual({ accent: UNSET, value: UNSET, icon: UNSET, subtitle: UNSET });
  });
});

describe('channelTabs', () => {
  /** A tab wearing the colour being edited rather than its own would show four tabs the same colour. */
  test('shows each channel its own staged colour', () => {
    const staged = { accent: '#AAFFAA', value: UNSET, icon: '#ff0000', subtitle: '#AAAAAA' };

    const result = channelTabs([...CHANNELS], staged, swatchesOf('Theme')).map((tab) => [tab.key, tab.css]);

    expect(result).toEqual([
      ['accent', '#AAFFAA'],
      ['value', null],
      ['icon', '#FF0000'],
      ['subtitle', '#AAAAAA'],
    ]);
  });
});

describe('pickedName', () => {
  /** The line under the tabs names the picked colour, so a wearer who cannot tell two greens apart knows which they have. */
  test('names a palette colour with its hex', () => {
    const result = pickedName(swatchesOf('Mono'), '#aaffaa');

    expect(result).toBe('Mint Green (#AAFFAA)');
  });

  /** An unset channel reads as the word on its swatch, not as the stored marker. */
  test('names an unset channel by its swatch', () => {
    const result = pickedName(swatchesOf('Mono'), UNSET);

    expect(result).toBe('Mono');
  });
});

describe('gridMove', () => {
  /** Down has to land on the swatch straight below, seven along, or the focus jumps sideways. */
  test('moves down one row of seven', () => {
    const result = gridMove(3, 'ArrowDown', 65);

    expect(result).toBe(10);
  });

  /** A step off the last row keeps the focus where it is rather than losing it. */
  test('stays put at the edge', () => {
    const result = gridMove(62, 'ArrowDown', 65);

    expect(result).toBe(62);
  });

  /** Tab and Enter belong to the browser, so the grid must leave them alone. */
  test('leaves other keys alone', () => {
    const result = gridMove(3, 'Enter', 65);

    expect(result).toBeNull();
  });
});

describe('familyOrder', () => {
  /** The greys lead, darkest first, so a wearer after black or white finds them at the start of the grid. */
  test('puts the greys first from black to white', () => {
    const result = familyOrder(PALETTE)
      .slice(0, 4)
      .map((entry) => entry.name);

    expect(result).toEqual(['Black', 'Dark Gray', 'Light Gray', 'White']);
  });

  /** A colour dropped or doubled by the sort would leave the wearer one they can never pick. */
  test('keeps all 64 colours once each', () => {
    const result = new Set(familyOrder(PALETTE).map((entry) => entry.css)).size;

    expect(result).toBe(64);
  });

  /** The purples and pinks close the grid, so Rich Brilliant Lavender, the lightest of them, sits last. */
  test('ends on the lightest purple', () => {
    const result = familyOrder(PALETTE)[63].name;

    expect(result).toBe('Rich Brilliant Lavender');
  });
});

describe('gridMove beside the wide unset swatch', () => {
  /** The unset swatch takes two columns, so the swatch under its first column is six along, not seven. */
  test('moves down from the unset swatch to the first column of the next row', () => {
    const result = gridMove(0, 'ArrowDown', 65, true);

    expect(result).toBe(6);
  });

  /** Up from under the unset swatch's second column has to land on it, or the focus skips a row. */
  test('moves up from under its second column onto the unset swatch', () => {
    const result = gridMove(7, 'ArrowUp', 65, true);

    expect(result).toBe(0);
  });

  /** Down from the second row's last column lands straight under it, so the shift holds past the first row. */
  test('keeps each later swatch in its column', () => {
    const result = gridMove(12, 'ArrowDown', 65, true);

    expect(result).toBe(19);
  });

  /** Right steps one swatch along, so the unset swatch's two columns are one step, not two. */
  test('steps right from the unset swatch onto the first colour', () => {
    const result = gridMove(0, 'ArrowRight', 65, true);

    expect(result).toBe(1);
  });
});

describe('allReset', () => {
  /** Reset All to Theme stayed live with every channel on the theme, so a press looked like it did something and changed nothing. */
  test('says there is nothing to reset once every channel is unset', () => {
    const result = allReset({ accent: UNSET, value: UNSET, icon: UNSET, subtitle: UNSET });

    expect(result).toBe(true);
  });

  /** One colour left on any channel still needs Reset, or the wearer has no quick way back to the theme. */
  test('keeps Reset for one channel still holding a colour', () => {
    const result = allReset({ accent: UNSET, value: UNSET, icon: '#FF0000', subtitle: UNSET });

    expect(result).toBe(false);
  });
});

describe('hasStaged', () => {
  /** A pick on a channel other than the one showing would be lost to a tap outside if only the showing one counted. */
  test('counts a pick on any channel', () => {
    const values = { accent: UNSET, value: UNSET, icon: UNSET, subtitle: UNSET };

    const result = hasStaged({ ...values, icon: '#FF0000' }, values);

    expect(result).toBe(true);
  });

  /** The swatches stage in capitals, so a saved colour in small letters would hold the picker up with nothing picked. */
  test('reads a colour the same in either case', () => {
    const result = hasStaged({ accent: '#FF5500' }, { accent: '#ff5500' });

    expect(result).toBe(false);
  });
});
