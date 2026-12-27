// @vitest-environment jsdom
/**
 * Specs for the drag hook's taps, clicks, and holds.
 *
 * A pointer tap is handled when the pointer lets go, and the browser then sends a click too. A keyboard
 * or a screen reader sends only the click. Each has to act once: twice adds a panel twice, and never
 * leaves a screen reader with no way to place a tile.
 *
 * A finger has to hold still before a drag starts, so a swipe that starts on a tile or the watch scrolls the
 * page. The hold, the swipe, the quick tap, and the slow tap are each pinned, along with the mouse, which
 * never waits.
 */

import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { useRef } from 'preact/hooks';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { face } from '../../gridlock/src/settings/main';
import { HOLD_MS, useDrag } from './drag';
import type { DragSource } from './drag';
import { shapeOf } from './model/shape';

const SOURCE: DragSource = { type: 'new', tile: { kind: 'module', module: 2, size: '1x2' }, w: 2, h: 1 };
const SHAPE = shapeOf(face, 'emery');

/** A pointer down at a spot, from a mouse, a finger, or a pen. */
function down(x: number, y: number, pointerType?: string): PointerEvent {
  const event = new MouseEvent('pointerdown', { clientX: x, clientY: y });

  Object.defineProperty(event, 'pointerType', { value: pointerType });

  return event as unknown as PointerEvent;
}

/** Mounts the hook and hands back its start and activate, with the tap it calls, and reads its drag as it stands. */
function mount() {
  const tap = vi.fn();
  const hook: { current: ReturnType<typeof useDrag> | null } = { current: null };

  function Probe() {
    const watch = useRef<HTMLDivElement>(null);

    hook.current = useDrag({ face, shape: SHAPE, watch, blocks: [], ends: { place: vi.fn(), move: vi.fn(), remove: vi.fn(), refuse: vi.fn(), tap } });

    return h('div', { ref: watch });
  }

  act(() => render(h(Probe, null), document.body));

  return { tap, hook: hook.current as ReturnType<typeof useDrag>, drag: () => (hook.current as ReturnType<typeof useDrag>).drag };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  render(null, document.body);
});

describe('useDrag', () => {
  /** The click after a pointer tap would add the tile a second time. */
  test('takes the click after a pointer tap as the same tap', () => {
    const { tap, hook } = mount();

    act(() => hook.start(SOURCE, new MouseEvent('pointerdown', { clientX: 5, clientY: 5 }) as unknown as PointerEvent));
    act(() => {
      window.dispatchEvent(new MouseEvent('pointerup'));
    });
    hook.activate(SOURCE);

    const result = tap.mock.calls.length;

    expect(result).toBe(1);
  });

  /** A screen reader activates a tile with a click alone, which has to place it. */
  test('takes a click with no press before it as a tap', () => {
    const { tap, hook } = mount();

    hook.activate(SOURCE);

    const result = tap.mock.calls.length;

    expect(result).toBe(1);
  });

  /** A phone's web view can send the click a few hundred milliseconds after the tap, which must not add the tile again. */
  test('takes a late click after a pointer tap as the same tap', () => {
    const { tap, hook } = mount();

    act(() => hook.start(SOURCE, new MouseEvent('pointerdown', { clientX: 5, clientY: 5 }) as unknown as PointerEvent));
    act(() => {
      window.dispatchEvent(new MouseEvent('pointerup'));
    });
    vi.advanceTimersByTime(400);
    hook.activate(SOURCE);

    const result = tap.mock.calls.length;

    expect(result).toBe(1);
  });

  /** A drag let go back over its own tile is a change of mind, so the click that follows must not add the tile. */
  test('takes the click after a drag as part of the drag', () => {
    const { tap, hook } = mount();

    act(() => hook.start(SOURCE, new MouseEvent('pointerdown', { clientX: 5, clientY: 5 }) as unknown as PointerEvent));
    act(() => {
      window.dispatchEvent(new MouseEvent('pointermove', { clientX: 60, clientY: 5 }));
    });
    act(() => {
      window.dispatchEvent(new MouseEvent('pointermove', { clientX: 5, clientY: 5 }));
    });
    act(() => {
      window.dispatchEvent(new MouseEvent('pointerup'));
    });
    hook.activate(SOURCE);

    const result = tap.mock.calls.length;

    expect(result).toBe(0);
  });

  /**
   * A drop let go away from its tile gets no click, so the one it was owed stays waiting. Enter on a tile
   * within a second of the drop did nothing the first time while that click was still owed.
   */
  test('acts on a keyboard click straight after a drop', () => {
    const { tap, hook } = mount();

    act(() => hook.start(SOURCE, new MouseEvent('pointerdown', { clientX: 5, clientY: 5 }) as unknown as PointerEvent));
    act(() => {
      window.dispatchEvent(new MouseEvent('pointermove', { clientX: 60, clientY: 5 }));
    });
    act(() => {
      window.dispatchEvent(new MouseEvent('pointerup'));
    });
    hook.activate(SOURCE, new MouseEvent('click', { detail: 0 }));

    const result = tap.mock.calls.length;

    expect(result).toBe(1);
  });

  /** A swipe that turned into a scroll owes no click, so the screen reader's next activation must still place the tile. */
  test('acts on a click after a press the browser cancelled', () => {
    const { tap, hook } = mount();

    act(() => hook.start(SOURCE, new MouseEvent('pointerdown', { clientX: 5, clientY: 5 }) as unknown as PointerEvent));
    act(() => {
      window.dispatchEvent(new MouseEvent('pointercancel'));
    });
    hook.activate(SOURCE);

    const result = tap.mock.calls.length;

    expect(result).toBe(1);
  });

  /** A finger held still on a tile has to pick it up, or the phone has no way to drag. */
  test('starts a touch drag once the finger holds still', () => {
    const { hook, drag } = mount();

    act(() => hook.start(SOURCE, down(5, 5, 'touch')));
    act(() => {
      vi.advanceTimersByTime(HOLD_MS);
    });

    const result = drag()?.moved;

    expect(result).toBe(true);
  });

  /** A swipe that starts on a tile has to scroll the page, not pick the tile up or place it. */
  test('lets a touch swipe go before the hold ends', () => {
    const { hook, drag } = mount();

    act(() => hook.start(SOURCE, down(5, 5, 'touch')));
    act(() => {
      window.dispatchEvent(new MouseEvent('pointermove', { clientX: 5, clientY: 60 }));
    });
    act(() => {
      vi.advanceTimersByTime(HOLD_MS);
    });

    const result = drag();

    expect(result).toBeNull();
  });

  /** The hold must not slow a plain tap, which still places the tile as the finger lifts. */
  test('takes a quick touch tap as a tap', () => {
    const { tap, hook } = mount();

    act(() => hook.start(SOURCE, down(5, 5, 'touch')));
    act(() => {
      vi.advanceTimersByTime(HOLD_MS / 2);
    });
    act(() => {
      window.dispatchEvent(new MouseEvent('pointerup'));
    });

    const result = tap.mock.calls.length;

    expect(result).toBe(1);
  });

  /** A wearer who rests a finger on a panel a moment before lifting it still means to open its sheet. */
  test('takes a hold let go in place as a tap', () => {
    const { tap, hook } = mount();

    act(() => hook.start(SOURCE, down(5, 5, 'touch')));
    act(() => {
      vi.advanceTimersByTime(HOLD_MS * 2);
    });
    act(() => {
      window.dispatchEvent(new MouseEvent('pointerup'));
    });

    const result = tap.mock.calls.length;

    expect(result).toBe(1);
  });

  /** pan-y leaves an up and down move to the browser, so a drag that does not take it back scrolls the page under the ghost. */
  test('keeps the page from scrolling once the hold ends', () => {
    const { hook } = mount();
    const move = new Event('touchmove', { cancelable: true });

    act(() => hook.start(SOURCE, down(5, 5, 'touch')));
    act(() => {
      vi.advanceTimersByTime(HOLD_MS);
    });
    window.dispatchEvent(move);

    const result = move.defaultPrevented;

    expect(result).toBe(true);
  });

  /** A mouse has no swipe to tell apart, so making it wait would only slow a drag in Chrome. */
  test('starts a mouse drag as soon as it moves', () => {
    const { hook, drag } = mount();

    act(() => hook.start(SOURCE, down(5, 5, 'mouse')));
    act(() => {
      window.dispatchEvent(new MouseEvent('pointermove', { clientX: 60, clientY: 5 }));
    });

    const result = drag()?.moved;

    expect(result).toBe(true);
  });
});
