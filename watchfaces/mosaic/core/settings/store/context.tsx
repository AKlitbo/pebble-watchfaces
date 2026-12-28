/**
 * Puts the store on the page: the reducer, the face and the page it draws, the host, the plugin
 * catalogue, and the save that runs after every change.
 */

import { createContext } from 'preact';
import type { ComponentChildren } from 'preact';
import { useContext, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { PanelCatalogue, SlotAssignment } from '../../../paf/ts/readings/plugin-panels';
import type { ModuleData } from '../data';
import type { FaceSetup } from '../face';
import type { Host } from '../host';
import { panelsFor } from '../layout/watch';
import type { Page } from '../model/page';
import { shapeOf } from '../model/shape';
import type { WatchShape } from '../model/shape';
import { writeValues } from './codec';
import type { Written } from './codec';
import type { Change, PinChange, Doc } from './doc';
import { carryHandout, importHandout, startHandouts, stepHandout } from './handouts';
import type { SentHandout } from './handouts';
import { createSaver } from './save';
import { makeReducer, startState, toastLasts } from './store';
import type { Action, State, Toast } from './store';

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
  doc: Doc;
  dispatch: (action: Action) => void;
  change: (change: Change | PinChange) => void;
  /** What the Doc writes, worked out once per change, which the readings counter reads. */
  written: Written;
  /** Where the last save the phone took put each reading, which the next save hands out from. */
  assignment: SlotAssignment;
  catalogue: PanelCatalogue;
  /** Reads one plugin afresh and keeps the catalogue it hands back. */
  readPlugin: (uuid: string) => Promise<void>;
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
 * The store's saveNow, or one that does nothing outside the provider, for a part that also draws on its own.
 *
 * @return What sends the Doc at once.
 */
export function useSaveNow(): () => void {
  const store = useContext(StoreContext);

  return store ? store.saveNow : () => undefined;
}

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
  doc: Doc;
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
export function StoreProvider({ face, page, host, platform, doc: first, toast = null, notKept = false, assignment, catalogue: firstCatalogue, children }: Props) {
  const reduce = useMemo(() => makeReducer(face), [face]);
  // the state runs ahead of the drawing, so a page about to go saves a change made in the same moment. a
  // hidden page never draws again, and the save that follows a draw would never go
  const latest = useRef<State | null>(null);
  const reduceNow = useRef(reduce);
  const [, redraw] = useState(0);

  reduceNow.current = reduce;
  latest.current = latest.current || { ...startState(first, toast), saveState: notKept ? 'offline' : 'saved' };

  const [dispatch] = useState(() => (action: Action) => {
    const before = latest.current as State;
    const after = reduceNow.current(before, action);

    if (after !== before) {
      latest.current = after;
      redraw((count) => count + 1);
    }
  });
  const state = latest.current;
  const [catalogue, setCatalogue] = useState(firstCatalogue);
  const doc = state.history.now;
  const shape = useMemo(() => shapeOf(face, platform), [face, platform]);
  // the panels this watch can show, which the palette, the picker, and the Look page offer. a layout saved on
  // the other watch still names its panels by the face's full list
  const offered = useMemo(() => panelsFor(face.data.modules, platform), [face, platform]);
  // each save hands the readings out from where the last save the phone took put them, so a reading keeps
  // its slots. the values sent are tied to the handout behind them, which carries forward once they land.
  // handouts.ts keeps it right across a backup import
  const handouts = useRef(startHandouts(assignment));
  const sentWith = useRef(new WeakMap<object, SentHandout>());
  const written = useMemo(() => writeValues(face, doc, handouts.current.now), [face, doc]);
  const saver = useMemo(
    () =>
      createSaver({
        save: (values) =>
          host.saveSettings(values).then((answer) => {
            const sent = sentWith.current.get(values);

            if (sent && !(answer && answer.error)) {
              carryHandout(handouts.current, sent);
            }

            return answer;
          }),
        onState: (saveState) => dispatch({ type: 'saveState', state: saveState }),
      }),
    [host],
  );
  // the Doc just read is what the phone already keeps, so it is never sent. every later Doc is, an undo back
  // to the opening one included, so the phone never keeps a change the page dropped
  const sentDoc = useRef(first);
  const send = (next: Doc, values: Written, now: boolean) => {
    sentDoc.current = next;

    if (values.assignment) {
      sentWith.current.set(values.values, { handout: values.assignment, generation: handouts.current.generation });
    }

    saver.change(values.values, now);

    if (values.refused) {
      dispatch({ type: 'saveState', state: 'refused' });
    }
  };
  const saveNow = () => {
    const now = (latest.current as State).history.now;

    if (now === sentDoc.current) {
      saver.flush(true);
      return;
    }

    send(now, now === doc ? written : writeValues(face, now, handouts.current.now), true);
  };

  useEffect(() => {
    // a Doc saveNow already sent goes no second time
    if (doc !== sentDoc.current) {
      send(doc, written, false);
    }
  }, [doc]);

  // a page going away sends what it has in this same call, a save that failed included, rather than after
  // the next draw or the retry wait. the phone's web view can hide the page without unloading it, so going
  // out of view counts as well
  const saveNowLatest = useRef(saveNow);

  saveNowLatest.current = saveNow;

  useEffect(() => {
    const flush = () => saveNowLatest.current();
    const hidden = () => {
      if (document.visibilityState === 'hidden') {
        saveNowLatest.current();
      }
    };

    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', hidden);

    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, [saver]);

  useEffect(() => {
    const lasts = toastLasts(state.toast);

    if (lasts === null) {
      return undefined;
    }

    const timer = setTimeout(() => dispatch({ type: 'toast', text: null }), lasts);

    return () => clearTimeout(timer);
  }, [state.toast]);

  const store: Store = {
    face,
    page,
    host,
    platform,
    shape,
    offered,
    state,
    doc,
    dispatch: (action) => {
      const { past, now, future } = (latest.current as State).history;

      // a backup's panel ids can name other panels on this phone, so the handout swaps as an import with
      // layouts goes in, and again as an undo or redo steps back across one
      if (action.type === 'importBackup' && action.layouts) {
        importHandout(handouts.current, now, action.doc);
      } else if (action.type === 'undo') {
        stepHandout(handouts.current, now, past[past.length - 1]);
      } else if (action.type === 'redo') {
        stepHandout(handouts.current, now, future[0]);
      }

      dispatch(action);
    },
    change: (change) => dispatch({ type: 'change', change }),
    written,
    assignment: handouts.current.now,
    catalogue,
    readPlugin: (uuid) => host.readPlugin(uuid).then(setCatalogue),
    retry: () => saver.flush(),
    saveNow,
  };

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}
