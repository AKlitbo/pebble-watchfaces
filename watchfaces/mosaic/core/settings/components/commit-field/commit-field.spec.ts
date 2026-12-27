// @vitest-environment jsdom
/**
 * Specs for the text box that saves once the wearer is done typing.
 *
 * A layout's name trims its ends as it saves. Saving on every key dropped the space in "Gym Day" before the D
 * arrived, and made every key its own undo step. What is worth pinning is that typing saves nothing, letting
 * go saves once, and a box that goes from the page while still holding typing saves it.
 *
 * A reload or the Pebble app closing the page never draws again, and the store only sends a save after a
 * draw. So a box that saves as the page hides, or on Enter right before a reload, has to send the save in the
 * same call, or the name never reaches the storage.
 */

import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { face } from '../../../../gridlock/src/settings/main';
import { assignmentFrom } from '../../../../paf/ts/readings/plugin-panels';
import { STORE_PREFIX, browserHost, storageKey } from '../../browser-host';
import { StoreProvider, useStore } from '../../store/context';
import { layoutName } from '../../store/doc';
import { emptyDoc } from '../../testing/fixtures';
import { CommitField } from './commit-field.tsx';

/** Draws a box over a saved value and hands back the input and what saving calls. */
function draw(value = '') {
  const onCommit = vi.fn();

  act(() => render(h(CommitField, { value, onCommit }), document.body));

  return { onCommit, input: document.querySelector('input') as HTMLInputElement };
}

/** Draws the first layout's name box over the store, on a browser host that keeps its settings in a map. */
function drawOverStore() {
  const items = new Map<string, string>();
  const storage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
    removeItem: (key: string) => {
      items.delete(key);
    },
  };
  const host = browserHost({ uuid: face.uuid, platform: 'emery', page: () => Promise.resolve([]), storage });
  const page = { sections: [], defaults: {}, unknown: [] };
  const catalogue = { plugins: [], copy: {}, complications: [] };

  function Name() {
    const store = useStore();

    return h(CommitField, { value: layoutName(store.doc, 0), onCommit: (name: string) => store.change({ type: 'rename', layout: 0, name }) });
  }

  act(() => render(h(StoreProvider, { face, page, host, platform: 'emery', doc: emptyDoc(), assignment: assignmentFrom([], []), catalogue, children: h(Name, null) }), document.body));

  return { kept: () => items.get(storageKey(STORE_PREFIX, face.uuid, 'emery')) ?? '', input: document.querySelector('input') as HTMLInputElement };
}

/** Types each step of the text in turn, as each key would leave it. */
function type(input: HTMLInputElement, text: string) {
  for (let length = 1; length <= text.length; length++) {
    act(() => {
      input.value = text.slice(0, length);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
}

afterEach(() => {
  render(null, document.body);
  document.body.innerHTML = '';
});

describe('CommitField', () => {
  /** A save on every key would trim "Gym " to "Gym" and the wearer would end up with GymDay. */
  test('keeps a space typed between two words', () => {
    const { input } = draw();

    type(input, 'Gym Day');

    const result = input.value;

    expect(result).toBe('Gym Day');
  });

  /** One rename should be one undo step, not one for each key. */
  test('saves once as the box loses the focus', () => {
    const { onCommit, input } = draw();

    type(input, 'Gym Day');

    act(() => {
      input.dispatchEvent(new FocusEvent('blur'));
    });

    expect(onCommit.mock.calls).toEqual([['Gym Day']]);
  });

  /** Enter is how a keyboard says the name is done, without leaving the box. */
  test('saves on Enter', () => {
    const { onCommit, input } = draw('Run');

    type(input, 'Rest');

    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });

    expect(onCommit.mock.calls).toEqual([['Rest']]);
  });

  /** Escape and the phone's back close the sheet without a blur, which would lose a name still being typed. */
  test('saves what is typed as the box goes from the page', () => {
    const { onCommit, input } = draw();

    type(input, 'Gym');

    act(() => render(null, document.body));

    expect(onCommit.mock.calls).toEqual([['Gym']]);
  });

  /** The phone's web view can hide the page with the box still focused, and the save on the way out only sends the Doc. */
  test('saves what is typed as the page hides', () => {
    const { onCommit, input } = draw();

    type(input, 'Gym');

    act(() => {
      window.dispatchEvent(new Event('pagehide'));
    });

    expect(onCommit.mock.calls).toEqual([['Gym']]);
  });

  /** Closing the page in the Pebble app or reloading it lost a name still being typed, since the page never drew the change that the save follows. */
  test('keeps a name typed as the page hides, in the same call', () => {
    const { kept, input } = drawOverStore();

    type(input, 'Gym Day');
    window.dispatchEvent(new Event('pagehide'));

    const result = kept();

    expect(result).toContain('Gym Day');
  });

  /** Enter and then a reload straight away lost the name now and then, when the reload beat the draw. */
  test('keeps a name on Enter before the page draws again', () => {
    const { kept, input } = drawOverStore();

    type(input, 'Gym Day');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    const result = kept();

    expect(result).toContain('Gym Day');
  });

  /** A blur with nothing typed would make an undo step that changes nothing. */
  test('saves nothing when the text is unchanged', () => {
    const { onCommit, input } = draw('Gym');

    type(input, 'Gym');

    act(() => {
      input.dispatchEvent(new FocusEvent('blur'));
    });

    expect(onCommit).not.toHaveBeenCalled();
  });
});
