/**
 * Specs for the placed panel sheet's logic.
 *
 * The ones worth pinning are where the sheet could offer the wearer something the watch then refuses or
 * draws wrong: a size the face has no room for, a step arrow left on at the edge or on a face with one
 * column, and a Header tap that misses the panel and size Look shows it under. The panel being edited has to
 * show above the sheet, or every change to it lands out of sight.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../../../../../../watchfaces/gridlock/src/settings-app/face';
import { face as sidereel } from '../../../../../../../../watchfaces/sidereel/src/settings-app/face';
import { panelsFor } from '../../../../models/watch-panels';
import { applyChange, placedFrom } from '../../../../services/store/doc';
import type { ModuleData } from '../../../../models/settings-data.models';
import { liftBy, raiseBy, sheetFlag, sizesFor, stepTo } from './panel-editor.ts';
import { emptyDoc } from '../../../../testing/fixtures';

/** A panel from the face's own data, by its name. */
function named(modules: ModuleData[], label: string): ModuleData | undefined {
  return modules.find((module) => module.label === label);
}

/** The sizes a panel is offered, by their names. */
function sizeNames(sizes: { label: string }[]): string[] {
  return sizes.map((size) => size.label);
}

describe('sizesFor', () => {
  /** A size chip the panel does not come in would resize it into a panel the watch cannot draw. */
  test('offers only the sizes the panel comes in, in the face order', () => {
    const module = named(face.data.modules, 'Battery');

    const result = sizeNames(sizesFor(face, module, null, '1x2'));

    expect(result).toEqual(['Small', 'Big']);
  });

  /** Sidereel's reel leaves no room for a wide panel, so its sheet must never offer one. */
  test('leaves out the sizes the face has no room for', () => {
    const module: ModuleData = { label: 'Steps', value: 1, sizes: ['1x2', '1x4', '2x2', '2x4'] };

    const result = sizeNames(sizesFor(sidereel, module, null, '1x2'));

    expect(result).toEqual(['Small', 'Big']);
  });

  /** A heart rate panel carried onto the round watch is not offered there, so it keeps its size. */
  test('keeps a panel the round watch does not offer at its own size', () => {
    const offered = panelsFor(face.data.modules, 'gabbro');
    const module = offered.find((each) => each.label === 'Heart Rate');

    const result = sizeNames(sizesFor(face, module, null, '2x2'));

    expect(result).toEqual(['Big']);
  });

  /** A plugin panel follows its library panel, so the built-in panel sharing its id must not hand it sizes. */
  test('offers a plugin panel the sizes its library panel can take, not the built-in panel sizes', () => {
    const module = named(face.data.modules, 'Battery');

    const result = sizeNames(sizesFor(face, module, ['1x2', '1x4'], '1x2'));

    expect(result).toEqual(['Small', 'Wide']);
  });
});

describe('stepTo', () => {
  /** An arrow left on at the top left corner would do nothing when tapped. */
  test('turns off up and left at the top left corner', () => {
    const blocks = placedFrom(face.parse('2,0,0,2,1'));

    const result = (['up', 'down', 'left', 'right'] as const).map((step) => stepTo(face, blocks, blocks[0], step));

    expect(result).toEqual([null, { row: 1, col: 0 }, null, { row: 0, col: 2 }]);
  });

  /** A full width panel has nowhere to go sideways, so only up and down stay on. */
  test('keeps a full width panel to up and down', () => {
    const blocks = placedFrom(face.parse('25,2,0,4,1'));

    const result = (['up', 'down', 'left', 'right'] as const).map((step) => stepTo(face, blocks, blocks[0], step) !== null);

    expect(result).toEqual([true, true, false, false]);
  });

  /** A step onto another panel would stack two where the watch draws one. */
  test('turns off a step onto another panel and off the bottom', () => {
    const blocks = placedFrom(face.parse('2,4,0,2,1;3,4,2,2,1'));

    const result = (['down', 'right'] as const).map((step) => stepTo(face, blocks, blocks[0], step));

    expect(result).toEqual([null, null]);
  });
});

describe('sheetFlag', () => {
  /** Look shows the header switch for the panel at each size, so a tap kept anywhere else would leave the two disagreeing and the watch drawing the header. */
  test('turns the header off for the panel at the size it is placed at', () => {
    const doc = emptyDoc();

    doc.layouts[0] = { ...doc.layouts[0], blocks: placedFrom(face.parse('2,0,0,2,1')) };

    const result = applyChange(face, doc, sheetFlag(doc.layouts[0].blocks[0], 'header', false)).doc.headerless;

    expect(result).toEqual({ 2: { '1x2': true } });
  });
});

describe('liftBy', () => {
  /** A lower panel under the sheet would take every change out of sight, as a Move step does. */
  test('scrolls a panel under the sheet just clear of its top edge', () => {
    const result = liftBy({ top: 380, bottom: 440 }, 400, 60);

    expect(result).toBe(48);
  });

  /** A tall panel lifted clear of the sheet would push its top under the top bar, hiding the part the wearer tapped. */
  test('stops before the panel goes under the top bar', () => {
    const result = liftBy({ top: 120, bottom: 520 }, 400, 60);

    expect(result).toBe(52);
  });
});

describe('raiseBy', () => {
  /** The pinned watch on a 360 by 780 phone leaves a bottom row Small panel 24 px under its sheet. */
  test('puts the pinned card up just far enough to clear the sheet', () => {
    const result = raiseBy({ top: 351, bottom: 395 }, 0, 371, 90);

    expect(result).toBe(32);
  });

  /**
   * A nudge measures the panel again with the card already up. Read as it shows, the panel would need no
   * rise, and the card would drop it back under the sheet.
   */
  test('keeps the card up when the panel is measured again already raised', () => {
    const result = raiseBy({ top: 319, bottom: 363 }, 32, 371, 90);

    expect(result).toBe(32);
  });
});
