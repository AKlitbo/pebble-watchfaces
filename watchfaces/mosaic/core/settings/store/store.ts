/**
 * Mosaic's half of the store: what the page is showing, such as the open layout, the selected panel, and the
 * plugin editor, beside the shell's Doc, undo history, toast, page, and sheet.
 *
 * The reducer here is plain, so the specs drive it without a page. The shell answers the Doc's steps and
 * this file adds the page's half of each. context.tsx puts it on the page with the save.
 */

import type { FaceSetup } from '../face';
import { mosaicModel } from '../mosaic/model';
import { makeShellReducer, startShell } from '../../../paf/plugins/settings/app/store/shell';
import type { ShellAction, ShellState } from '../../../paf/plugins/settings/app/store/shell';
import type { ShellChange } from '../../../paf/plugins/settings/app/store/doc';
import { editorGone, isPluginPageAction, pluginCanStep, pluginPageAfter, reducePluginPage, startPluginPage } from '../../../paf/plugins/settings/app/plugins/page-state';
import type { PluginPageAction, PluginPageState, PluginRules, PluginToast } from '../../../paf/plugins/settings/app/plugins/page-state';
import type { Change, MosaicDoc, MosaicFace } from './doc';
import type { SizeKey } from '../../pkjs/types';

/** A popup the page can show over everything. */
export type SheetName = 'layouts' | 'pick' | 'import' | 'export' | 'layout-import' | 'layout-export' | 'colours-import' | 'colours-export' | 'backup-export' | null;

/**
 * A page of its own over the builder, one per tab on the bottom bar past Build, or null for the builder.
 * Appearance is the Look tab.
 */
export type PageName = 'plugins' | 'appearance' | 'settings' | null;

/**
 * The spot the picker fills: an open spot's top left cell, or the spot of the placed panel being swapped,
 * by its block id.
 */
export interface PickAt {
  row: number;
  col: number;
  swap?: string;
}

/**
 * The line along the foot, with what a delete from the open plugin editor took. Mosaic's staying toast is the
 * opening Bring Back, which stays until the colours change or a change that takes something away goes in.
 */
export type Toast = PluginToast<Change>;

export { TOAST_MS, toastLasts } from '../../../paf/plugins/settings/app/store/shell';

/**
 * The layout an undo or a redo opens: the open one when the step changes it or changes no layout at all,
 * and otherwise the first layout it does change. A step that lands on a layout out of view would look like it
 * did nothing.
 *
 * @param before Mosaic's part before the step.
 * @param after Mosaic's part after it.
 * @param open The layout open now.
 * @return The layout to open.
 */
export function stepLayout(before: MosaicFace, after: MosaicFace, open: number): number {
  if (before.layouts[open] !== after.layouts[open]) {
    return open;
  }

  const changed = after.layouts.findIndex((layout, index) => layout !== before.layouts[index]);

  return changed < 0 ? open : changed;
}

/** The state after an undo or a redo, opened on the layout the step changed, with no panel selected on a switch. */
function onStep(state: State, before: MosaicFace, after: MosaicFace): Pick<State, 'open' | 'selected'> {
  const open = stepLayout(before, after, state.open);

  return { open, selected: open === state.open ? state.selected : null };
}

/** A spot on the grid, its top left cell. */
export interface Spot {
  row: number;
  col: number;
}

/**
 * The page state: the shell's, the plugin pages' (the panel open in the plugin editor and where it opened from,
 * the picker's spot, the Plugins & Complications tab, its tinted card, and the headers this visit turned off),
 * and mosaic's own.
 */
export interface State extends ShellState<MosaicFace, Change, Toast>, PluginPageState<Spot, PickAt> {
  /** The layout being edited. */
  open: number;
  /** The placed panel whose editor shows, by its block id. */
  selected: string | null;
  /** The panel a tapped tile just put on the watch, by its block id, which rings once where it landed, or null. */
  landed: string | null;
  /** The page open over the main one. */
  page: PageName;
  sheet: SheetName;
  sheetBack: SheetName;
  /** The size tab the palette shows, and the chip each size has picked. */
  palette: { size: SizeKey | null; chosen: Partial<Record<SizeKey, string>> };
}

/** The page's own actions, which the shell leaves to mosaic, the plugin pages' among them. */
export type PageAction =
  | { type: 'open'; layout: number }
  | { type: 'select'; id: string | null }
  | PluginPageAction<Spot, PickAt>
  | { type: 'palette'; size?: SizeKey; chip?: string };

/** Every action the store answers: the shell's, and the page's own. */
export type Action = ShellAction<MosaicFace, Change> | PageAction;

/**
 * The state a page opens on.
 *
 * @param doc The Doc the page read.
 * @param toast The line the page opens with, such as what reading an older Look string left off, or null.
 * @return The state, on the day layout with nothing open.
 */
export function startState(doc: MosaicDoc, toast: Toast | null = null): State {
  return { ...startShell<MosaicFace, Change, Toast>(doc, toast), ...startPluginPage<Spot, PickAt>(), page: null, sheet: null, sheetBack: null, open: doc.face.day, selected: null, landed: null, palette: { size: null, chosen: {} } };
}

/**
 * What the plugin pages' half of the reducer asks of mosaic's changes. The plugin editor's save counts as a
 * header change as well as the Look page's toggles, so Header On after either brings back the same header.
 */
const PLUGIN_RULES: PluginRules<MosaicFace, Change> = {
  library: (face) => face.library,
  deleted: (change: Change | ShellChange) => (change.type === 'deletePanel' ? change.id : undefined),
  header(change: Change | ShellChange) {
    const id = change.type === 'savePanel' ? change.panel.id : change.type === 'panelLook' ? change.id : undefined;
    const header = change.type === 'savePanel' ? change.panel.header : change.type === 'panelLook' ? change.look.header : undefined;

    return id && header !== undefined ? { id, header } : undefined;
  },
};

/**
 * Makes the reducer for one face.
 *
 * @param face The face, for its grid rules.
 * @return The reducer.
 */
export function makeReducer(face: FaceSetup): (state: State, action: Action) => State {
  const reduce = makeShellReducer<MosaicFace, Change, Toast, State, PageAction>(mosaicModel(face), { reduce: reducePage, canStep, after: pageAfter });

  return (state: State, action: Action) => settle(reduce(state, action));
}

/**
 * Whether an undo or a redo can run. The plugin editor's draft is not in the history, so Undo rests while it is
 * open and Cancel backs out. A variation deleted from the editor is the one step Undo takes back there.
 *
 * @param state The store's state.
 * @param step The step asked for.
 * @return True when it can run now.
 */
export function canStep(state: State, step: 'undo' | 'redo'): boolean {
  return pluginCanStep(state, step);
}

/** The page's half of each of the shell's steps, mosaic's own on top of the plugin pages'. */
function pageAfter(after: State, before: State, action: ShellAction<MosaicFace, Change>, outcome: { placed?: string } | null): State {
  const next = pluginPageAfter(after, before, action, PLUGIN_RULES);

  switch (action.type) {
    case 'change': {
      const change = action.change;
      // only a tile tapped on Build rings where it lands, since the watch is out of view under a page. every
      // other change lets the last ring go, so the panel never rings again when it is drawn anew
      const landed = change.type === 'add' && before.page === null ? (outcome && outcome.placed) || null : null;

      // a panel that is gone takes its editor with it
      return { ...next, landed, selected: change.type === 'remove' && before.selected === change.id ? null : next.selected };
    }

    // keeping the watch in view lets the last ring go, as every change does
    case 'set':
      return { ...next, landed: null };

    case 'importBackup':
      return { ...next, selected: null, landed: null };

    // an undo or a redo opens the layout it changes
    case 'undo':
    case 'redo':
      return { ...next, ...onStep(before, before.history.now.face, next.history.now.face), landed: null };

    // Look also closes the placed panel sheet
    case 'page':
      return action.page === 'appearance' ? { ...next, selected: null } : next;

    default:
      return next;
  }
}

/** The page's own actions. */
function reducePage(state: State, action: PageAction): State {
  if (isPluginPageAction<Spot, PickAt>(action)) {
    const next = reducePluginPage(state, action);

    // the editor opening from a placed panel's sheet closes the sheet. the picker opens over the placed panel's
    // sheet when it swaps, so that sheet closes under it. backing out of a swap opens that sheet again, as
    // closing Colours does, while a pick lands back on Build
    if (action.type === 'edit') {
      return action.id && state.editing === null ? { ...next, selected: null } : next;
    }

    if (action.type === 'pick') {
      const swapped = !action.at && action.back && state.pickAt && state.pickAt.swap ? state.pickAt.swap : null;

      return { ...next, selected: action.at ? null : swapped || state.selected };
    }

    return next;
  }

  switch (action.type) {
    case 'open':
      return { ...state, open: action.layout, selected: null, landed: null };
    // the plugin editor holds a draft, so picking a panel on the watch leaves it open rather than losing it
    case 'select':
      return { ...state, selected: action.id };

    case 'palette': {
      const size = action.size || state.palette.size;
      const chosen = action.chip && size ? { ...state.palette.chosen, [size]: action.chip } : state.palette.chosen;

      return { ...state, palette: { size, chosen } };
    }

    default:
      return state;
  }
}

/**
 * Keeping the watch in view is how the page looks, not a change to the watch, so it goes in through the shell's
 * set, which takes no undo step and puts it on every Doc in the history, so an undo never flips it back.
 *
 * @param on Whether the watch stays in view.
 * @return The change to mosaic's part.
 */
export function pinned(on: boolean): (face: MosaicFace) => MosaicFace {
  return (face) => ({ ...face, pin: on });
}

/**
 * Lets go of a selected panel or an open plugin editor whose panel is gone, as after an undo of the change that
 * added it, so the page never shows an editor for nothing.
 *
 * @param state The state after an action.
 * @return The state with nothing selected that is not there.
 */
export function settle(state: State): State {
  const doc = state.history.now.face;
  const selectedGone = state.selected !== null && !doc.layouts[state.open].blocks.some((block) => block.id === state.selected);
  const editingGone = editorGone(state, doc.library);

  if (!selectedGone && !editingGone) {
    return state;
  }

  return { ...state, selected: selectedGone ? null : state.selected, editing: editingGone ? null : state.editing };
}
