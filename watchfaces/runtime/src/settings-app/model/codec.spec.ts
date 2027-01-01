/**
 * Specs for Runtime's setup code.
 *
 * The code is the one format the phone and the watch share for the Night and Quiet Time setups. The phone
 * writes it and the watch's `look_code_parse` reads it, and nothing but a spec notices one side drifting. What
 * is worth pinning is the order of the seven numbers, each limit, and that every way a code goes wrong is
 * refused whole, exactly as the watch refuses it.
 */

import { describe, expect, test } from 'vitest';
import { decodeLook, encodeLook } from './codec';

describe('encodeLook', () => {
  /** A number in the wrong place would put the Night setup on the wrong desktop or the wrong slot. */
  test('writes the desktop, both themes, and the four slots in order', () => {
    const look = { desktop: 1, theme: 0, desktopTheme: 3, slots: [0, 5, 23, 0] };

    const result = encodeLook(look);

    expect(result).toBe('1,0,3,0,5,23,0');
  });
});

describe('decodeLook', () => {
  /** The watch reads the same seven numbers back, so the phone has to read them the same way. */
  test('reads a code into its look', () => {
    const result = decodeLook('5,6,2,21,22,1,18');

    expect(result).toEqual({ desktop: 5, theme: 6, desktopTheme: 2, slots: [21, 22, 1, 18] });
  });

  /** Leading zeros read as the watch reads them, so a pasted code with them is the setup the watch would wear. */
  test('reads leading zeros as the watch does', () => {
    const result = decodeLook('01,0,03,0,005,0,0');

    expect(result).toEqual({ desktop: 1, theme: 0, desktopTheme: 3, slots: [0, 5, 0, 0] });
  });

  /**
   * Each of these the watch refuses whole and wears no setup for. A phone that read one would show a setup
   * the wrist never wears.
   */
  test.each([
    ['the marker for no setup', '-'],
    ['the zero the watch starts on with no setup', '0'],
    ['an empty code', ''],
    ['a desktop past the six', '6,0,0,0,0,0,0'],
    ['a VS Code theme past the seven', '0,7,0,0,0,0,0'],
    ['a Desktop Theme past the four', '0,0,4,0,0,0,0'],
    ['a first slot past the readouts', '0,0,0,24,0,0,0'],
    ['a last slot past the readouts', '0,0,0,0,0,0,24'],
    ['a number too big for a byte', '0,0,0,0,0,0,99999999999'],
    ['a missing number', '1,0,3,0,5,23'],
    ['an extra number', '1,0,3,0,5,23,0,0'],
    ['a comma on the end', '1,0,3,0,5,23,0,'],
    ['an empty field', '1,,3,0,5,23,0'],
    ['a sign', '1,0,3,0,-5,23,0'],
    ['a space', '1,0,3, 0,5,23,0'],
    ['a word', '1,0,3,0,steps,23,0'],
  ])('refuses %s', (_name, code) => {
    const result = decodeLook(code);

    expect(result).toBeNull();
  });
});

