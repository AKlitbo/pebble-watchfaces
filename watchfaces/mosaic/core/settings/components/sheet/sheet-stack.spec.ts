/**
 * Specs for the stack of open sheets.
 *
 * The phone's back closes whatever the stack says is on top, so the order it keeps and a sheet leaving it
 * on its own are what is worth pinning.
 */

import { describe, expect, test } from 'vitest';
import { closeTopSheet, joinSheets } from './sheet-stack';

describe('closeTopSheet', () => {
  /** Back closing the older sheet would leave the newer one up over nothing. */
  test('closes the newest sheet first', () => {
    const closed: string[] = [];
    const leaveFirst = joinSheets(() => closed.push('first'));
    const leaveSecond = joinSheets(() => closed.push('second'));

    closeTopSheet();

    expect(closed).toEqual(['second']);

    leaveSecond();
    leaveFirst();
  });

  /** A sheet closed by its own ✕ that stayed on the stack would swallow the next back. */
  test('skips a sheet that has already left', () => {
    const closed: string[] = [];
    const leaveFirst = joinSheets(() => closed.push('first'));
    const leaveSecond = joinSheets(() => closed.push('second'));

    leaveSecond();
    closeTopSheet();

    expect(closed).toEqual(['first']);

    leaveFirst();
  });

  /** With nothing up, back has to fall through to closing the page. */
  test('says when there is nothing to close', () => {
    const result = closeTopSheet();

    expect(result).toBe(false);
  });
});
