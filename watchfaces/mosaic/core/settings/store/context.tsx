/**
 * Puts mosaic's store on the page: the shell's store with the Doc, the undo list, the save, and the plugin
 * catalogue, and beside it the face and the page it draws and the watch's shape.
 */

import { createContext } from 'preact';
import type { ComponentChildren } from 'preact';
import { useContext, useMemo } from 'preact/hooks';
import type { PanelCatalogue, SlotAssignment } from '../../../paf/ts/readings/plugin-panels';
import type { ModuleData } from '../data';
import type { FaceSetup } from '../face';
import type { Host } from '../../../paf/plugins/settings/app/host/host';
import { panelsFor } from '../layout/watch';
import type { Page } from '../../../paf/plugins/settings/app/rows/page';
import { shapeOf } from '../model/shape';
import type { WatchShape } from '../model/shape';
import { mosaicModel } from '../mosaic/model';
import { ShellProvider, useFace, useShell } from '../../../paf/plugins/settings/app/context';
import type { ShellChange } from '../../../paf/plugins/settings/app/store/doc';
import type { Settings, Written } from '../../../paf/plugins/settings/app/types';
import type { BackupModel } from '../../../paf/plugins/settings/app/backup/backup';
import type { Change, MosaicDoc, MosaicFace } from './doc';
import { makeReducer, startState } from './store';
import type { Action, PageAction, State, Toast } from './store';

export interface Store {
  face: FaceSetup;
  page: Page;
  host: Host;
  platform: string;
  /** The watch the page draws, square or round. */
  shape: WatchShape;
  /** The face's panels the watch can show. */
  offered: ModuleData[];
  state: State;
  /** Mosaic's part of the Doc as it stands. */
  doc: MosaicFace;
  /** The settings rows' half of the Doc as it stands. */
  settings: Settings;
  dispatch: (action: Action) => void;
  /** Makes one change, a settings row's or mosaic's, as one undo step. */
  change: (change: Change | ShellChange) => void;
  /** Makes a change to mosaic's part that takes no undo step, such as the pin. */
  set: (update: (face: MosaicFace) => MosaicFace) => void;
  /** What the Doc writes, worked out once per change, which the readings counter reads. */
  written: Written;
  /** Where the last save the phone took put each reading, which the next save hands out from. */
  assignment: SlotAssignment;
  catalogue: PanelCatalogue;
  /** Reads one plugin afresh and keeps the catalogue it hands back. */
  readPlugin: (uuid: string) => Promise<void>;
  /** The backup's groups and how a backup is read. */
  backup: BackupModel<MosaicFace>;
  /** Sends a save that failed straight away rather than waiting for the next try. */
  retry: () => void;
  /**
   * Sends the Doc as it stands in this call, changes not yet drawn included, for a page about to go or a box
   * the wearer just finished. Does nothing when that Doc is already sent.
   */
  saveNow: () => void;
}

const StoreContext = createContext<Store | null>(null);

/**
 * The store, from anywhere under the provider.
 *
 * @return The store.
 */
export function useStore(): Store {
  const store = useContext(StoreContext);

  if (!store) {
    throw new Error('useStore outside the StoreProvider');
  }

  return store;
}

interface Props {
  face: FaceSetup;
  page: Page;
  host: Host;
  platform: string;
  doc: MosaicDoc;
  /** The line the page opens with, or null for none. */
  toast?: Toast | null;
  /** True when the host cannot keep a save, so the bar says so from the first paint. */
  notKept?: boolean;
  /** Where the watch reads each placed Plugin panel from, as the phone keeps it. */
  assignment: SlotAssignment;
  catalogue: PanelCatalogue;
  children: ComponentChildren;
}

/**
 * Puts the store on the page for everything under it.
 *
 * @param props The face, the page, the host, the watch, the Doc, its opening line, the last handout, the catalogue, and what it holds.
 * @return The provider.
 */
export function StoreProvider({ face, page, host, platform, doc, toast = null, notKept = false, assignment, catalogue, children }: Props) {
  const model = useMemo(() => mosaicModel(face), [face]);
  const reduce = useMemo(() => makeReducer(face), [face]);

  return (
    <ShellProvider model={model} reduce={reduce} start={() => startState(doc, toast)} host={host} platform={platform} page={page} notKept={notKept} assignment={assignment} catalogue={catalogue}>
      <MosaicStore face={face} page={page} backup={model.backup}>
        {children}
      </MosaicStore>
    </ShellProvider>
  );
}

interface MosaicProps {
  face: FaceSetup;
  page: Page;
  backup: BackupModel<MosaicFace>;
  children: ComponentChildren;
}

/** Mosaic's half of the store, laid over the shell's. */
function MosaicStore({ face, page, backup, children }: MosaicProps) {
  const shell = useShell<MosaicFace, Change, State, PageAction>();
  const { face: doc, change, set } = useFace<MosaicFace, Change>();
  const shape = useMemo(() => shapeOf(face, shell.platform), [face, shell.platform]);
  // the panels this watch can show, which the palette, the picker, and the Look page offer. a layout saved on
  // the other watch still names its panels by the face's full list
  const offered = useMemo(() => panelsFor(face.data.modules, shell.platform), [face, shell.platform]);
  const store: Store = {
    face,
    page,
    host: shell.host,
    platform: shell.platform,
    shape,
    offered,
    state: shell.state,
    doc,
    settings: shell.settings,
    dispatch: shell.dispatch,
    change,
    set,
    written: shell.written,
    assignment: shell.assignment,
    catalogue: shell.catalogue,
    readPlugin: shell.readPlugin,
    backup,
    retry: shell.retry,
    saveNow: shell.saveNow,
  };

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}
