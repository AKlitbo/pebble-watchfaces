/**
 * Panel-kit's drag and drop, on the shell's pointer machine: where a spot on the watch would drop a tile or a
 * placed panel, and what letting go does. The watch lights the cells the panel would land in, and letting go
 * of a placed panel off the watch removes it, with Undo on the toast.
 */

import type { RefObject } from 'preact';
import type { FaceSetup } from '../../models/face.models';
import type { WatchShape } from '../../models/watch-shape';
import { usePointerDrag } from '../../../../paf/plugins/settings/app/drag/pointer';
import type { Hit, PointerDrag } from '../../../../paf/plugins/settings/app/drag/pointer';
import type { Placed, Tile } from '../../services/store/doc';

/** What is being dragged: a tile from the palette, or a panel already on the watch. */
export type DragSource = { type: 'new'; tile: Tile; w: number; h: number } | { type: 'move'; block: Placed; grabRow: number };

/** Where a drag would land, and whether it fits there. */
export interface DropTarget {
  row: number;
  col: number;
  w: number;
  h: number;
  ok: boolean;
}

export type DragState = PointerDrag<DragSource, DropTarget>;

/** What letting go does. */
export interface DragEnds {
  place(tile: Tile, row: number, col: number): void;
  move(id: string, row: number, col: number): void;
  remove(id: string): void;
  /** A press that never moved, on a tile or a panel. */
  tap(source: DragSource): void;
  /** A drop on the watch where the panel has no room. */
  refuse(): void;
  /** The panel coming up into the pointer's hold, once a drag. */
  lift?(): void;
}

/** The span a drag source covers. */
function spanOf(source: DragSource): { w: number; h: number } {
  return source.type === 'new' ? { w: source.w, h: source.h } : { w: source.block.w, h: source.block.h };
}

/**
 * Where a pointer at a spot on the page would drop a source, from the watch's place on screen.
 *
 * A moved panel keeps the row it was grabbed by under the pointer, and a new one lands with its top
 * there. The face's own snap and rule decide the spot and whether it is free.
 */
function dropAt(face: FaceSetup, shape: WatchShape, blocks: Placed[], source: DragSource, x: number, y: number, rect: DOMRect): Hit<DropTarget> {
  const inside = x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

  if (!inside) {
    return { inside, target: null };
  }

  const scale = rect.width / shape.width;
  const cell = shape.cellAt((x - rect.left) / scale, (y - rect.top) / scale);
  const { w, h } = spanOf(source);
  const grab = source.type === 'move' ? source.grabRow : 0;
  const spot = face.snapDrop({ r: Math.max(0, cell.r - grab), c: cell.c }, w, h);
  const ignore = source.type === 'move' ? blocks.findIndex((block) => block.id === source.block.id) : undefined;
  const ok = face.canPlace(blocks, spot.row, spot.col, w, h, ignore);

  return { inside, target: { row: spot.row, col: spot.col, w, h, ok } };
}

/**
 * What a drag let go does: a placed panel off the watch goes, a drop with no room says so, and anything
 * else lands where it was let go.
 */
function dropped(ends: DragEnds, source: DragSource, ended: Hit<DropTarget>): void {
  if (source.type === 'move' && !ended.inside) {
    ends.remove(source.block.id);
    return;
  }

  if (!ended.target || !ended.target.ok) {
    if (ended.inside) {
      ends.refuse();
    }

    return;
  }

  if (source.type === 'new') {
    ends.place(source.tile, ended.target.row, ended.target.col);
  } else {
    ends.move(source.block.id, ended.target.row, ended.target.col);
  }
}

interface Options {
  face: FaceSetup;
  shape: WatchShape;
  watch: RefObject<HTMLElement>;
  blocks: Placed[];
  ends: DragEnds;
}

/**
 * The drag state and the way to start one.
 *
 * @param options The face, the watch on the page, the open layout's blocks, and what letting go does.
 * @return The drag while one is on, start, which a tile or a panel calls on pointer down, and activate,
 *   which it calls on click.
 */
export function useDrag({ face, shape, watch, blocks, ends }: Options) {
  return usePointerDrag<DragSource, DropTarget>({
    hit: (source, x, y) => (watch.current ? dropAt(face, shape, blocks, source, x, y, watch.current.getBoundingClientRect()) : null),
    ends: { tap: (source) => ends.tap(source), drop: (source, ended) => dropped(ends, source, ended), lift: () => ends.lift?.() },
    keys: [face, shape, watch],
  });
}
