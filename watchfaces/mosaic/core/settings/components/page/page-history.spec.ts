// @vitest-environment jsdom
/**
 * Specs for the history entries the pages push.
 *
 * The browser keeps its history through a reload, while the page starts again on the builder. One back has to
 * close the top sheet however the history got where it is, so an entry from before a reload must never read as
 * one this load already took off.
 */

import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { useRef } from 'preact/hooks';
import { afterEach, describe, expect, test, vi } from 'vitest';
import type { LeaveCheck } from './page.ts';
import { usePageHistory } from './page.ts';

/** Draws the hook at a depth and hands back what closing the top one calls. */
function mount(closeTop: () => void, pages: number) {
  function Probe() {
    const leave = useRef<LeaveCheck | null>(null);

    usePageHistory(pages, closeTop, leave);

    return null;
  }

  act(() => render(h(Probe, null), document.body));
}

/** A back, waited out until the browser sends its popstate. */
async function back(): Promise<void> {
  const popped = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));

  history.back();
  await popped;
}

afterEach(() => {
  render(null, document.body);
});

describe('usePageHistory', () => {
  /** After a reload with a sheet up, the first back left the next sheet open and a second back was needed. */
  test('closes the first sheet after a reload with one back', async () => {
    const closeTop = vi.fn();

    history.pushState({ mosaicPage: 1, mosaicLoad: 1 }, '');
    mount(closeTop, 0);
    mount(closeTop, 1);

    await back();

    const result = closeTop.mock.calls.length;

    expect(result).toBe(1);
  });
});
