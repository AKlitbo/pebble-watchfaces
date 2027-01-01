/**
 * Runtime's settings app as one face of the settings plugin: its name, its model with its backup, and the
 * page state and reducer the shell's store runs.
 *
 * The page state and the reducer are the settings plugin's setups page, over Runtime's five setups. Opening a
 * setup is page state, so it takes no undo step and sends the watch nothing, and an undo or a redo opens the
 * setup it changed.
 */

import { displayName, uuid } from '../../pebble.appinfo.json';
import type { BackupModel } from '../../paf/plugins/settings/app/backup/backup';
import { setupsPage } from '../../paf/plugins/settings/app/plugins/setups-page';
import type { SetupsPageAction, SetupsPageState } from '../../paf/plugins/settings/app/plugins/setups-page';
import type { FaceModel } from '../../paf/plugins/settings/app/app.models';
import { RUNTIME_BACKUP } from './services/backup';
import { SETUP_COUNT } from './services/codec';
import type { RuntimeChange, RuntimeFace } from './models/doc.models';
import { runtimeModel } from './services/runtime-model';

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

/**
 * The page state: the shell's, the setup open on the Build and Look pages, and the plugin pages' (the panel the
 * plugin editor has open, the slot a new panel goes in, and the Plugins tab's own). A spot is a slot of the open
 * setup.
 */
export type RuntimeState = SetupsPageState<RuntimeFace, RuntimeChange, PickAt>;

/** The page's own actions beside the shell's, the plugin pages' among them. */
export type RuntimeAction = SetupsPageAction<PickAt>;

/** Runtime's model with its backup. */
export const MODEL: FaceModel<RuntimeFace, RuntimeChange> & { backup: BackupModel<RuntimeFace> } = { ...runtimeModel(), backup: RUNTIME_BACKUP };

/**
 * The page the app opens on, which the frame's `opensOn` names too, so opening adds no history entry. A wearer
 * picks the desktop and its look first, then fills the slots on Build.
 */
export const FIRST_PAGE = 'look';

/** The setups page's reducer and opening state, over the five setups and opening on Look. */
const page = setupsPage<RuntimeFace, RuntimeChange, PickAt>(MODEL, { count: SETUP_COUNT, opensOn: FIRST_PAGE });

/** The reducer for the shell's actions, the open setup's, and the plugin pages'. */
export const reduce = page.reduce;

/** The state the page opens on, on the Day setup and the Look page. */
export const startState = page.start;
