/**
 * Specs for the readings handout around a backup import.
 *
 * Each save hands the readings out from the last handout the phone took, keyed by panel id. A backup can use
 * the same ids for other panels, so the handout has to start afresh at an import, come back at an undo past
 * it, and never take back an answer to a save sent on the other side of the swap. Getting any of these wrong
 * shows a reading in another panel's slot until the phone sends the readings again.
 */

import { describe, expect, test } from 'vitest';
import type { SlotAssignment } from '../../../paf/ts/readings/plugin-panels';
import { FRESH_HANDOUT, carryHandout, importHandout, startHandouts, stepHandout } from './handouts';
import { pinned } from './store';
import { emptyDoc } from '../testing/fixtures';

/** A handout that put panel p1 on watch number 3 at slot 5. */
const OLD: SlotAssignment = { numbers: { p1: 3 }, slots: { p1: 5 }, sizes: { p1: 1 }, used: 1, over: false, repacked: false };

/** What a save after the import handed out, with the backup's p1 on number 1 at slot 0. */
const AFTER: SlotAssignment = { numbers: { p1: 1 }, slots: { p1: 0 }, sizes: { p1: 1 }, used: 1, over: false, repacked: false };

describe('importHandout', () => {
  /** A backup's p1 can be another panel than this phone's p1, so the old numbers must not carry into it. */
  test('starts a fresh handout for an import that changes the Doc', () => {
    const handouts = startHandouts(OLD);

    importHandout(handouts, emptyDoc(), emptyDoc());

    expect([handouts.now, handouts.generation]).toEqual([FRESH_HANDOUT, 1]);
  });

  /** An import that changed nothing sends no save, so dropping the handout would only move readings for nothing. */
  test('keeps the handout for an import that hands back the same Doc', () => {
    const handouts = startHandouts(OLD);
    const doc = emptyDoc();

    importHandout(handouts, doc, doc);

    expect([handouts.now, handouts.generation]).toEqual([OLD, 0]);
  });
});

describe('stepHandout', () => {
  /** Undo puts this phone's panels back, and they have to land on the slots the watch already reads them from. */
  test('puts back the handout from before the import on an undo past it', () => {
    const handouts = startHandouts(OLD);
    const before = emptyDoc();
    const after = emptyDoc();

    importHandout(handouts, before, after);
    carryHandout(handouts, { handout: AFTER, generation: handouts.generation });

    stepHandout(handouts, after, before);

    expect([handouts.now, handouts.generation]).toEqual([OLD, 2]);
  });

  /** Redo brings the backup's panels back, so it needs the handout they had, not this phone's. */
  test('puts back the import’s handout on a redo', () => {
    const handouts = startHandouts(OLD);
    const before = emptyDoc();
    const after = emptyDoc();

    importHandout(handouts, before, after);
    carryHandout(handouts, { handout: AFTER, generation: handouts.generation });
    stepHandout(handouts, after, before);

    stepHandout(handouts, before, after);

    expect(handouts.now.numbers).toEqual({ p1: 1 });
  });

  /**
   * The pin copies every Doc in the history, and the handout kept for the Doc before the import was lost with
   * the old one. An undo then kept the backup's handout, so this phone's panels read from other slots and showed
   * dashes until the phone sent the readings again.
   */
  test('puts back the handout from before the import on an undo after a pin', () => {
    const handouts = startHandouts(OLD);
    const before = emptyDoc();
    const after = emptyDoc();

    importHandout(handouts, before, after);
    carryHandout(handouts, { handout: AFTER, generation: handouts.generation });

    const history = pinned({ past: [before], now: after, future: [] }, true);

    stepHandout(handouts, history.now, history.past[0]);

    expect(handouts.now).toEqual(OLD);
  });

  /** Two Docs on the same side of an import share their panels, so an undo between them keeps the handout. */
  test('leaves the handout alone for a step that crosses no import', () => {
    const handouts = startHandouts(OLD);

    stepHandout(handouts, emptyDoc(), emptyDoc());

    expect([handouts.now, handouts.generation]).toEqual([OLD, 0]);
  });
});

describe('carryHandout', () => {
  /** A save still out at the import answers late, and carrying it would put this phone's numbers back on the backup's panels. */
  test('ignores an answer to a save sent before the import', () => {
    const handouts = startHandouts(OLD);
    const sentBefore = { handout: OLD, generation: handouts.generation };

    importHandout(handouts, emptyDoc(), emptyDoc());

    carryHandout(handouts, sentBefore);

    expect(handouts.now).toEqual(FRESH_HANDOUT);
  });
});
