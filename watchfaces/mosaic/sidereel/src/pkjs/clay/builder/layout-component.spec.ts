// @vitest-environment jsdom
/**
 * Specs for sidereel's layoutBuilder Clay component, driven end to end.
 *
 * Sidereel keeps its own copy of the builder wiring, since its grid is half a screen wide and the
 * reel owns the rest, so gridlock's specs cover none of it. What is worth pinning here is the part
 * the user cannot see going wrong: which hidden store each assigned layout is written into. A job
 * whose store never gets written looks settled on the config page and does nothing on the watch.
 *
 * jsdom reports every element rect as zeros, so the geometry rules get their own unit specs and
 * these drive the assignment pickers instead.
 */

import { describe, test, expect, beforeEach } from 'vitest';
import component from '../layout-component.g.js';
import { mount } from '../../../../../paf/ts/clay/builder/ts/testing/harness';
import { moduleOptionsFixture } from '../../../../../core/pkjs/clay/builder/ts/testing/fixtures';

/** Mounts the layout builder with the shared module fixture and no thumbnails. */
function mountLayout() {
  const mounted = mount(component, { moduleOptions: moduleOptionsFixture, moduleThumbnails: {} });

  mounted.ctx.initialize();
  return mounted;
}

/**
 * The hidden stores the config page renders beside the builder.
 *
 * The library keeps every layout, and the night and quiet ones carry whichever is assigned to
 * them. They are separate inputs because a single .pf-hidden-store lookup would keep finding the first.
 */
function mountStores(): { library: HTMLInputElement; night: HTMLInputElement; quiet: HTMLInputElement } {
  function input(extra: string): HTMLInputElement {
    const element = document.createElement('input');

    element.type = 'hidden';
    element.className = 'pf-hidden-store ' + extra;
    document.body.appendChild(element);
    return element;
  }

  return { library: input('gl-library'), night: input('gl-night'), quiet: input('gl-quiet') };
}

/** Picks an option in one of the list's pickers. */
function pick(root: HTMLElement, selector: string, value: string): void {
  const select = root.querySelector<HTMLSelectElement>(selector);

  select.value = value;
  select.dispatchEvent(new Event('change'));
}

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('layout assignments', () => {
  /**
   * The two alternate jobs must not share a store, or assigning one would overwrite the other.
   *
   * Each layout is seeded with different blocks so the two stores can be told apart. Writing both
   * jobs to one input would leave whichever went last showing up under both.
   */
  test('night and Quiet Time publish to their own stores', () => {
    const stores = mountStores();

    stores.library.value = JSON.stringify({
      layouts: ['2,0,0,2,1', '3,0,0,2,1', '6,0,0,2,1', '0', '0'], day: 0, night: -1, quiet: -1,
    });
    const { root } = mountLayout();

    pick(root, '.lb-role-night', '1');
    pick(root, '.lb-role-quiet', '2');

    const result = { night: stores.night.value, quiet: stores.quiet.value };

    expect(result).toEqual({ night: '3,0,0,2,1', quiet: '6,0,0,2,1' });
  });

  /** A picture without the reel and the pointer would show a small layout floating in an empty screen. */
  test('a layout picture shows the parts the face draws itself', () => {
    const { ctx, root } = mountLayout();

    ctx.set('2,0,0,2,1');
    const result = root.querySelectorAll('.lb-row-pic .reel, .lb-row-pic .pointer');

    expect(result).toHaveLength(12);
  });
});

describe('on a round watch', () => {
  /**
   * Sidereel's panels only go on the left, and a big one can't start on the second row, so a strip is blank
   * everywhere else. A picture taken from there puts nothing under the finger.
   */
  test.each([['1x2', '2,0,0,2,1', '0px -56px', '42px'], ['2x2', '2,0,0,2,2', '0px 0px', '102px']])('a dragged %s panel shows a spot it can go in', (size, layout, position, height) => {
    const roundPanels = { image: 'data:image/webp;base64,AA', width: 520, height: 400, at: { Battery: { [size]: '0,0' } } };
    const { ctx, root } = mount(component, { moduleOptions: moduleOptionsFixture, moduleThumbnails: {}, roundPanels: roundPanels });

    ctx.initialize();
    ctx.set(layout);
    root.querySelector('.lb-block').dispatchEvent(new MouseEvent('pointerdown', { clientX: 5, clientY: 5, bubbles: true }));
    document.dispatchEvent(new MouseEvent('pointermove', { clientX: 100, clientY: 100, bubbles: true }));
    const result = document.querySelector<HTMLElement>('.lb-ghost').style;

    expect(result.backgroundPosition).toBe(position);
    expect(result.height).toBe(height);
    document.dispatchEvent(new MouseEvent('pointerup', { clientX: 100, clientY: 100, bubbles: true }));
  });
});
