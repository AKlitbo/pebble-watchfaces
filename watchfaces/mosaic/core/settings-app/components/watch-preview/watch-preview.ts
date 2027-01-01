/**
 * The watch at the top of Build: where every panel and cell sits, which cells the face draws itself,
 * which spots are open for a panel, and where a drag would land, all in the watch's own pixels times the
 * scale it is drawn at.
 */

import type { Block } from '../../../pkjs/types';
import { GRID_ROWS } from '../../layout/grid';
import type { FaceSetup } from '../../face';
import type { Box, WatchShape } from '../../model/shape';

// the smallest a finger can hit reliably, as $target in the tokens
const TARGET = 44;

// the watch's case on each side of the screen, its 6 px bezel and the 1 px edge round it in the stylesheet
const CASE = 7;

/** An open spot on the watch, by its top left cell and the span of the smallest panel the face takes. */
export interface OpenSpot {
  row: number;
  col: number;
  w: number;
  h: number;
}

/**
 * The open spots the watch marks: each place the face's smallest panel fits, by the face's own rule. A spot
 * is a half row rather than a single cell, and a cell the face keeps for itself, such as a reel, is never
 * one.
 *
 * @param face The face.
 * @param blocks The open layout's blocks.
 * @return The spots, top to bottom and left to right.
 */
export function openSpots(face: FaceSetup, blocks: Block[]): OpenSpot[] {
  const smallest = face.sizes.reduce((best, size) => (size.w * size.h < best.w * best.h ? size : best));
  const spots: OpenSpot[] = [];

  for (let row = 0; row < GRID_ROWS; row++) {
    for (const col of [0, 2]) {
      if (face.canPlace(blocks, row, col, smallest.w, smallest.h)) {
        spots.push({ row, col, w: smallest.w, h: smallest.h });
      }
    }
  }

  return spots;
}

/**
 * The scale the watch draws at: its own scale, brought down when the card is too narrow for the watch and
 * its case. The round watch at its own scale is wider than a 360 px phone's card, so it comes down there.
 * The drag reads the scale back from the drawn watch, so it follows.
 *
 * @param most The watch's own scale.
 * @param width The watch's width in its own pixels.
 * @param room The card's width for the watch in page pixels, or 0 before it is measured.
 * @return The scale.
 */
export function fitScale(most: number, width: number, room: number): number {
  return room > 0 ? Math.min(most, (room - 2 * CASE) / width) : most;
}

/**
 * Where an open spot's button sits on the page, at the scale the watch is drawn at. A spot smaller than a
 * finger, as on the pinned watch on a narrow phone, grows about its middle to the 44 px a tap needs. It runs a
 * few pixels under its neighbours there, and the panels sit over it, so a tap on a panel still lands on the
 * panel.
 *
 * @param box The spot's box, in the watch's pixels.
 * @param scale The scale the watch is drawn at.
 * @return The button's box, in the page's pixels.
 */
export function spotTarget(box: Box, scale: number): Box {
  const width = Math.max(TARGET, box.width * scale);
  const height = Math.max(TARGET, box.height * scale);

  return {
    left: box.left * scale - (width - box.width * scale) / 2,
    top: box.top * scale - (height - box.height * scale) / 2,
    width,
    height,
  };
}

/** One cell the watch draws as empty, or as the face's own. */
export interface Cell {
  row: number;
  col: number;
  own: string;
  box: Box;
}

/**
 * The half width cells, two to a row, each with what the face keeps it for.
 *
 * @param face The face.
 * @param shape The watch it is drawn on.
 * @return The cells.
 */
export function cellsOf(face: FaceSetup, shape: WatchShape): Cell[] {
  const cells: Cell[] = [];

  for (let row = 0; row < GRID_ROWS; row++) {
    for (const col of [0, 2]) {
      cells.push({ row, col, own: face.ownCell ? face.ownCell(row, col) : '', box: shape.rect(row, col, 2, 1) });
    }
  }

  return cells;
}

/**
 * The bare face under the panels on the watch the page draws, as a picture file, or undefined for a face
 * that draws nothing but its panels.
 *
 * @param face The face.
 * @param shape The watch it is drawn on.
 * @return The file.
 */
export function barePicture(face: FaceSetup, shape: WatchShape): string | undefined {
  if (shape.round) {
    return face.data.round.face ?? undefined;
  }

  return face.picture;
}
