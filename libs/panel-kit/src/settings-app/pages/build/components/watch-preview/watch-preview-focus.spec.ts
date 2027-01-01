// @vitest-environment jsdom
/**
 * Specs for where the focus sits once a placed panel is pressed.
 *
 * A panel's sheet hands the focus back to whatever held it as the sheet opened. A finger's tap opens the sheet
 * as it lifts, before the browser focuses what was tapped, so the panel has to take the focus as it is pressed.
 */

import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { useRef } from 'preact/hooks';
import { afterEach, describe, expect, test } from 'vitest';
import { face } from '../../../../../../../../watchfaces/gridlock/src/settings-app/face';
import { assignmentFrom } from '../../../../../../paf/ts/readings/plugin-panels';
import { StoreProvider } from '../../../../services/store/store.context';
import { placedFrom } from '../../../../services/store/doc';
import type { Host } from '../../../../../../paf/plugins/settings/app/host/host.models';
import { docOf, emptyDoc } from '../../../../testing/fixtures';
import { WatchPreview } from './watch-preview.component.tsx';

/** Draws the watch with one Steps panel on it and hands back the panel's button. */
function mount(): HTMLElement {
  const host = { readPlugin: () => Promise.resolve({ plugins: [], copy: {}, complications: [] }), saveSettings: () => Promise.resolve() } as unknown as Host;
  const doc = emptyDoc();

  doc.layouts[0] = { ...doc.layouts[0], blocks: placedFrom(face.parse('2,0,0,2,1')) };

  function Watch() {
    const watch = useRef<HTMLDivElement>(null);

    return h(WatchPreview, { watchRef: watch, scale: 1, pinned: false, drag: null, onPress: () => {}, onActivate: () => {}, onOpenSlot: () => {}, landed: null });
  }

  const catalogue = { plugins: [], copy: {}, complications: [] };
  const page = { sections: [], defaults: {}, unknown: [] };

  act(() => render(h(StoreProvider, { face, page, host, platform: 'emery', doc: docOf(doc), assignment: assignmentFrom([], []), catalogue, children: h(Watch, null) }), document.body));

  return document.querySelector('.watch-preview-panel') as HTMLElement;
}

afterEach(() => {
  render(null, document.body);
});

describe('WatchPreview', () => {
  /** Closing a sheet a finger tap opened left the focus on the page itself rather than the panel tapped. */
  test('gives a pressed panel the focus', () => {
    const panel = mount();

    act(() => {
      panel.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 5, clientY: 5 }));
    });

    const result = document.activeElement;

    expect(result).toBe(panel);
  });
});
