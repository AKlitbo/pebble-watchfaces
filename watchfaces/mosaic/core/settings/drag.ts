/**
 * Drag and drop with pointer events, so a mouse, a finger, and a pen all drag.
 *
 * A press on a palette tile or a placed panel can start a drag. Until the pointer moves a few pixels it is
 * still a tap, so a tap places a tile or opens a panel without anything moving. A mouse starts the drag as
 * soon as it moves. A finger or a pen has to hold still for a moment first, so a swipe that starts on a tile
 * or the watch scrolls the page instead, and a hold let go without moving is still a tap. Once the drag is on, a ghost follows the pointer and the watch
 * lights the cells the panel would land in. Letting go of a placed panel off the watch removes it, with Undo
 * on the toast.
 */

import type { RefObject } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { FaceSetup } from './face';
import type { WatchShape } from './model/shape';
import type { Placed, Tile } from './store/doc';

/** How far a press can wander and still count as a tap, in page pixels. */
const TAP_SLOP = 6;

/**
 * How long a finger or a pen holds still before a drag starts. Shorter, and a slow swipe meant to scroll
 * picks the tile up. The phone's own long press, which selects text, comes later.
 */
export const HOLD_MS = 250;

/**
 * How long after a pointer tap its click can still arrive. A phone's web view can send the click a few
 * hundred milliseconds after the finger lifts, and a click later than this is a new one.
 */
const CLICK_WINDOW_MS = 1000;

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

export interface DragState {
  source: DragSource;
  x: number;
  y: number;
  moved: boolean;
  /** Whether the pointer is over the watch. */
  inside: boolean;
  target: DropTarget | null;
}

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
function dropAt(face: FaceSetup, shape: WatchShape, blocks: Placed[], source: DragSource, x: number, y: number, rect: DOMRect): { inside: boolean; target: DropTarget | null } {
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
  const [drag, setDrag] = useState<DragState | null>(null);
  // the press being held, from where it went down. held is false while a finger or a pen still waits out
  // its hold, and wandered is set once the pointer goes past the tap slop
  const begun = useRef<{ source: DragSource; x: number; y: number; held: boolean; wandered: boolean } | null>(null);
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  // a press is handled when it lets go, as a tap or a drop, so the click that follows it on the same button
  // is not a second tap. this holds when it let go, and stays at 0 when no click is owed
  const tapped = useRef(0);
  // the latest of each, read inside the window listeners so they never see an old copy
  const live = useRef({ drag, blocks, ends });

  live.current = { drag, blocks, ends };

  // the drag state for a pointer at a spot, with where it would drop
  function dragAt(source: DragSource, x: number, y: number, moved: boolean): DragState | null {
    if (!watch.current) {
      return null;
    }

    return { source, x, y, moved, ...dropAt(face, shape, live.current.blocks, source, x, y, watch.current.getBoundingClientRect()) };
  }

  useEffect(() => {
    function onMove(event: PointerEvent) {
      const begin = begun.current;

      if (!begin) {
        return;
      }

      const wandered = Math.hypot(event.clientX - begin.x, event.clientY - begin.y) > TAP_SLOP;

      // a finger that moves before its hold ends is a swipe, so the press is let go and the page scrolls
      if (!begin.held && wandered) {
        forget();
        return;
      }

      begin.wandered = begin.wandered || wandered;

      const lifted = Boolean(live.current.drag && live.current.drag.moved);
      const moved = lifted || wandered;

      if (moved) {
        event.preventDefault();
      }

      if (moved && !lifted) {
        live.current.ends.lift?.();
      }

      setDrag(dragAt(begin.source, event.clientX, event.clientY, moved));
    }

    // once a finger's hold ends the page must not scroll under the drag. pan-y leaves an up and down swipe
    // to the browser, and only a touchmove's preventDefault takes it back
    function onTouchMove(event: TouchEvent) {
      if (begun.current && begun.current.held && event.cancelable) {
        event.preventDefault();
      }
    }

    function onUp() {
      const begin = begun.current;
      const ended = live.current.drag;
      const actions = live.current.ends;

      stopHold();
      begun.current = null;
      setDrag(null);

      if (!begin) {
        return;
      }

      tapped.current = Date.now();

      // a finger held and let go without moving is a slow tap, even though the hold already showed the ghost
      if (!ended || !begin.wandered) {
        actions.tap(begin.source);
        return;
      }

      if (begin.source.type === 'move' && !ended.inside) {
        actions.remove(begin.source.block.id);
        return;
      }

      if (!ended.target || !ended.target.ok) {
        if (ended.inside) {
          actions.refuse();
        }

        return;
      }

      if (begin.source.type === 'new') {
        actions.place(begin.source.tile, ended.target.row, ended.target.col);
      } else {
        actions.move(begin.source.block.id, ended.target.row, ended.target.col);
      }
    }

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', forget);
    window.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      stopHold();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', forget);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [face, shape, watch]);

  function stopHold() {
    if (hold.current !== null) {
      clearTimeout(hold.current);
      hold.current = null;
    }
  }

  // a press the browser took for a scroll, or a swipe, owes no click and leaves nothing behind
  function forget() {
    stopHold();
    begun.current = null;
    tapped.current = 0;
    setDrag(null);
  }

  /** Starts a drag from a tile or a placed panel. */
  function start(source: DragSource, event: PointerEvent) {
    if (event.button !== undefined && event.button > 0) {
      return;
    }

    // a mouse has no swipe to tell apart, so only a finger or a pen waits out the hold
    const waits = event.pointerType === 'touch' || event.pointerType === 'pen';
    const press = { source, x: event.clientX, y: event.clientY, held: !waits, wandered: false };

    stopHold();
    tapped.current = 0;
    begun.current = press;

    if (waits) {
      // the hold ending picks the panel up where the finger is, so the ghost shows before it moves
      hold.current = setTimeout(() => {
        hold.current = null;

        if (begun.current === press) {
          press.held = true;
          live.current.ends.lift?.();
          setDrag(dragAt(press.source, press.x, press.y, true));
        }
      }, HOLD_MS);
    }
  }

  /**
   * A click on a tile or a placed panel. A press was already handled when it let go, as a tap or a drop,
   * so the pointer click just after one is passed over. Any other click acts, which is how a keyboard or a
   * screen reader activates a button.
   *
   * A drop let go away from its tile sends no click, so the click it was owed never comes. A click from
   * the keyboard, with a detail of 0, always acts and leaves the owed click alone, so Enter just after a
   * drop still places the tile.
   */
  function activate(source: DragSource, event?: MouseEvent) {
    if (event && event.detail === 0) {
      live.current.ends.tap(source);
      return;
    }

    const owed = tapped.current > 0 && Date.now() - tapped.current < CLICK_WINDOW_MS;

    tapped.current = 0;

    if (!owed) {
      live.current.ends.tap(source);
    }
  }

  return { drag, start, activate };
}
