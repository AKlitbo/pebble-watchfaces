/**
 * Specs for the Layouts sheet.
 *
 * The copy has to name a layout other than the open one, or the button copies a layout onto itself, and a
 * layout's export leaves out the plugin panels, whose numbers mean nothing on another phone.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../../../../watchfaces/gridlock/src/settings-app/face';
import { placedFrom } from '../../services/store/doc';
import { copySource, layoutText } from './layouts-sheet.ts';
import { emptyDoc } from '../../testing/fixtures';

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
    const firstId = face.data.pluginFirstId;
    const blocks = placedFrom(face.parse('2,0,0,2,1;' + firstId + ',0,2,2,1'));

    const result = layoutText(face, blocks);

    expect(result).toBe('2,0,0,2,1');
  });
});
