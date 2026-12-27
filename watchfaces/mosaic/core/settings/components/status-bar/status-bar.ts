/** What the top bar shows: the layout being edited and its jobs, whether undo and redo have anything, and how the save stands. */

import { layoutName } from '../../store/doc';
import type { Doc } from '../../store/doc';
import type { AwayWords } from '../../host';
import type { SaveState } from '../../store/save';
import type { State } from '../../store/store';
import { useStore } from '../../store/context';

/**
 * The short tags for the jobs a layout does, in the order the watch steps through them.
 *
 * @param doc The Doc.
 * @param index The layout.
 * @return The tags, empty for a spare layout.
 */
export function roleTags(doc: Doc, index: number): string[] {
  const tags: string[] = [];

  if (doc.day === index) {
    tags.push('Day');
  }

  if (doc.night === index) {
    tags.push('Night');
  }

  if (doc.quiet === index) {
    tags.push('Quiet');
  }

  return tags;
}

/**
 * The layout pill's words: the layout's name, and its jobs after it, such as `Workday` and `Day, Night`.
 *
 * @param doc The Doc.
 * @param index The open layout.
 * @return The name, and the jobs joined, empty for a spare layout.
 */
export function pillLabel(doc: Doc, index: number): { name: string; roles: string } {
  return { name: layoutName(doc, index), roles: roleTags(doc, index).join(', ') };
}

/** How the save reads in the bar. */
export type SaveTone = 'ok' | 'busy' | 'warning' | 'danger';

/**
 * The words for how the save stands. A save the readings budget refused shows over everything else,
 * since the watch keeps its last layouts until the wearer makes room.
 *
 * A host with no phone behind it, such as the browser's, says where a save went and why one failed in its
 * own words, since there is no watch to be synced with or out of reach of.
 *
 * @param state The saver's state.
 * @param refused Why the layouts were left out, or null.
 * @param away The host's own words, or undefined on the phone.
 * @return The words, a mark drawn after them that a screen reader skips, and the tone.
 */
export function saveWords(state: SaveState, refused: string | null, away?: AwayWords): { text: string; mark: string; tone: SaveTone } {
  if (refused) {
    return { text: 'Not Saved', mark: '', tone: 'danger' };
  }

  switch (state) {
    case 'saving':
      return { text: 'Saving...', mark: '', tone: 'busy' };
    case 'offline':
      return { text: away ? away.failed : 'Offline', mark: '⟳', tone: 'warning' };
    default:
      return { text: away ? away.saved : 'Synced', mark: '✓', tone: 'ok' };
  }
}

/**
 * Whether the bar's Undo and Redo have anything to take back or put back. Both rest while the plugin editor
 * is open, since its draft is not in the history and Cancel is the way out of it. An undo there would change
 * the Doc under the draft, which Done would then save over.
 *
 * @param state The store's state.
 * @return Whether each button can be tapped.
 */
export function historyButtons(state: Pick<State, 'history' | 'editing'>): { canUndo: boolean; canRedo: boolean } {
  const editing = state.editing !== null;

  return { canUndo: !editing && state.history.past.length > 0, canRedo: !editing && state.history.future.length > 0 };
}

/**
 * The top bar: the layout pill, undo and redo, and what the save is doing.
 *
 * @return The bar's state and actions.
 */
export function useStatusBar() {
  const store = useStore();
  const { state, doc, dispatch, written } = store;

  return {
    pill: pillLabel(doc, state.open),
    sheetOpen: state.sheet === 'layouts',
    ...historyButtons(state),
    save: saveWords(state.saveState, written.refused, store.host.away),
    offline: state.saveState === 'offline',
    offlineLine: store.host.away ? store.host.away.failedLine : "Can't reach the watch. Keep editing, and the page keeps trying.",
    refused: written.refused,
    openLayouts: () => dispatch({ type: 'sheet', sheet: 'layouts' }),
    undo: () => dispatch({ type: 'undo' }),
    redo: () => dispatch({ type: 'redo' }),
    retry: () => store.retry(),
  };
}
