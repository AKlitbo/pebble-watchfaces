// @vitest-environment jsdom
/**
 * Specs for a layout's name box over mosaic's store.
 *
 * A reload or the Pebble app closing the page never draws again, and the store only sends a save after a
 * draw. So a box that saves as the page hides, or on Enter right before a reload, has to send the save in the
 * same call, or the name never reaches the storage.
 */

import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, describe, expect, test } from 'vitest';
import { face } from '../../../gridlock/src/settings-app/main';
import { assignmentFrom } from '../../../paf/ts/readings/plugin-panels';
import { STORE_PREFIX, browserHost, storageKey } from '../../../paf/plugins/settings/app/host/browser-host';
import { CommitField } from '../../../paf/plugins/settings/app/rows/commit-field/commit-field.tsx';
import { StoreProvider, useStore } from '../store/context';
import { layoutName } from '../store/doc';
import { docOf, emptyDoc } from '../testing/fixtures';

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

  act(() => render(h(StoreProvider, { face, page, host, platform: 'emery', doc: docOf(emptyDoc()), assignment: assignmentFrom([], []), catalogue, children: h(Name, null) }), document.body));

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
});
