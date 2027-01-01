/**
 * Specs for the open spots the watch marks, what each mark says, and the scale the watch draws at.
 *
 * Each mark opens the picker for its spot, so a mark on a spot the face never takes a panel at, such as
 * Sidereel's reel or pointer, opens a picker with nothing in it. A layout with room left and no mark hides
 * the quickest way to fill it. The marks, and the square watch's panels, have to be big enough to hit on the
 * pinned watch too. The watch has to fit its card on a narrow phone, or its case runs over the card's edges.
 * A mark's words have to fit its slot on one line, or the round watch's narrow slots by the ring cut them in
 * half.
 */

import { describe, expect, test } from 'vitest';
import { face as gridlock } from '../../../../gridlock/src/settings-app/main';
import { face as sidereel } from '../../../../sidereel/src/settings-app/main';
import { faceFor } from '../../face';
import type { FaceSetup } from '../../face';
import { shapeOf } from '../../model/shape';
import { fitScale, openSpots, spotTarget } from './watch-preview.ts';

const ROUND = faceFor(gridlock, 'gabbro');

/** The open spots on a layout, as row and column pairs. */
function spotsOn(face: FaceSetup, text: string): string[] {
  return openSpots(face, face.parse(text)).map((spot) => spot.row + ',' + spot.col);
}

describe('openSpots', () => {
  /** An empty square watch takes a small panel in every half row, so every one gets a mark. */
  test('marks every half row on an empty Gridlock layout', () => {
    const result = spotsOn(gridlock, '');

    expect(result).toEqual(['0,0', '0,2', '1,0', '1,2', '2,0', '2,2', '3,0', '3,2', '4,0', '4,2']);
  });

  /** A panel covering a spot must take its mark away, or a tap opens a picker for a taken spot. */
  test('marks only the half rows a partly filled Gridlock layout leaves', () => {
    const result = spotsOn(gridlock, '1,0,0,4,1;3,1,0,2,2;58,1,2,2,1');

    expect(result).toEqual(['2,2', '3,0', '3,2', '4,0', '4,2']);
  });

  /** A full watch has nowhere to put a panel, so no mark shows. */
  test('marks nothing on a full Gridlock layout', () => {
    const result = spotsOn(gridlock, '1,0,0,4,1;58,1,0,4,1;59,2,0,4,1;60,3,0,4,1;57,4,0,4,1');

    expect(result).toEqual([]);
  });

  /** The round watch keeps the square grid, so its spots match the square watch's for the same layout. */
  test('marks the same spots on the round watch', () => {
    const result = [spotsOn(ROUND, ''), spotsOn(ROUND, '1,0,0,4,1;3,1,0,2,2;58,1,2,2,1'), spotsOn(ROUND, '1,0,0,4,1;58,1,0,4,1;59,2,0,4,1;60,3,0,4,1;57,4,0,4,1')];

    expect(result).toEqual([['0,0', '0,2', '1,0', '1,2', '2,0', '2,2', '3,0', '3,2', '4,0', '4,2'], ['2,2', '3,0', '3,2', '4,0', '4,2'], []]);
  });

  /** Sidereel's reel owns the right half and its pointer the middle row, so neither ever gets a mark. */
  test('marks only the left half above and below the pointer on Sidereel', () => {
    const result = [spotsOn(sidereel, ''), spotsOn(sidereel, '3,0,0,2,2'), spotsOn(sidereel, '3,0,0,2,2;16,3,0,2,2')];

    expect(result).toEqual([['0,0', '1,0', '3,0', '4,0'], ['3,0', '4,0'], []]);
  });
});

describe('spotTarget', () => {
  /** A spot already bigger than a finger keeps its own box, so its mark lines up with the cell. */
  test('keeps a spot that is big enough as it is', () => {
    const shape = shapeOf(gridlock, 'emery');

    const result = spotTarget(shape.rect(0, 0, 2, 1), shape.scale);

    expect(result).toEqual({ left: 6, top: 12, width: 141, height: 60 });
  });

  /** The round watch's middle row drawn at 0.75 is 31.5 px tall, too small to hit without growing it. */
  test('grows a spot smaller than a finger to 44 px about its middle', () => {
    const shape = shapeOf(ROUND, 'gabbro');

    const result = spotTarget(shape.rect(2, 0, 2, 1), 0.75);

    expect([result.height, result.top]).toEqual([44, 75.5]);
  });
});

describe('the pinned round watch', () => {
  /** A placed panel's button is its drawn box, so the round watch's shortest row under 44 px is a hard tap to hit. */
  test('draws its middle row at least 44 px tall', () => {
    const shape = shapeOf(ROUND, 'gabbro');

    const result = shape.rect(2, 0, 2, 1).height * shape.pinnedScale;

    expect(result).toBeGreaterThanOrEqual(44);
  });
});

describe('the pinned square watch', () => {
  /** A placed panel's button is its drawn box with nothing grown round it, so a Small panel under 44 px is a hard tap to hit. */
  test('draws a Small panel 44 px tall', () => {
    const shape = shapeOf(gridlock, 'emery');

    const result = shape.rect(2, 0, 2, 1).height * shape.pinnedScale;

    expect(result).toBeCloseTo(44);
  });
});

describe('fitScale', () => {
  /** The round watch at 1.25 is 325 px with its case past that, wider than the 318 px a 360 px phone's card leaves. */
  test('brings the round watch down to fit a 360 px phone', () => {
    const result = fitScale(1.25, 260, 318);

    expect(result).toBeCloseTo(1.1692, 4);
  });

  /** A wide phone has room for the watch at its own scale, and growing it past that would blur its pixels. */
  test('never grows the watch past its own scale', () => {
    const result = fitScale(1.25, 260, 500);

    expect(result).toBe(1.25);
  });

  /** Before the card is measured its width reads 0, and a scale worked out from that would draw no watch. */
  test('keeps the watch at its own scale before the card is measured', () => {
    const result = fitScale(1.5, 200, 0);

    expect(result).toBe(1.5);
  });
});
