/**
 * Runtime's settings app as one face of the settings plugin: its name, its model with its backup, and the
 * page state and reducer the shell's store runs.
 *
 * The page state is the shell's with the open setup and the plugin pages' fields beside it. Opening a setup is
 * page state, so it takes no undo step and sends the watch nothing, and an undo or a redo opens the setup it
 * changed.
 */

import { displayName, uuid } from '../../pebble.appinfo.json';
import type { BackupModel } from '../../paf/plugins/settings/app/backup/backup';
import { openAfter, reduceOpen, startOpen } from '../../paf/plugins/settings/app/library/open-setup';
import type { OpenAction, OpenState } from '../../paf/plugins/settings/app/library/open-setup';
import { editorGone, isPluginPageAction, pluginCanStep, pluginPageAfter, reducePluginPage, startPluginPage } from '../../paf/plugins/settings/app/plugins/page-state';
import type { PluginPageAction, PluginPageState, PluginRules, PluginToast } from '../../paf/plugins/settings/app/plugins/page-state';
import type { Doc, ShellChange } from '../../paf/plugins/settings/app/store/doc';
import { makeShellReducer, startShell } from '../../paf/plugins/settings/app/store/shell';
import type { ShellAction, ShellState } from '../../paf/plugins/settings/app/store/shell';
import type { FaceModel } from '../../paf/plugins/settings/app/types';
import { RUNTIME_BACKUP } from './backup';
import { SETUP_COUNT } from './model/codec';
import type { RuntimeChange, RuntimeFace } from './model/doc';
import { runtimeModel } from './model/model';

/** The face's name, for the title bar, the page's title, and a backup. */
export const NAME: string = displayName;

/** The face's uuid, which a backup carries and a browser keeps the settings under. */
export const UUID: string = uuid;

/**
 * Where the plugin picker was opened: the slot of the open setup whose readout sheet asked for it. Runtime's
 * readout sheet is its picker, so this is only ever the slot the sheet is open on.
 */
export interface PickAt {
  slot: number;
}

/** The line along the foot, with what a delete from the open plugin editor took. */
export type RuntimeToast = PluginToast<RuntimeChange>;

/**
 * The page state: the shell's, the setup open on the Build and Look pages, and the plugin pages' (the panel the
 * plugin editor has open, the slot a new panel goes in, and the Plugins tab's own). A spot is a slot of the open
 * setup.
 */
export type RuntimeState = ShellState<RuntimeFace, RuntimeChange, RuntimeToast> & OpenState & PluginPageState<number, PickAt>;

/** The page's own actions beside the shell's, the plugin pages' among them. */
export type RuntimeAction = OpenAction | PluginPageAction<number, PickAt>;

/** Runtime's model with its backup. */
export const MODEL: FaceModel<RuntimeFace, RuntimeChange> & { backup: BackupModel<RuntimeFace> } = { ...runtimeModel(), backup: RUNTIME_BACKUP };

/** What the plugin pages' half of the reducer asks of Runtime's changes. */
export const PLUGIN_RULES: PluginRules<RuntimeFace, RuntimeChange> = {
  library: (face) => face.library,
  deleted: (change: RuntimeChange | ShellChange) => (change.type === 'deletePanel' ? change.id : undefined),
  header: (change: RuntimeChange | ShellChange) => (change.type === 'savePanel' && change.panel.id ? { id: change.panel.id, header: change.panel.header } : undefined),
};

/** The page's own actions: the plugin pages' through their half, and opening a setup. */
function reducePage(state: RuntimeState, action: RuntimeAction): RuntimeState {
  if (isPluginPageAction<number, PickAt>(action)) {
    return reducePluginPage(state, action);
  }

  const next = reduceOpen(state, action, SETUP_COUNT);

  // a slot names a spot on the setup it was tapped on, so opening another setup lets go of a new panel's slot
  return next.open === state.open ? next : { ...next, editAt: null, pickAt: null };
}

/** The page's half of each of the shell's steps, the plugin pages' first and then the open setup's. */
function pageAfter(next: RuntimeState, before: RuntimeState, action: ShellAction<RuntimeFace, RuntimeChange>): RuntimeState {
  const plugin = pluginPageAfter(next, before, action, PLUGIN_RULES);

  // the one undo the open editor allows brings back a deleted complication panel, and the editor works on the
  // open setup, so the setup stays put under it. an undo or a redo opens the setup it changed otherwise
  const stepped = before.editing !== null ? plugin : openAfter(plugin, before, action);

  return stepped.open === before.open ? stepped : { ...stepped, editAt: null, pickAt: null };
}

/** The shell's reducer with Runtime's page half. */
const shellReduce = makeShellReducer<RuntimeFace, RuntimeChange, RuntimeToast, RuntimeState, RuntimeAction>(MODEL, { reduce: reducePage, canStep: pluginCanStep, after: pageAfter });

/**
 * The reducer for the shell's actions, the open setup's, and the plugin pages'. An editor whose panel is gone,
 * as after an undo of the change that saved it, is let go, so the page never shows an editor for nothing.
 *
 * @param state The page state.
 * @param action The action.
 * @return The state after it.
 */
export function reduce(state: RuntimeState, action: ShellAction<RuntimeFace, RuntimeChange> | RuntimeAction): RuntimeState {
  const next = shellReduce(state, action);

  return editorGone(next, next.history.now.face.library) ? { ...next, editing: null } : next;
}

/**
 * The page the app opens on, which the frame's `opensOn` names too, so opening adds no history entry. A wearer
 * picks the desktop and its look first, then fills the slots on Build.
 */
export const FIRST_PAGE = 'look';

/**
 * The state the page opens on, on the Day setup and the Look page.
 *
 * @param doc The Doc as it was read.
 * @param toast The line the page opens with, or null.
 * @return The state.
 */
export function startState(doc: Doc<RuntimeFace>, toast: RuntimeToast | null): RuntimeState {
  return { ...startShell<RuntimeFace, RuntimeChange, RuntimeToast>(doc, toast), page: FIRST_PAGE, ...startOpen(doc.face), ...startPluginPage<number, PickAt>() };
}
