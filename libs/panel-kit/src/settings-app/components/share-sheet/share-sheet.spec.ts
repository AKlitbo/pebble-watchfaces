/**
 * Specs for reading pasted colours onto Look and pasted layouts.
 *
 * An export from a released page keeps a colour group's colours on the group's head, and every panel in the
 * group wore them. Look keeps each panel's own, so an import that took the string as it reads would colour the
 * head alone and leave the rest of the group plain.
 *
 * A pasted layout can come from another face or the other watch. What it keeps has to be what this face can
 * place, or the watch is sent overlapping panels.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../../../../watchfaces/gridlock/src/settings-app/main';
import { face as sidereel } from '../../../../../../watchfaces/sidereel/src/settings-app/main';
import { readColourImport, readLayout } from './share-sheet.ts';

/** Red on the accent and the rest left unset, as the appearance string keeps it. */
const RED = { accent: 0xf0, value: null, icon: null, subtitle: null };

describe('readColourImport', () => {
  /** A released wearer's backup coloured the whole Digital Clock group, so Big Hour has to come in coloured too. */
  test('colours every panel of a group from a ~4 string', () => {
    const result = readColourImport(face, '~4Bw...|');

    expect(result && result.colors).toEqual({ 1: RED, 53: RED, 54: RED, 55: RED, 78: RED });
  });

  /** A ~6 record is the panel's own, so Big Hour's colours must not spread to the rest of the clock panels. */
  test('keeps a ~6 record on its own panel', () => {
    const result = readColourImport(face, '~61w...|');

    expect(result && result.colors).toEqual({ 53: RED });
  });

  /** A layout string pasted into the colour box would decode as junk colours on every panel. */
  test('refuses text that is not colours', () => {
    const result = readColourImport(face, '2,0,0,2,1');

    expect(result).toBeNull();
  });

  /**
   * A Look string cut short inside a record read as an empty table, so the import said it took the colours, wiped
   * every panel's, and saved 0. A record cut short anywhere, or a second bar, has to be refused, changing nothing.
   */
  test.each([
    ['a ~7 colour record', '~7Cw8P|'],
    ['a ~4 colour record', '~4Cw8P|'],
    ['an escaped id', '~6Cw8P.!A|'],
    ['a flag record', '~6Cw8P.|BP'],
    ['a second bar', '~6Cw8P.|BP.|'],
  ])('refuses a string cut short at %s', (_name, text) => {
    const result = readColourImport(face, text);

    expect(result).toBeNull();
  });
});

describe('readLayout', () => {
  /** A Gridlock layout pasted into Sidereel snapped onto its grid as overlapping panels, which went to the watch. */
  test('leaves out a block that overlaps one before it', () => {
    const result = readLayout(sidereel, '2,0,0,2,1;17,0,2,2,1;3,3,0,2,2;33,3,2,2,2', 'emery');

    expect(result.blocks?.map((block) => [block.module, block.row, block.col])).toEqual([
      [2, 0, 0],
      [3, 3, 0],
    ]);
    expect(result.words).toBe('Left out 2 overlapping panels.');
  });

  /** A layout of only plugin panels was told it was not a layout from this face, which it was. */
  test('says a layout of only plugin panels has nothing to take', () => {
    const plugin = face.data.pluginFirstId;

    const result = readLayout(face, plugin + ',0,0,2,1', 'emery');

    expect(result).toEqual({ blocks: null, words: 'This layout holds only plugin panels, which stay behind, so there was nothing to take.' });
  });

  /**
   * An LCARS or a Runtime setup code read as a layout, and its first numbers came in as a stray panel. Panel-kit
   * writes blocks of five numbers, so a code of another shape is refused whole, naming the face.
   */
  test.each([
    ['an LCARS setup code', '2,12,0,72,64,72|84,20,20,20,23,20,0,1,85,20,20,20'],
    ['a Runtime setup code', '1,0,3,0,5,40,0'],
  ])('refuses %s', (_name, text) => {
    const result = readLayout(face, text, 'emery');

    expect(result).toEqual({ blocks: null, words: 'The text is not a layout exported from Gridlock.' });
  });

  /**
   * A layout from the other panel-kit face is still a layout, so Sidereel's code comes onto Gridlock. A code a chat
   * handed back with a space or a line break in it is still the same code.
   */
  test.each([
    ['as exported', '2,0,0,2,1;3,1,0,2,1'],
    ['with a space and a line break', '2,0,0,2,1; 3,1,\n0,2,1'],
  ])('takes a layout from the other face %s', (_name, text) => {
    const result = readLayout(face, text, 'emery');

    expect(result.blocks?.map((block) => block.module)).toEqual([2, 3]);
  });

  /** An id the face does not have was taken and drawn as a box called Panel. */
  test('refuses a layout of only panels the face does not have', () => {
    const result = readLayout(face, '999,0,0,2,1', 'emery');

    expect(result.blocks).toBeNull();
  });

  /** The round watch has no heart rate sensor, so Heart Rate came in as an empty dashed box. */
  test('leaves out a panel the round watch does not show, and says so', () => {
    const result = readLayout(face, '5,0,0,2,1;2,1,0,2,1', 'gabbro');

    expect(result.blocks?.map((block) => block.module)).toEqual([2]);
    expect(result.words).toBe("Heart Rate isn't on the round watch, so it was left out.");
  });
});
