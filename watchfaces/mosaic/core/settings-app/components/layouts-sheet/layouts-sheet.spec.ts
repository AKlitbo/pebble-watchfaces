/**
 * Specs for the Layouts sheet.
 *
 * The switcher's tags are how the wearer finds the night or the Quiet Time layout among five numbered
 * buttons, so a tag on the wrong one sends them editing a layout the watch is not showing. The jobs have
 * the day lock, which keeps the watch from ever being left with no day layout. The copy has to name a layout
 * other than the open one, or the button copies a layout onto itself.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../../gridlock/src/settings-app/main';
import { placedFrom } from '../../store/doc';
import { copySource, jobsOf, layoutText, switcherOf } from './layouts-sheet.ts';
import { emptyDoc } from '../../testing/fixtures';

describe('switcherOf', () => {
  /** Each tag sits on the layout doing that job and nowhere else. */
  test('tags each layout with the jobs it does', () => {
    const doc = { ...emptyDoc(), day: 0, night: 1, quiet: 1 };

    const result = switcherOf(doc, 0).map((item) => item.tags);

    expect(result).toEqual([['Day'], ['Night', 'Quiet'], ['Empty'], ['Empty'], ['Empty']]);
  });

  /** A layout with panels but no job is not empty, so calling it Empty would hide a layout the wearer built. */
  test('calls a jobless layout with panels Spare', () => {
    const doc = emptyDoc();

    doc.layouts[2] = { ...doc.layouts[2], blocks: placedFrom(face.parse('2,0,0,2,1')) };

    const result = switcherOf(doc, 0)[2].tags;

    expect(result).toEqual(['Spare']);
  });

  /** Two spare layouts both reading Spare cannot be told apart, so the name the wearer gave one shows in its place. */
  test('shows a jobless layout by its name rather than Spare', () => {
    const doc = emptyDoc();

    doc.layouts[3] = { ...doc.layouts[3], name: 'Travel', blocks: placedFrom(face.parse('2,0,0,2,1')) };

    const result = switcherOf(doc, 0)[3];

    expect([result.name, result.tags]).toEqual(['Travel', []]);
  });

  /** Only the layout being edited is picked, so the wearer can tell which one the sheet below is changing. */
  test('picks only the open layout', () => {
    const doc = emptyDoc();

    const result = switcherOf(doc, 3).map((item) => item.open);

    expect(result).toEqual([false, false, false, true, false]);
  });

  /** The button shows its number, so a screen reader has to say the number too, then the name the wearer gave it. */
  test('says the number, then the name and the jobs', () => {
    const doc = emptyDoc();

    doc.layouts[0] = { ...doc.layouts[0], name: 'Workday' };

    const result = switcherOf(doc, 0).map((item) => item.label);

    expect(result.slice(0, 2)).toEqual(['Layout 1, Workday, Day', 'Layout 2, Empty']);
  });
});

describe('jobsOf', () => {
  /** The watch always needs a day layout, so the day layout's own Day chip cannot be switched off. */
  test('locks Day on the day layout only', () => {
    const doc = { ...emptyDoc(), day: 2 };

    const result = [jobsOf(doc, 2)[0].locked, jobsOf(doc, 0)[0].locked];

    expect(result).toEqual([true, false]);
  });
});

describe('copySource', () => {
  /** A doc whose layouts hold a panel each, so none is left out for being empty. */
  function filled() {
    const doc = emptyDoc();

    doc.layouts = doc.layouts.map((layout) => ({ ...layout, blocks: placedFrom(face.parse('2,0,0,2,1')) }));

    return doc;
  }

  /** Building a night or spare layout starts from the day one, so that is the layout the copy names. */
  test('names the day layout from any other layout', () => {
    const doc = { ...filled(), day: 0, night: 1 };

    const result = copySource(doc, 3);

    expect(result).toBe(0);
  });

  /** Copying the day layout onto itself would change nothing, so with it open the copy names the night layout. */
  test('names the night layout while the day layout is open', () => {
    const doc = { ...filled(), day: 0, night: 1 };

    const result = copySource(doc, 0);

    expect(result).toBe(1);
  });

  /** One layout doing day and night has nothing else to copy from, so the button would copy it onto itself. */
  test('offers nothing when the open layout does day and night', () => {
    const doc = { ...filled(), day: 2, night: 2 };

    const result = copySource(doc, 2);

    expect(result).toBe(null);
  });

  /** Copying a layout with no panels would only clear the open one under another name. */
  test('offers nothing when the layout it would name is empty', () => {
    const doc = { ...emptyDoc(), day: 0, night: 1 };

    const result = copySource(doc, 3);

    expect(result).toBe(null);
  });
});

describe('layoutText', () => {
  /** A Plugin panel's number names a panel in this phone's library, so on another phone it would show the wrong panel. */
  test('leaves Plugin panels out of an export', () => {
    const firstId = face.data.pluginFirstId as number;
    const blocks = placedFrom(face.parse('2,0,0,2,1;' + firstId + ',0,2,2,1'));

    const result = layoutText(face, blocks);

    expect(result).toBe('2,0,0,2,1');
  });
});
