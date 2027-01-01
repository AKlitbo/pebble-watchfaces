/**
 * Specs for the APPEARANCE_CUSTOM_COLORS wire codec.
 *
 * This string is the contract with the C decoder in custom_colors.c, so
 * the goldens here pin the exact chars either side reads. The flag bit
 * positions mirror ModuleSize in the C catalogue. If those drift the watch
 * hides the wrong panel's header.
 */

import { describe, test, expect } from 'vitest';
import {
  SIZE_ORDER,
  MAX_WIRE_ID,
  channelToken,
  flagToken,
  flagValue,
  decodeChannel,
  flagOn,
  setFlag,
  packFlags,
  unpackFlags,
  serializeAppearance,
  parseAppearance,
  looksLikeAppearance,
} from './look-codec';

describe('wire chars', () => {
  /** A drifted channel char would paint a different colour than the one the user picked. */
  test('channelToken maps a byte to its base64 char and mono to a dot', () => {
    expect(channelToken(192)).toBe('A');
    expect(channelToken(255)).toBe('_');
    expect(channelToken(null)).toBe('.');
  });

  /** decodeChannel is channelToken's inverse, so a mismatch corrupts every colour on load. */
  test('decodeChannel maps chars back and junk to null', () => {
    expect(decodeChannel('A')).toBe(192);
    expect(decodeChannel('_')).toBe(255);
    expect(decodeChannel('.')).toBeNull();
    expect(decodeChannel('!')).toBeNull();
  });

  /** A zero flag slice written as "A" would read as a set flag on the way back in. */
  test('flagToken writes zero as a dot and flagValue reads junk as zero', () => {
    expect(flagToken(0)).toBe('.');
    expect(flagToken(15)).toBe('P');
    expect(flagValue('.')).toBe(0);
    expect(flagValue('P')).toBe(15);
    expect(flagValue('!')).toBe(0);
  });
});

describe('flag packing', () => {
  /** A shifted bit would hide the header at the wrong size on the watch. */
  test('packs headerless into bits 0..3 and borderless into bits 4..7 by SIZE_ORDER', () => {
    const headerless = {};
    const borderless = {};

    setFlag(headerless, 5, '1x2', true);
    setFlag(borderless, 5, '2x4', true);

    const result = packFlags(headerless, borderless, 5);

    expect(SIZE_ORDER).toEqual(['1x2', '2x2', '1x4', '2x4']);
    expect(result).toBe((1 << 0) | (1 << 7));
  });

  /** Pack and unpack disagreeing would flip toggles every time settings reopen. */
  test('unpackFlags restores exactly what packFlags wrote', () => {
    const headerless = {};
    const borderless = {};

    unpackFlags(headerless, borderless, 7, (1 << 1) | (1 << 6));

    expect(flagOn(headerless, 7, '2x2')).toBe(true);
    expect(flagOn(headerless, 7, '1x2')).toBe(false);
    expect(flagOn(borderless, 7, '1x4')).toBe(true);
    expect(packFlags(headerless, borderless, 7)).toBe((1 << 1) | (1 << 6));
  });
});

describe('serializeAppearance', () => {
  /** An empty table must stay the "0" marker the watch treats as nothing set. */
  test('writes "0" when nothing is set', () => {
    const result = serializeAppearance({}, {}, {});

    expect(result).toBe('0');
  });

  /** An all-null colour entry writing a record would bloat the string with records that set nothing. */
  test('skips colour entries with every channel mono and flag entries packing to zero', () => {
    const colors = { 2: { accent: null, value: null, icon: null, subtitle: null } };
    const headerless = { 3: { '1x2': false } };

    const result = serializeAppearance(colors, headerless, {});

    expect(result).toBe('0');
  });

  /** The exact record layout is what custom_colors.c walks, char by char. */
  test('writes the ~6 golden for one coloured and one flagged module', () => {
    const colors = { 1: { accent: 192, value: 193, icon: null, subtitle: 194 } };
    const headerless = {};

    SIZE_ORDER.forEach((size) => setFlag(headerless, 1, size, true));

    const result = serializeAppearance(colors, headerless, {});

    expect(result).toBe('~6BAB.C|BP.');
  });

  /** A Plugin panel id of 64 or more takes four characters a record, and sixteen of them would push the string past its 255 bytes. */
  test('leaves out every id the skip names', () => {
    const colors = { 2: { accent: 193, value: null, icon: null, subtitle: null }, 80: { accent: 194, value: null, icon: null, subtitle: null } };
    const borderless = {};

    setFlag(borderless, 80, '1x2', true);

    const result = serializeAppearance(colors, {}, borderless, (id) => id >= 80 && id < 96);

    expect(result).toBe('~6CB...|');
  });

  /** Unsorted records would make the same settings save as different strings. */
  test('writes records sorted by module id', () => {
    const colors = {
      9: { accent: 192, value: null, icon: null, subtitle: null },
      2: { accent: 193, value: null, icon: null, subtitle: null },
    };

    const result = serializeAppearance(colors, {}, {});

    expect(result).toBe('~6CB...JA...|');
  });

  /** Module ids run past 63, and one base64 char per id would write module 64 as module 0. */
  test('writes an id from 64 up as the escape and one char', () => {
    const colors = { 65: { accent: 192, value: 193, icon: null, subtitle: 194 } };
    const headerless = {};

    SIZE_ORDER.forEach((size) => setFlag(headerless, 64, size, true));

    const result = serializeAppearance(colors, headerless, {});

    expect(result).toBe('~6!BAB.C|!AP.');
  });

  /**
   * A watch from before ~7 refuses the tag and draws every panel plain, its switches too, so a string with no
   * background has to stay ~6 letter for letter.
   */
  test('writes ~6 with four chars a record while no panel has a background', () => {
    const colors = { 1: { accent: 192, value: 193, icon: null, subtitle: 194, background: null } };

    const result = serializeAppearance(colors, {}, {});

    expect(result).toBe('~6BAB.C|');
  });

  /** One background is enough to move every record to five chars, or the watch would walk the string out of step. */
  test('writes ~7 with five chars a record once a panel has a background', () => {
    const colors = {
      1: { accent: 192, value: null, icon: null, subtitle: null, background: 255 },
      2: { accent: 193, value: null, icon: null, subtitle: null },
    };

    const result = serializeAppearance(colors, {}, {});

    expect(result).toBe('~7BA..._CB....|');
  });

  /** A record that only sets a background still has to be written, or the pick is lost on save. */
  test('writes a record whose only colour is the background', () => {
    const colors = { 3: { accent: null, value: null, icon: null, subtitle: null, background: 192 } };

    const result = serializeAppearance(colors, {}, {});

    expect(result).toBe('~7D....A|');
  });

  /** An id no token can carry would wrap onto a real module and paint the wrong panel. */
  test('leaves out an id past MAX_WIRE_ID', () => {
    const headerless = {};

    setFlag(headerless, MAX_WIRE_ID + 1, '1x2', true);

    const result = serializeAppearance({}, headerless, {});

    expect(result).toBe('0');
  });
});

describe('parseAppearance', () => {
  /** A round trip that mutates would corrupt the saved appearance on every settings open. */
  test('round trips a ~6 string unchanged', () => {
    const text = '~6BAB.C!BA...|BP.!AP.';

    const parsed = parseAppearance(text);
    const result = serializeAppearance(parsed.colors, parsed.headerless, parsed.borderless);

    expect(result).toBe(text);
  });

  /** A ~7 round trip that drops or moves the fifth char would lose every background on the next settings open. */
  test('round trips a ~7 string unchanged', () => {
    const text = '~7BAB.C_!BA....|BP.';

    const parsed = parseAppearance(text);
    const result = serializeAppearance(parsed.colors, parsed.headerless, parsed.borderless);

    expect(result).toBe(text);
  });

  /** The fifth char of a ~7 record is the background, and reading it as the next id would scramble every panel after it. */
  test('reads the fifth char of a ~7 record as the background', () => {
    const result = parseAppearance('~7B...._CA....|').colors;

    expect(result).toEqual({
      1: { accent: null, value: null, icon: null, subtitle: null, background: 255 },
      2: { accent: 192, value: null, icon: null, subtitle: null, background: null },
    });
  });

  /** A saved ~6 string has no background, so it has to read as four channels with the background on the theme. */
  test('reads a ~6 record with no background', () => {
    const result = parseAppearance('~6BAB.C|').colors[1];

    expect(result.background ?? null).toBeNull();
  });

  /** A ~7 string cut inside a record must not invent a panel from the leftovers. */
  test('drops a ~7 record cut short at the end', () => {
    const result = parseAppearance('~7BAB.C_CA...').colors;

    expect(Object.keys(result)).toEqual(['1']);
  });

  /** A pasted ~7 export has to pass the import's check, or the wearer cannot bring back their own backgrounds. */
  test('accepts a ~7 string as colours', () => {
    const result = looksLikeAppearance('~7BAB.C_|BP.');

    expect(result).toBe(true);
  });

  /** A ~3, ~4, or ~5 string read wrong would move a wearer's old colours onto other panels as the page moves them to ~6. */
  test.each([
    ['~3', '~3BAB.C|BP.', '~6BAB.C|BP.'],
    ['~4', '~4BAB.C!BA...|BP.!AP.', '~6BAB.C!BA...|BP.!AP.'],
    ['~5', '~5BAB.C!BA...|BP.!AP.', '~6BAB.C!BA...|BP.!AP.'],
  ])('reads a %s string the way the watch does', (_tag, text, written) => {
    const parsed = parseAppearance(text);

    const result = serializeAppearance(parsed.colors, parsed.headerless, parsed.borderless);

    expect(result).toBe(written);
  });

  /** A ~5 or ~6 string read as the bare ~ format came back as junk colours on every panel. */
  test.each(['~5CB...|', '~6CB...|'])('reads %s as records, not the positional format', (text) => {
    const result = parseAppearance(text).colors;

    expect(result).toEqual({ 2: { accent: 193, value: null, icon: null, subtitle: null } });
  });

  /** Only ~4 may hold the escape, so a ~3 string reads exactly as the watch always read it. */
  test('reads the escape in a ~3 string as a junk id, not an escape', () => {
    const parsed = parseAppearance('~3|!P.BP.');

    expect(Object.keys(parsed.headerless)).toEqual(['1']);
  });

  /** A string cut off inside an escaped record must not invent a module from the leftovers. */
  test('drops an escaped record cut short at the end', () => {
    const parsed = parseAppearance('~4|BP.!AP');

    expect(Object.keys(parsed.headerless)).toEqual(['1']);
  });

  /** A user upgrading from the positional format would lose their colours if this breaks. */
  test('migrates a ~ positional record', () => {
    const parsed = parseAppearance('~......AB.CP.');

    expect(parsed.colors[1]).toEqual({ accent: 192, value: 193, icon: null, subtitle: 194 });
    expect(flagOn(parsed.headerless, 1, '2x4')).toBe(true);
    expect(flagOn(parsed.borderless, 1, '1x2')).toBe(false);
  });

  /** A user upgrading from the oldest release would lose their colours if this breaks. */
  test('migrates a legacy 5 char record, its one flag spreading to every size', () => {
    const parsed = parseAppearance('.....AB.CX');

    expect(parsed.colors[1]).toEqual({ accent: 192, value: 193, icon: null, subtitle: 194 });
    SIZE_ORDER.forEach((size) => {
      expect(flagOn(parsed.headerless, 1, size)).toBe(true);
      expect(flagOn(parsed.borderless, 1, size)).toBe(true);
    });
  });

  /** Module 0 is Empty, so a record for it must never come back as real settings. */
  test('skips records for module 0 in every format', () => {
    const sparse = parseAppearance('~3AAAAA|A_.');
    const legacy = parseAppearance('ABCDH');

    expect(Object.keys(sparse.colors)).toEqual([]);
    expect(Object.keys(sparse.headerless)).toEqual([]);
    expect(Object.keys(legacy.colors)).toEqual([]);
  });

  /** Garbage from a bad paste must fall back to defaults instead of half applied colours. */
  test('returns empty maps for null, "0" and short junk', () => {
    // named rather than spread over Object.values, which quietly depended on key order
    const roundTrip = (text: string): string => {
      const { colors, headerless, borderless } = parseAppearance(text);

      return serializeAppearance(colors, headerless, borderless);
    };

    expect(roundTrip(null)).toBe('0');
    expect(roundTrip('0')).toBe('0');
    expect(roundTrip('abc')).toBe('0');
  });
});

describe('looksLikeAppearance', () => {
  /** Each real format, and an empty table, has to pass or a wearer's own export would be refused. */
  test.each([
    ['an empty table', '0'],
    ['a blank box', ''],
    ['a ~3 string', '~3Cw...|CB.'],
    ['a ~4 string with an escaped id', '~4!Aw...|'],
    ['a ~5 string with an escaped id', '~5!Aw...|'],
    ['a ~6 string with an escaped id', '~6!Aw...|'],
    ['a positional ~ string', '~......Cw....'],
    ['an oldest 5 char string', '.....Cw..H'],
  ])('accepts %s', (_name, text) => {
    const result = looksLikeAppearance(text);

    expect(result).toBe(true);
  });

  /**
   * The oldest format takes any untagged text, so without this a layout string or a sentence pasted
   * into the colour box would decode as junk colours and replace every panel's.
   */
  test.each([
    ['a layout string', '2,0,0,2,1;3,0,2,2,1'],
    ['a sentence', 'hello world'],
    ['an untagged string of the wrong length', 'Cw..'],
    ['a positional string of the wrong length', '~Cw..'],
  ])('refuses %s', (_name, text) => {
    const result = looksLikeAppearance(text);

    expect(result).toBe(false);
  });
});
