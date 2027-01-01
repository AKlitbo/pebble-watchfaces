/**
 * Sketchbook Horizon's settings app as one face of the settings plugin: its name, its model with its backup, and
 * the page state and reducer the shell's store runs.
 *
 * The page state is the shell's and the setup open on the Look tab. Opening a setup is page state, so it takes no
 * undo step and sends the watch nothing, and an undo or a redo opens the setup it changed. The app opens on the
 * Look tab, on the Day setup.
 */

import { displayName, uuid } from '../../pebble.appinfo.json';
import type { BackupModel } from '../../paf/plugins/settings/app/backup/backup';
import type { FaceModel } from '../../paf/plugins/settings/app/app.models';
import { openAfter, reduceOpen, startOpen } from '../../paf/plugins/settings/app/library/open-setup';
import type { OpenAction, OpenState } from '../../paf/plugins/settings/app/library/open-setup';
import type { Doc } from '../../paf/plugins/settings/app/store/doc';
import { makeShellReducer, startShell } from '../../paf/plugins/settings/app/store/shell';
import type { ShellState, Toast } from '../../paf/plugins/settings/app/store/shell';
import type { HorizonChange, HorizonFace } from './models/doc.models';
import { HORIZON_BACKUP } from './services/backup';
import { SETUP_COUNT } from './services/codec';
import { horizonModel } from './services/model';

/** The face's name, for the title bar, the page's title, and a backup. */
export const NAME: string = displayName;

/** The face's uuid, which a backup carries and a browser keeps the settings under. */
export const UUID: string = uuid;

/** The page state: the shell's, and the setup open on the Look tab. */
export type HorizonState = ShellState<HorizonFace, HorizonChange> & OpenState;

/** The page's own action beside the shell's: opening a setup. */
export type HorizonAction = OpenAction;

/** Sketchbook Horizon's model with its backup. */
export const MODEL: FaceModel<HorizonFace, HorizonChange> & { backup: BackupModel<HorizonFace> } = { ...horizonModel(), backup: HORIZON_BACKUP };

/** The page the app opens on, which the frame's `opensOn` names too, so opening adds no history entry. */
export const FIRST_PAGE = 'look';

/** The reducer for the shell's actions and the open setup's. */
export const reduce = makeShellReducer<HorizonFace, HorizonChange, Toast<HorizonChange>, HorizonState, HorizonAction>(MODEL, {
  reduce: (state, action) => reduceOpen(state, action, SETUP_COUNT),
  after: openAfter,
});

/**
 * The state the page opens on, on the Day setup and the Look tab.
 *
 * @param doc The Doc as it was read.
 * @param toast The line the page opens with, or null.
 * @return The state.
 */
export function startState(doc: Doc<HorizonFace>, toast: Toast<HorizonChange> | null): HorizonState {
  return { ...startShell<HorizonFace, HorizonChange, Toast<HorizonChange>>(doc, toast), ...startOpen(doc.face), page: FIRST_PAGE };
}
