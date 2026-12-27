/**
 * Specs for reading pasted colours onto Look, pasted panels and layouts, and for the export's copy.
 *
 * An export from a released page keeps a colour group's colours on the group's head, and every panel in the
 * group wore them. Look keeps each panel's own, so an import that took the string as it reads would colour the
 * head alone and leave the rest of the group plain.
 *
 * A pasted layout or set of panels can come from another face or the other watch. What it keeps has to be what
 * this face can place, or the watch is sent overlapping panels and the library holds panels with nowhere to go.
 *
 * The copy matters because a settings page inside the Pebble app often has no clipboard, or one that refuses.
 * A Copy that did nothing there would leave the wearer thinking their backup was saved.
 */

import { describe, expect, test, vi } from 'vitest';
import { face } from '../../../../gridlock/src/settings/main';
import { face as sidereel } from '../../../../sidereel/src/settings/main';
import { BACKUP_NOT_PANELS, copyText, readColourImport, readImport, readLayout } from './share-sheet.ts';

/** A panel as an export writes it, at a size. */
function panelAt(name: string, size: string) {
  return { name, size, style: 'big', header: 'name', ownText: '', colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme' }, complication: 2 };
}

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

describe('readImport', () => {
  /** A paste whose every panel was refused read "Took 0 panels." before the reasons, as if something had gone in. */
  test('leads a full refusal with taking no panels', () => {
    const bad = { name: 'Bad Bg', size: '1x2', style: 'big', header: 'name', ownText: '', colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'pink' }, complication: 2 };
    const text = JSON.stringify({ format: 'pebble-plugin-panels', version: 1, panels: [bad] });

    const result = readImport(face, [], text);

    expect(result).toEqual({ library: null, words: 'Took no panels. Bad Bg: Each colour is theme or one of the 64 Pebble colours.' });
  });

  /** Sidereel has no Big Wide, so a panel at that size sat in its library with + Place greyed on an empty watch. */
  test('refuses a panel at a size the face does not take, naming the ones it does', () => {
    const text = JSON.stringify({ format: 'pebble-plugin-panels', version: 1, panels: [panelAt('Wide One', '2x4')] });

    const result = readImport(sidereel, [], text);

    expect(result).toEqual({ library: null, words: 'Took no panels. Wide One: Sidereel takes Small and Big only.' });
  });

  /** A backup pasted here was told it was not panels, with no word of where it does go. */
  test('points a settings backup to the Settings page', () => {
    const text = JSON.stringify({ format: 'pebble-settings-backup', version: 1, groups: {} });

    const result = readImport(face, [], text);

    expect(result).toEqual({ library: null, words: BACKUP_NOT_PANELS });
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
    const plugin = face.data.pluginFirstId as number;

    const result = readLayout(face, plugin + ',0,0,2,1', 'emery');

    expect(result).toEqual({ blocks: null, words: 'This layout holds only plugin panels, which stay behind, so there was nothing to take.' });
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

describe('copyText', () => {
  /** WebKit only copies inside the tap, so waiting on the clipboard first left the select and copy too late to work. */
  test('copies by selecting without waiting on the clipboard', async () => {
    const clipboard = { writeText: vi.fn(() => Promise.resolve()) };

    const result = await copyText('~6abc', { clipboard, selectAndCopy: () => true });

    expect([result, clipboard.writeText.mock.calls.length]).toEqual(['copied', 0]);
  });

  /** A select and copy the page refuses would leave the Copy button doing nothing while a clipboard was there. */
  test('tries the clipboard when the select and copy fails', async () => {
    const clipboard = { writeText: () => Promise.resolve() };

    const result = await copyText('~6abc', { clipboard, selectAndCopy: () => false });

    expect(result).toBe('copied');
  });

  /** When both fail the wearer has to be told to copy by hand, rather than shown Copied. */
  test('leaves the text selected when both ways fail', async () => {
    const clipboard = { writeText: () => Promise.reject(new Error('not allowed')) };

    const result = await copyText('~6abc', { clipboard, selectAndCopy: () => false });

    expect(result).toBe('selected');
  });

  /** A select and copy that throws on a page with no clipboard would break the button, so it counts as a failed copy. */
  test('leaves the text selected when the select and copy throws and there is no clipboard', async () => {
    const selectAndCopy = () => {
      throw new Error('execCommand is gone');
    };

    const result = await copyText('~6abc', { selectAndCopy });

    expect(result).toBe('selected');
  });
});
