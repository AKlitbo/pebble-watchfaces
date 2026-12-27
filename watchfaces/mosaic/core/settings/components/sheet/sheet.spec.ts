// @vitest-environment jsdom
/**
 * Specs for when a tap outside a sheet or Escape closes it.
 *
 * A finger tap that opens a sheet sends its click once the sheet is up, and the click lands on the
 * backdrop. Closing on that click shuts the sheet the moment it opens. A sheet holding picks Apply has not
 * landed stays up on a tap outside, so reaching for the page above never drops them. Escape closes the newest
 * sheet wherever the focus has gone. Closing hands the focus back to what opened the sheet, or to what took its
 * place when a Remove or a swap took the opener off the page.
 */

import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { Sheet } from './sheet.tsx';

/** Opens a sheet and hands back its backdrop and what closing it calls. */
function open(holdOnTapOutside = false) {
  const onClose = vi.fn();

  act(() => render(h(Sheet, { title: 'Steps', onClose, holdOnTapOutside, children: null }), document.body));

  return { onClose, backdrop: document.querySelector('.sheet-backdrop') as HTMLElement };
}

/** Opens a colour picker's sheet over a panel's, and hands back what closing each calls. */
function openTwo() {
  const under = vi.fn();
  const over = vi.fn();
  const both = h('div', null, h(Sheet, { title: 'Panel', onClose: under, children: null }), h(Sheet, { title: 'Colours', onClose: over, children: null }));

  act(() => render(both, document.body));

  return { under, over };
}

/** A tap on the backdrop itself, its press and then its click. */
function tapOn(element: HTMLElement) {
  act(() => {
    element.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}

afterEach(() => {
  render(null, document.body);
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('Sheet', () => {
  /** The click after the finger tap that opened a panel's sheet would close it straight away. */
  test('stays up for a click whose press began before it opened', () => {
    const { onClose, backdrop } = open();

    act(() => {
      backdrop.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    const result = onClose.mock.calls.length;

    expect(result).toBe(0);
  });

  /** A tap outside is still the quick way out of a sheet with nothing to lose. */
  test('closes on a tap outside', () => {
    const { onClose, backdrop } = open();

    tapOn(backdrop);

    const result = onClose.mock.calls.length;

    expect(result).toBe(1);
  });

  /** A colour picker with staged picks would drop them all on a tap meant to look at the watch above. */
  test('stays up on a tap outside while it holds an edit', () => {
    const { onClose, backdrop } = open(true);

    tapOn(backdrop);

    const result = onClose.mock.calls.length;

    expect(result).toBe(0);
  });
});

describe('Escape', () => {
  /**
   * A step arrow that greys out at its end, or Clear on the Layouts sheet, drops the focus to the body. Escape
   * then never reached the sheet, so it stayed up until the wearer found the close button.
   */
  test('closes the sheet once the focused button has greyed itself out', () => {
    const { onClose } = open();

    act(() => {
      (document.activeElement as HTMLElement | null)?.blur();
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });

    const result = onClose.mock.calls.length;

    expect(result).toBe(1);
  });

  /** A picker opened over a panel's sheet would take both down with one Escape, losing the sheet under it. */
  test('closes only the newest of two sheets', () => {
    const { under, over } = openTwo();

    act(() => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });

    const result = [under.mock.calls.length, over.mock.calls.length];

    expect(result).toEqual([0, 1]);
  });
});

describe('the focus after closing', () => {
  /** A button drawn in a positioned box, as the watch draws its panels and open slots, with the box jsdom does not lay out. */
  function buttonIn(box: HTMLElement, label: string): HTMLButtonElement {
    const button = document.createElement('button');

    button.textContent = label;
    Object.defineProperties(button, {
      offsetParent: { get: () => box },
      offsetLeft: { value: 0 },
      offsetTop: { value: 0 },
      offsetWidth: { value: 100 },
      offsetHeight: { value: 100 },
    });
    box.append(button);

    return button;
  }

  /**
   * Remove in a placed panel's sheet takes the panel that opened it off the watch, so closing dropped the focus
   * to the page itself, and a keyboard or a screen reader had to start again from the top.
   */
  test('goes to what took the opener\'s place once the opener is gone', () => {
    vi.useFakeTimers();
    const watch = document.createElement('div');
    const root = document.createElement('div');

    document.body.append(watch, root);

    const panel = buttonIn(watch, 'Battery');

    panel.focus();
    act(() => render(h(Sheet, { title: 'Battery', onClose: () => {}, children: null }), root));
    act(() => render(null, root));
    panel.remove();

    const slot = buttonIn(watch, 'Open Slot');

    vi.runAllTimers();

    const result = document.activeElement;

    expect(result).toBe(slot);
  });
});
