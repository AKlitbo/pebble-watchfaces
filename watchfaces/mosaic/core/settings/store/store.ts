/**
 * The app's one store: the Doc with its undo history, and what the page is showing, such as the open
 * layout, the selected panel, and the sheet on screen.
 *
 * The reducer here is plain, so the specs drive it without a page. context.tsx puts it on the page
 * with the save.
 */

import type { FaceSetup } from '../face';
import { applyChange } from './doc';
import type { Change, PinChange, Doc } from './doc';
import { push, redo, startHistory, undo } from './history';
import type { History } from './history';
import { pinCopy } from './handouts';
import type { SaveState } from './save';
import type { SizeKey } from '../../pkjs/types';
import type { PanelDef } from '../../../paf/ts/readings/plugin-panels';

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

/** The line along the foot, whether its Undo shows, and a button of its own for a line that offers one. */
export interface Toast {
  text: string;
  undo: boolean;
  /** A button beside the line, such as the opening Bring Back, and the change it makes. */
  action?: { label: string; change: Change };
  /**
   * Stays up until the wearer closes it, taps its button, changes a colour, or makes a change that takes something
   * away, for a line whose button is the only way back. A refused change and a header or border switch leave it up,
   * and so does an undo that leaves the colours alone. An undo of the change that took it down brings it back.
   */
  stays?: boolean;
  /** The staying toast a plain line covers, which comes back once the line goes by itself. */
  under?: Toast;
  /**
   * The complication variation a delete took while the plugin editor stayed open on the next one. Its Undo works
   * with the editor open, since the editor's draft is not in the history, and opens the editor on it again.
   */
  editorUndo?: string;
}

/** How long a toast stays up. */
export const TOAST_MS = 4000;

/**
 * How long a toast stays up before it goes by itself.
 *
 * @param toast The toast, or null for none.
 * @return The wait in ms, or null for no toast or one that stays until the wearer acts on it.
 */
export function toastLasts(toast: Toast | null): number | null {
  return toast && !toast.stays ? TOAST_MS : null;
}

/** Whether a staying toast is still up after a step from one Doc to the next, which it is until the colours change. */
function staysUp(toast: Toast | null, before: Doc, after: Doc): boolean {
  return Boolean(toast && toast.stays) && before.colors === after.colors;
}

/** A staying toast a change took down, and the Doc that change made, so stepping off that Doc brings the toast back. */
export interface Parked {
  after: Doc;
  toast: Toast;
}

/** What is parked once a change or an import goes in: the staying toast it took down, or what was parked already. */
function parkedAfter(state: State, history: History<Doc>, toast: Toast | null): Parked | null {
  return state.toast && state.toast.stays && toast !== state.toast ? { after: history.now, toast: state.toast } : state.parked;
}

/**
 * A line over a staying toast holds it underneath, so a step on the Doc sees the staying toast, as if the line had
 * already gone. A move then keeps it up and a removal parks it, rather than the line taking it away.
 */
function seen(state: State, action: Action): State {
  const steps = action.type === 'undo' || action.type === 'redo' || action.type === 'importBackup' || (action.type === 'change' && action.change.type !== 'pin');

  return steps && state.toast && state.toast.under ? { ...state, toast: state.toast.under } : state;
}

/** The parked toast on a history whose Docs the pin swapped one for one, its Doc swapped for the same step. */
function parkedOn(before: History<Doc>, after: History<Doc>, parked: Parked | null): Parked | null {
  const steps = (history: History<Doc>) => [...history.past, history.now, ...history.future];
  const doc = parked ? steps(after)[steps(before).indexOf(parked.after)] : undefined;

  return parked && doc ? { ...parked, after: doc } : null;
}

/**
 * The layout an undo or a redo opens: the open one when the step changes it or changes no layout at all,
 * and otherwise the first layout it does change. A step that lands on a layout out of view would look like it
 * did nothing.
 *
 * @param before The Doc before the step.
 * @param after The Doc after it.
 * @param open The layout open now.
 * @return The layout to open.
 */
export function stepLayout(before: Doc, after: Doc, open: number): number {
  if (before.layouts[open] !== after.layouts[open]) {
    return open;
  }

  const changed = after.layouts.findIndex((layout, index) => layout !== before.layouts[index]);

  return changed < 0 ? open : changed;
}

/** The state after an undo or a redo, opened on the layout the step changed, with no panel selected on a switch. */
function onStep(state: State, before: Doc, after: Doc): Pick<State, 'open' | 'selected'> {
  const open = stepLayout(before, after, state.open);

  return { open, selected: open === state.open ? state.selected : null };
}

/** Which tab the Plugins & Complications page shows. */
export type AreaTab = 'complications' | 'plugins';

export interface State {
  history: History<Doc>;
  /** The layout being edited. */
  open: number;
  /** The placed panel whose editor shows, by its block id. */
  selected: string | null;
  /** The panel a tapped tile just put on the watch, by its block id, which rings once where it landed, or null. */
  landed: string | null;
  /** The Plugin panel open in the panel editor, by its library id. The editor opens inside its page. */
  editing: string | null;
  /** The page open over the main one. */
  page: PageName;
  /**
   * Where the plugin editor was opened from: the Plugins & Complications page, or the builder, which opens
   * the page straight into the editor. Back from the editor goes to whichever it was.
   */
  editFrom: 'area' | 'builder';
  /** The open slot a new plugin panel was started from, which its Save & Place fills, or null for none. */
  editAt: { row: number; col: number } | null;
  sheet: SheetName;
  /** The sheet closing the open one goes back to, such as the Layouts sheet under its Import, or null for none. */
  sheetBack: SheetName;
  /** The spot the picker sheet fills, while it is open. */
  pickAt: PickAt | null;
  /** The text an export sheet shows. */
  exportText: string;
  /** The line along the foot, or null for none. */
  toast: Toast | null;
  /** A staying toast a change took down, kept for this visit only, so undoing that change brings it back. */
  parked: Parked | null;
  saveState: SaveState;
  /** The size tab the palette shows, and the chip each size has picked. */
  palette: { size: SizeKey | null; chosen: Partial<Record<SizeKey, string>> };
  areaTab: AreaTab;
  /**
   * The plugin panel card that wears a tint after its editor closes, so the wearer sees which one they edited. It
   * goes as the page closes or the editor opens again, so the tint never greets a later visit.
   */
  focusPanel: string | null;
  /**
   * The header each library panel had before its header went off on this visit, by its library id, so
   * Header On brings that one back. It lives here rather than in the Doc, so it never saves.
   */
  headerBefore: Record<string, PanelDef['header']>;
}

export type Action =
  | { type: 'change'; change: Change | PinChange }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'open'; layout: number }
  | { type: 'select'; id: string | null }
  | { type: 'edit'; id: string | null; /** For a new plugin panel, the open slot it was started from. */ at?: { row: number; col: number } }
  | { type: 'page'; page: PageName }
  | { type: 'sheet'; sheet: SheetName; exportText?: string; back?: SheetName }
  /** Opens the picker on a spot, or closes it. back closes a swap's picker onto the sheet of the panel it was swapping. */
  | { type: 'pick'; at: PickAt | null; back?: boolean }
  | { type: 'toast'; text: string | null }
  | { type: 'saveState'; state: SaveState }
  | { type: 'palette'; size?: SizeKey; chip?: string }
  | { type: 'areaTab'; tab: AreaTab; focus?: string }
  /** A backup's picked groups going in as one undo step, with the toast's line. */
  | { type: 'importBackup'; doc: Doc; note: string; /** Whether the backup brought its own layouts, which start a fresh readings handout. */ layouts: boolean };

/**
 * The state a page opens on.
 *
 * @param doc The Doc the page read.
 * @param toast The line the page opens with, such as what reading an older Look string left off, or null.
 * @return The state, on the day layout with nothing open.
 */
export function startState(doc: Doc, toast: Toast | null = null): State {
  return { history: startHistory(doc), open: doc.day, selected: null, landed: null, editing: null, page: null, editFrom: 'area', editAt: null, sheet: null, sheetBack: null, pickAt: null, exportText: '', toast, parked: null, saveState: 'saved', palette: { size: null, chosen: {} }, areaTab: 'complications', focusPanel: null, headerBefore: {} };
}

/**
 * The header a library panel's Header On gives it: the one it has, or the one it had before it went off on
 * this visit, or for a panel with nothing kept, the field for a complication and the name for the rest.
 *
 * @param state The state, for the headers before.
 * @param panel The library panel.
 * @return The header to save.
 */
export function headerBack(state: Pick<State, 'headerBefore'>, panel: PanelDef): PanelDef['header'] {
  if (panel.header !== 'off') {
    return panel.header;
  }

  // with nothing kept, as after a reload, a panel gets the header a new one of its kind starts with
  return (panel.id && state.headerBefore[panel.id]) || (panel.complication !== undefined ? 'field' : 'name');
}

/**
 * The header map with a panel's header kept, when a change turns a header that was on off. The plugin
 * editor's save counts as well as the look toggles, so Header On after either brings back the same header.
 */
function keptHeader(state: State, change: Change): Record<string, PanelDef['header']> {
  const id = change.type === 'savePanel' ? change.panel.id : change.type === 'panelLook' ? change.id : undefined;
  const header = change.type === 'savePanel' ? change.panel.header : change.type === 'panelLook' ? change.look.header : undefined;

  if (!id || header !== 'off') {
    return state.headerBefore;
  }

  const before = state.history.now.library.find((panel) => panel.id === id);

  return before && before.header !== 'off' ? { ...state.headerBefore, [id]: before.header } : state.headerBefore;
}

/**
 * The changes whose toast offers Undo. A colour change only has a toast when it resets a channel, and a resize
 * only when it moves a plugin panel to another size. An add only has one when it brings its own line, as a Place
 * on the Plugins page does.
 */
const OFFERS_UNDO = ['swap', 'remove', 'start', 'clear', 'reset', 'deletePanel', 'appearance', 'importLayout', 'colours', 'flag', 'bringBack', 'library', 'resize', 'savePlace', 'add'];

/** The changes whose own line and Undo take the place of the opening Bring Back, the ones that take something away. */
const GIVES_WAY = ['swap', 'remove', 'start', 'clear', 'deletePanel', 'importLayout', 'colours', 'library'];

/**
 * Makes the reducer for one face.
 *
 * @param face The face, for its grid rules.
 * @return The reducer.
 */
export function makeReducer(face: FaceSetup): (state: State, action: Action) => State {
  return (state: State, action: Action) => settle(reduce(seen(state, action), action));

  function reduce(state: State, action: Action): State {
    switch (action.type) {
      case 'change': {
        if (action.change.type === 'pin') {
          const history = pinned(state.history, action.change.on);

          return { ...state, history, landed: null, parked: parkedOn(state.history, history, state.parked) };
        }

        const outcome = applyChange(face, state.history.now, action.change);
        const history = push(state.history, outcome.doc);
        const changed = history !== state.history;
        // a later change clears the toast, so its Undo never takes back a change other than the one it names. the
        // opening Bring Back stays until the colours change or a change that went in takes something away, so a
        // moved panel, a refused drop, or a header switch still leaves the way back. the status bar's Undo still
        // takes a switch back while its line is hidden. a change that takes it down parks it, for its undo to bring back
        const kept = staysUp(state.toast, state.history.now, history.now) && !(changed && outcome.note && GIVES_WAY.includes(action.change.type));
        const made = outcome.note ? { text: outcome.note, undo: changed && OFFERS_UNDO.includes(action.change.type) } : null;
        // a variation deleted from the editor leaves it open on the next one, so its Undo has to work in there. a
        // panel deleted from its own editor closes it, so its line is an ordinary one
        const stays = state.editing !== null && action.change.type === 'deletePanel' && state.editing !== action.change.id;
        const fresh = made && changed && stays ? { ...made, editorUndo: (action.change as { id: string }).id } : made;
        const toast = kept ? state.toast : fresh || (changed ? null : state.toast);
        // only a tile tapped on Build rings where it lands, since the watch is out of view under a page. every
        // other change lets the last ring go, so the panel never rings again when it is drawn anew
        const landed = action.change.type === 'add' && state.page === null ? outcome.placed || null : null;
        const next: State = { ...state, history, toast, landed, parked: changed ? parkedAfter(state, history, toast) : state.parked, headerBefore: changed ? keptHeader(state, action.change) : state.headerBefore };

        // a panel that is gone takes its editor with it
        if (action.change.type === 'remove' && state.selected === action.change.id) {
          next.selected = null;
        }

        if (action.change.type === 'deletePanel' && state.editing === action.change.id) {
          next.editing = null;
        }

        return next;
      }

      // the import's Doc is worked out in backup.ts, so it lands here whole, and its toast offers Undo. a Look import
      // always brings its own colours, so only a Settings import leaves the opening Bring Back up. one with layouts
      // takes them away, so it gives way as a single layout's import does
      case 'importBackup': {
        const history = push(state.history, action.doc);

        if (history === state.history) {
          return state;
        }

        const toast = !action.layouts && staysUp(state.toast, state.history.now, history.now) ? state.toast : { text: action.note, undo: true };

        return { ...state, history, selected: null, landed: null, editing: null, toast, parked: parkedAfter(state, history, toast) };
      }

      // an undo off the Doc whose change took a staying toast down brings that toast back. an undo or a redo opens
      // the layout it changes
      case 'undo': {
        // the plugin editor's draft is not in the history, so Undo rests while it is open and Cancel backs out. a
        // variation deleted from the editor is the one step it takes back there, and the editor opens on it again
        const deleted = state.toast && state.toast.editorUndo;

        if (state.editing !== null && !deleted) {
          return state;
        }

        const history = undo(state.history);
        const parked = state.parked;
        const back = parked && history !== state.history && state.history.now === parked.after;
        const editing = state.editing !== null && deleted ? deleted : state.editing;

        return { ...state, history, ...onStep(state, state.history.now, history.now), editing, landed: null, toast: back ? parked.toast : staysUp(state.toast, state.history.now, history.now) ? state.toast : null };
      }

      // a redo onto that Doc takes it down again
      case 'redo': {
        if (state.editing !== null) {
          return state;
        }

        const history = redo(state.history);
        const gone = state.parked && history !== state.history && history.now === state.parked.after;

        return { ...state, history, ...onStep(state, state.history.now, history.now), landed: null, toast: !gone && staysUp(state.toast, state.history.now, history.now) ? state.toast : null };
      }

      case 'open':
        return { ...state, open: action.layout, selected: null, landed: null };
      // the plugin editor holds a draft, so picking a panel on the watch leaves it open rather than losing it
      case 'select':
        return { ...state, selected: action.id };
      // the plugin editor lives on the Plugins & Complications page, so opening it from the builder opens the page
      case 'edit':
        // an editor opened from the builder closes back to it, as its back arrow does, and the card it tinted is out of view
        if (!action.id) {
          return state.editFrom === 'builder' ? { ...state, editing: null, page: null, focusPanel: null } : { ...state, editing: null };
        }

        // an editor moving to another panel while open, as a complication's size tabs do, keeps where it was
        // opened from, since the page is already Plugins under an editor opened from the builder
        if (state.editing !== null) {
          return { ...state, editing: action.id, editAt: action.at ?? null };
        }

        // a passing line is about the page the editor opens over, such as a save that could not place its panel,
        // so it goes rather than sit over the editor's own controls. a line that stays keeps waiting for the
        // wearer. the last tint goes too, so a card edited twice tints afresh as the editor closes
        return { ...state, editing: action.id, selected: null, page: 'plugins', editFrom: state.page === 'plugins' ? 'area' : 'builder', editAt: action.at ?? null, toast: state.toast && (state.toast.stays ? state.toast : state.toast.under || null), focusPanel: null };
      // a page that closes takes its editor and its tinted card with it. Look also closes the placed panel sheet
      case 'page':
        if (action.page === 'appearance') {
          return { ...state, page: action.page, editing: null, selected: null, focusPanel: null };
        }

        return action.page === 'plugins' ? { ...state, page: action.page } : { ...state, page: action.page, editing: null, focusPanel: null };
      case 'sheet':
        return { ...state, sheet: action.sheet, sheetBack: action.back ?? null, pickAt: action.sheet === 'pick' ? state.pickAt : null, exportText: action.exportText ?? state.exportText };

      // the picker opens over the placed panel's sheet when it swaps, so that sheet closes under it. backing out
      // of a swap opens that sheet again, as closing Colours does, while a pick lands back on Build
      case 'pick': {
        if (action.at) {
          return { ...state, sheet: 'pick', sheetBack: null, pickAt: action.at, selected: null };
        }

        const swapped = action.back && state.pickAt && state.pickAt.swap ? state.pickAt.swap : null;

        return { ...state, sheet: null, sheetBack: null, pickAt: null, selected: swapped || state.selected };
      }

      // a line over a staying toast holds it, and puts it back once the line goes by itself. the staying toast's own
      // close turns it down, so an undo no longer brings it back
      case 'toast': {
        const toast = state.toast;
        const under = toast && (toast.stays ? toast : toast.under);

        if (action.text) {
          return { ...state, toast: under ? { text: action.text, undo: false, under } : { text: action.text, undo: false } };
        }

        return toast && toast.stays ? { ...state, toast: null, parked: null } : { ...state, toast: under || null };
      }

      case 'saveState':
        return { ...state, saveState: action.state };

      case 'palette': {
        const size = action.size || state.palette.size;
        const chosen = action.chip && size ? { ...state.palette.chosen, [size]: action.chip } : state.palette.chosen;

        return { ...state, palette: { size, chosen } };
      }

      // a tab opened with a card to tint tints it, and a plain tab tap lets the last tint go, since the tint has
      // already shown and a list drawn anew would play it again
      case 'areaTab':
        return { ...state, areaTab: action.tab, focusPanel: action.focus ?? null };
      default:
        return state;
    }
  }
}

/**
 * Keeping the watch in view is how the page looks, not a change to the watch, so it is no undo step.
 * Every Doc in the history takes it, so an undo never flips it back.
 *
 * @param history The history.
 * @param on Whether the watch stays in view.
 * @return The history with the pin set throughout.
 */
export function pinned(history: History<Doc>, on: boolean): History<Doc> {
  const set = (doc: Doc) => {
    const copy = { ...doc, pin: on };

    // the readings handout kept for a Doc across a backup import follows it to its copy
    pinCopy(doc, copy);

    return copy;
  };

  return { past: history.past.map(set), now: set(history.now), future: history.future.map(set) };
}

/**
 * Lets go of a selected panel or an open plugin editor whose panel is gone, as after an undo of the change that
 * added it, so the page never shows an editor for nothing.
 *
 * @param state The state after an action.
 * @return The state with nothing selected that is not there.
 */
export function settle(state: State): State {
  const doc = state.history.now;
  const selectedGone = state.selected !== null && !doc.layouts[state.open].blocks.some((block) => block.id === state.selected);
  const editingGone = state.editing !== null && !state.editing.startsWith('new:') && !doc.library.some((panel) => panel.id === state.editing);

  if (!selectedGone && !editingGone) {
    return state;
  }

  return { ...state, selected: selectedGone ? null : state.selected, editing: editingGone ? null : state.editing };
}
