/**
 * The recorded saves' harness: opens a face's settings app in jsdom the way app.start.tsx does, on the dev page's
 * browser host with its made up phone, and records what each scripted step hands the host to save.
 *
 * The app's own parts draw under the store, so a step can drive the store through its actions or tap the real
 * settings rows, the Layouts sheet, and the Backup card, whose save path runs through components such as the
 * commit field. The plugin editor's hook stands in for its page, the way its own specs mount it. Time is fake and
 * fixed, so a toast that times out does so at the same step on every run.
 */

import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { vi } from 'vitest';
import gridlockConfig from '../../../../../../watchfaces/gridlock/src/pkjs/config';
import sidereelConfig from '../../../../../../watchfaces/sidereel/src/pkjs/config';
import { face as gridlock } from '../../../../../../watchfaces/gridlock/src/settings-app/face';
import { face as sidereel } from '../../../../../../watchfaces/sidereel/src/settings-app/face';
import type { ClayConfigItem } from '../../../../paf/ts/clay/types';
import type { RequestFn } from '../../../../paf/ts/pkjs/request';
import type { PanelCatalogue } from '../../../../paf/ts/readings/plugin-panels';
import { browserHost, storageKey } from '../../../../paf/plugins/settings/app/host/browser-host';
import type { KeptStorage } from '../../../../paf/plugins/settings/app/host/browser-host';
import { BackupCard } from '../../../../paf/plugins/settings/app/backup/backup-card.component.tsx';
import { backupApp } from '../../../../paf/plugins/settings/app/backup/backup';
import { panelKitBackup } from '../../services/backup';
import { LayoutsSheet } from '../../components/layouts-sheet/layouts-sheet.component.tsx';
import { editorKey, usePluginEditor } from '../../../../paf/plugins/settings/app/plugins/editor/plugin-editor.ts';
import { SettingsRows } from '../../../../paf/plugins/settings/app/rows/settings-rows/settings-rows.component.tsx';
import type { SettingValue } from '../../models/settings-data.models';
import { devFixture } from '../../../../paf/plugins/settings/dev/fixture';
import { faceFor } from '../../models/face.models';
import type { FaceSetup } from '../../models/face.models';
import type { Host } from '../../../../paf/plugins/settings/app/host/host.models';
import { readPage } from '../../../../paf/plugins/settings/app/rows/page';
import { KEPT_TYPES } from '../../app.sections';
import type { Page, Row } from '../../../../paf/plugins/settings/app/rows/page';
import { panelKitModel } from '../../services/store/panel-kit-model';
import { FRESH_HANDOUT } from '../../../../paf/plugins/settings/app/plugins/handouts';
import { readSettings } from '../../../../paf/plugins/settings/app/store/values';
import { StoreProvider, useStore } from '../../services/store/store.context';
import { PanelKitPlugins } from '../../pages/plugins/plugin-ports.tsx';
import type { Store } from '../../services/store/store.context';
import type { Toast } from '../../services/store/store';

/** The faces the baseline covers, with the page each one's phone code folds. */
export const FACES = {
  gridlock: { face: gridlock, config: gridlockConfig as ClayConfigItem[] },
  sidereel: { face: sidereel, config: sidereelConfig as ClayConfigItem[] },
};

export type FaceName = keyof typeof FACES;

/** The moment every scene runs at, a summer afternoon so a time zone pick reads its summer offset. */
export const NOW = Date.UTC(2026, 6, 1, 17, 0);

/** How far each settle moves the fake clock, past a save's answer and well short of a toast's 4 seconds. */
const SETTLE_MS = 20;

/** How many times a settle moves it, which lets a save answer and the one waiting behind it go too. */
const SETTLE_TURNS = 5;

/** How long each step waits for the made up phone after its toast is read, past the 900 ms a plugin read takes. */
const ANSWER_WAIT_MS = 1000;

/** What the editor hook hands back, for a step that edits a plugin panel. */
export type Editor = ReturnType<typeof usePluginEditor>;

/**
 * A save as the record holds it. The scene's first save is whole. Each later one holds only the keys whose
 * value differs from the save before it, with null for a key it left out, so a save is still pinned key by key.
 */
export type SentRecord = Record<string, SettingValue | null>;

/** One step's record: its name, the toast it leaves, and every save it handed the host. */
export interface StepRecord {
  step: string;
  toast: string | null;
  sent: SentRecord[];
}

/** A save against the one before it, or whole for the first. */
function against(before: Record<string, SettingValue> | null, values: Record<string, SettingValue>): SentRecord {
  if (!before) {
    return values;
  }

  const changed: SentRecord = {};

  for (const key of new Set([...Object.keys(before), ...Object.keys(values)])) {
    if (!(key in values)) {
      changed[key] = null;
    } else if (before[key] !== values[key]) {
      changed[key] = values[key];
    }
  }

  return changed;
}

/** What a step can reach. */
export interface Run {
  face: FaceSetup;
  platform: string;
  page: Page;
  catalogue: PanelCatalogue;
  /** The store as it stands after the last draw. */
  store(): Store;
  /** The open plugin editor's hook, or null while no editor is open. */
  editor(): Editor;
  /** Runs a call that changes the store, and lets the page draw it. */
  act(call: () => void): void;
  /** Lets saves answer and the page settle. */
  settle(): Promise<void>;
  /** The element holding a section's rows. */
  section(id: string): HTMLElement;
  /** The settings row the page draws for a key, by its section and label. */
  row(key: string): HTMLElement;
  /** Finds the first element a selector picks inside the page or a sheet, or fails the step. */
  find(selector: string, text?: string | RegExp): HTMLElement;
}

/** One step of a script. */
export interface Step {
  name: string;
  run(run: Run): void | Promise<void>;
}

/** A browser storage held in a map, so each scene starts empty and its kept value can be read back. */
function mapStorage(): KeptStorage & { items: Map<string, string> } {
  const items = new Map<string, string>();

  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
    removeItem: (key) => {
      items.delete(key);
    },
  };
}

/** The places Open-Meteo would answer with, so a location search never leaves the spec. */
const PLACES: Record<string, object[]> = {
  london: [
    { name: 'London', admin1: 'England', country: 'United Kingdom', latitude: 51.50853, longitude: -0.12574, timezone: 'Europe/London' },
    { name: 'London', admin1: 'Ontario', country: 'Canada', latitude: 42.98339, longitude: -81.23304, timezone: 'America/Toronto' },
  ],
  tokyo: [{ name: 'Tokyo', admin1: 'Tokyo', country: 'Japan', latitude: 35.6895, longitude: 139.69171, timezone: 'Asia/Tokyo' }],
};

/** The geocoder's GET, answered from PLACES by the name searched for. */
const placeRequest: RequestFn = (url, callback) => {
  const name = (new URL(url).searchParams.get('name') || '').toLowerCase();

  callback(null, JSON.stringify({ results: PLACES[name] || [] }));
};

/** The toast as a line of text with its buttons, or null for none. */
function toastLine(toast: Toast | null): string | null {
  if (!toast) {
    return null;
  }

  return toast.text + (toast.undo ? ' [Undo]' : '') + (toast.action ? ' [' + toast.action.label + ']' : '');
}

/** The text an element shows, with its runs of space made one. */
function textOf(element: Element): string {
  return (element.textContent || '').replace(/\s+/g, ' ').trim();
}

/** A scene: a face on a watch, opened from these kept settings, and the steps run over it. */
export interface Scene {
  face: FaceName;
  platform: string;
  /** The settings the browser keeps as the page opens, by key, as the opening fixture holds them. */
  kept: Record<string, unknown>;
  steps: Step[];
}

/** What a scene records: each step, and what the browser keeps once the last one is done. */
export interface SceneRecord {
  steps: StepRecord[];
  stored: Record<string, unknown>;
}

/**
 * Opens the scene's face and runs its steps, recording every save.
 *
 * @param scene The face, the watch, the kept settings, and the steps.
 * @return Each step's record and what the browser keeps at the end.
 */
export async function runScene(scene: Scene): Promise<SceneRecord> {
  const { face: base, config } = FACES[scene.face];
  const storage = mapStorage();
  const prefix = 'pebble-settings-dev';
  const key = storageKey(prefix, base.uuid, scene.platform);

  storage.setItem(key, JSON.stringify(scene.kept));

  const inner = browserHost({ uuid: base.uuid, platform: scene.platform, page: () => Promise.resolve(config), storage, prefix, fixture: devFixture(() => undefined), request: placeRequest, open: () => undefined });
  let sent: SentRecord[] = [];
  let last: Record<string, SettingValue> | null = null;
  const host: Host = {
    ...inner,
    saveSettings(values) {
      const copy = JSON.parse(JSON.stringify(values)) as Record<string, SettingValue>;

      sent.push(against(last, copy));
      last = copy;

      return inner.saveSettings(values);
    },
  };
  const settle = async () => {
    for (let turn = 0; turn < SETTLE_TURNS; turn++) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(SETTLE_MS);
      });
    }
  };

  // the made up phone takes its time over the catalogue, so the clock moves on while it answers
  const opened = await host.getSettings();
  const face = faceFor(base, opened.platform);
  const page = readPage(opened.page, opened.platform, KEPT_TYPES);
  const reading = host.readCatalogue();

  await vi.advanceTimersByTimeAsync(1000);

  const catalogue = await reading;
  const read = panelKitModel(face).read(opened.values, page, opened.platform, catalogue);
  const doc = { settings: readSettings(page, opened.values), face: read.face };
  let store: Store | null = null;
  let editor: Editor | null = null;

  function EditorProbe() {
    editor = usePluginEditor();

    return null;
  }

  function Probe() {
    const now = useStore();

    store = now;

    if (now.state.editing === null) {
      editor = null;
    }

    return now.state.editing !== null ? h(EditorProbe, { key: editorKey(now.state.editing, now.doc.library) }) : null;
  }

  function Sheets() {
    const now = useStore();

    return now.state.sheet === 'layouts' ? h(LayoutsSheet, null) : null;
  }

  const root = document.createElement('div');
  const sections = page.sections.map((section) => h('div', { key: section.id, 'data-section': section.id }, h(SettingsRows, { section })));

  // a scene that fails still takes its page down, so the next scene never finds this one's sheets
  try {
    document.body.appendChild(root);
    act(() => {
      render(
        h(StoreProvider, {
          face,
          page,
          host,
          platform: opened.platform,
          doc,
          toast: read.toast || null,
          notKept: opened.notKept,
          assignment: read.handout || FRESH_HANDOUT,
          catalogue,
          children: h(PanelKitPlugins, { children: [h(Probe, { key: 'probe' }), h(Sheets, { key: 'sheets' }), ...sections, h('div', { key: 'backup', 'data-section': 'backup' }, h(BackupCard, { app: backupApp(face.name, face.uuid), backup: panelKitBackup(face) }))] }),
        }),
        root
      );
    });
    await settle();

    const rowFor = (rowKey: string): Row & { section: string } => {
      for (const section of page.sections) {
        const found = section.rows.find((each) => each.key === rowKey);

        if (found) {
          return { ...found, section: section.id };
        }
      }

      throw new Error('the page has no row for ' + rowKey);
    };
    const run: Run = {
      face,
      platform: opened.platform,
      page,
      catalogue,
      store: () => store as unknown as Store,
      editor: () => {
        if (!editor) {
          throw new Error('no plugin editor is open');
        }

        return editor;
      },
      act: (call) => act(call),
      settle,
      section(id) {
        const found = root.querySelector<HTMLElement>('[data-section="' + id + '"]');

        if (!found) {
          throw new Error('the page has no section ' + id);
        }

        return found;
      },
      row(rowKey) {
        const wanted = rowFor(rowKey);
        const found = [...run.section(wanted.section).querySelectorAll<HTMLElement>('.settings-rows-item')].find((item) => {
          const label = item.querySelector('.settings-rows-label');

          return label !== null && textOf(label) === wanted.label;
        });

        if (!found) {
          throw new Error('the page draws no row for ' + rowKey);
        }

        return found;
      },
      find(selector, text) {
        const found = [...document.body.querySelectorAll<HTMLElement>(selector)].find((element) => text === undefined || (typeof text === 'string' ? textOf(element) === text : text.test(textOf(element))));

        if (!found) {
          throw new Error('nothing on the page matches ' + selector + (text === undefined ? '' : ' ' + String(text)));
        }

        return found;
      },
    };
    const steps: StepRecord[] = [{ step: 'open', toast: toastLine(run.store().state.toast), sent }];

    for (const step of scene.steps) {
      sent = [];
      await step.run(run);
      await settle();
      steps.push({ step: step.name, toast: toastLine(run.store().state.toast), sent });
      // the toast is read before the made up phone gets its time, so it is the step's own. anything the phone
      // answers then, such as a plugin read the editor started, still lands in this step's saves
      await act(async () => {
        await vi.advanceTimersByTimeAsync(ANSWER_WAIT_MS);
      });
      await settle();
    }

    return { steps, stored: JSON.parse(storage.getItem(key) || '{}') };
  } finally {
    act(() => render(null, root));
    root.remove();
    document.body.innerHTML = '';
  }
}

/**
 * Taps an element, as a finger or a click would.
 *
 * @param run The scene.
 * @param element What to tap.
 */
export function tap(run: Run, element: HTMLElement): void {
  run.act(() => element.click());
}

/**
 * Picks an option in a settings row's select, firing what a browser fires as the pick lands.
 *
 * @param run The scene.
 * @param key The row's key.
 * @param value The option's value.
 */
export function choose(run: Run, key: string, value: string | number): void {
  const select = run.row(key).querySelector('select') as HTMLSelectElement;

  run.act(() => {
    select.value = String(value);
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

/**
 * The values a settings row's select offers, in order.
 *
 * @param run The scene.
 * @param key The row's key.
 * @return Each option's value as the select holds it.
 */
export function options(run: Run, key: string): string[] {
  return [...(run.row(key).querySelectorAll('option') as NodeListOf<HTMLOptionElement>)].map((option) => option.value);
}

/**
 * Types into a box one key at a time, as each key would leave it.
 *
 * @param run The scene.
 * @param input The box.
 * @param text What to type over what it holds.
 */
export function type(run: Run, input: HTMLInputElement | HTMLTextAreaElement, text: string): void {
  run.act(() => input.focus());

  for (let length = 0; length <= text.length; length++) {
    run.act(() => {
      input.value = text.slice(0, length);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
}

/**
 * Presses Enter in a box.
 *
 * @param run The scene.
 * @param input The box.
 */
export function enter(run: Run, input: HTMLInputElement): void {
  run.act(() => {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  });
}

/**
 * Moves the focus off a box, as a tap elsewhere does.
 *
 * @param run The scene.
 * @param input The box.
 */
export function leave(run: Run, input: HTMLInputElement): void {
  run.act(() => input.blur());
}
