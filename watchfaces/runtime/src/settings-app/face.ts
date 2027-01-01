/**
 * Runtime's settings app as one face of the settings plugin: its name, its model with its backup, and the
 * page state and reducer the shell's store runs.
 *
 * The page state is the shell's with the open setup beside it. Opening a setup is page state, so it takes no
 * undo step and sends the watch nothing, and an undo or a redo opens the setup it changed.
 */

import { displayName, uuid } from '../../pebble.appinfo.json';
import type { BackupModel } from '../../paf/plugins/settings/app/backup/backup';
import { openAfter, reduceOpen, startOpen } from '../../paf/plugins/settings/app/library/open-setup';
import type { OpenAction, OpenState } from '../../paf/plugins/settings/app/library/open-setup';
import type { Doc } from '../../paf/plugins/settings/app/store/doc';
import { makeShellReducer, startShell } from '../../paf/plugins/settings/app/store/shell';
import type { ShellAction, ShellState, Toast } from '../../paf/plugins/settings/app/store/shell';
import type { FaceModel } from '../../paf/plugins/settings/app/types';
import { RUNTIME_BACKUP } from './backup';
import { SETUP_COUNT } from './model/codec';
import type { RuntimeChange, RuntimeFace } from './model/doc';
import { runtimeModel } from './model/model';

/** The face's name, for the title bar, the page's title, and a backup. */
export const NAME: string = displayName;

/** The face's uuid, which a backup carries and a browser keeps the settings under. */
export const UUID: string = uuid;

/** The page state: the shell's, and the setup open on the Build and Look pages. */
export type RuntimeState = ShellState<RuntimeFace, RuntimeChange> & OpenState;

/** The page's own actions beside the shell's. */
export type RuntimeAction = OpenAction;

/** Runtime's model with its backup. */
export const MODEL: FaceModel<RuntimeFace, RuntimeChange> & { backup: BackupModel<RuntimeFace> } = { ...runtimeModel(), backup: RUNTIME_BACKUP };

/** The shell's reducer with opening a setup as the page's own action, and the setup an undo changed opened after it. */
const shellReduce = makeShellReducer<RuntimeFace, RuntimeChange, Toast<RuntimeChange>, RuntimeState, RuntimeAction>(MODEL, {
  reduce: (state, action) => reduceOpen(state, action, SETUP_COUNT),
  after: openAfter,
});

/**
 * The reducer for the shell's actions and opening a setup.
 *
 * @param state The page state.
 * @param action The action.
 * @return The state after it.
 */
export function reduce(state: RuntimeState, action: ShellAction<RuntimeFace, RuntimeChange> | RuntimeAction): RuntimeState {
  return shellReduce(state, action);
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
export function startState(doc: Doc<RuntimeFace>, toast: Toast<RuntimeChange> | null): RuntimeState {
  return { ...startShell<RuntimeFace, RuntimeChange, Toast<RuntimeChange>>(doc, toast), page: FIRST_PAGE, ...startOpen(doc.face) };
}
