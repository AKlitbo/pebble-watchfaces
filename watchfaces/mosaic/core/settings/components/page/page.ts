/**
 * The pages' logic: which page is on top, an entry in the browser's history for each step down from the
 * builder, so the phone's own back closes the top one as the back arrow does, where the focus goes as
 * pages come and go, and a check before the plugin editor closes, so a draft that cannot be kept yet holds
 * it open.
 */

import { useEffect, useRef } from 'preact/hooks';
import type { RefObject } from 'preact';
import type { Action, PageName, State } from '../../store/store';
import { openSheets } from '../sheet/sheet-stack';

/**
 * Whether the top page may close now, keeping what it holds on the way. One that may not says why itself and
 * stays open. Either way the closing is left to the back.
 */
export type LeaveCheck = () => boolean;

/** The page on top of the builder: one of the bar's pages, the plugin editor, or null for the builder. */
export type PageTop = Exclude<PageName, null> | 'editor' | null;

/**
 * The page on top. The plugin editor covers the page it opened over.
 *
 * @param page The page open over the builder.
 * @param editing Whether the plugin editor is open.
 * @return The page on top, or null for the builder.
 */
export function pageTop(page: PageName, editing: boolean): PageTop {
  return editing ? 'editor' : page;
}

/**
 * How many pages are open over the builder. Every page on the bottom bar is one step, so a tab tap from one
 * page to another stays at the same depth. The plugin editor is a page over the Plugins & Complications page
 * when it opened from there. Opened from the builder it stands in the page's place, so back goes straight to
 * the builder.
 *
 * @param page Whether a page is open.
 * @param editing Whether the plugin editor is open.
 * @param fromArea Whether the editor opened from its page rather than the builder.
 * @return How many backs it takes to reach the builder.
 */
export function pageDepth(page: boolean, editing: boolean, fromArea: boolean): number {
  if (!page) {
    return 0;
  }

  return editing && fromArea ? 2 : 1;
}

/**
 * What a tap on a tab of the bottom bar does. A sheet or a placed panel's sheet closes first. The plugin
 * editor closes, so Plugins lands on its list, and any other tab opens its page in the editor's place. A tap
 * on the tab already showing does nothing. The editor's leave check runs before any of this, in the app.
 *
 * @param state Where the wearer is.
 * @param to The tab's page, or null for Build.
 * @return The actions to send, in order.
 */
export function tabActions(state: Pick<State, 'page' | 'editing' | 'editFrom' | 'sheet' | 'selected'>, to: PageName): Action[] {
  const actions: Action[] = [];

  if (state.sheet) {
    actions.push({ type: 'sheet', sheet: null });
  }

  if (state.selected) {
    actions.push({ type: 'select', id: null });
  }

  if (state.editing !== null && to === 'plugins') {
    actions.push({ type: 'edit', id: null });

    // the editor from the builder closes back to it, so the Plugins page has to open after it
    if (state.editFrom === 'builder') {
      actions.push({ type: 'page', page: 'plugins' });
    }
  } else if (state.editing !== null || state.page !== to) {
    actions.push({ type: 'page', page: to });
  }

  return actions;
}

/**
 * The pages kept on the page once opened. Each holds its own scroll while it is hidden, so going back to it
 * lands where it was. The editor is left out, since it holds a draft of one panel and starts afresh each time.
 *
 * @param kept The pages kept so far.
 * @param top The page on top now.
 * @return The pages kept, with the top one added.
 */
export function keptPages(kept: PageName[], top: PageTop): PageName[] {
  if (top === null || top === 'editor' || kept.includes(top)) {
    return kept;
  }

  return [...kept, top];
}

/**
 * Moves the focus to the new top page's title as pages come and go, so a screen reader starts there. A tab's
 * page has no title of its own, so the page itself takes it. Back on the builder the focus is left where it
 * falls. It never scrolls to do it, so the builder and each page stay where they were.
 *
 * @param top The page on top.
 */
export function usePageFocus(top: PageTop): void {
  useEffect(() => {
    if (top !== null) {
      (document.getElementById('page-title-' + top) || document.getElementById('page-' + top))?.focus({ preventScroll: true });
    }
  }, [top]);
}

/**
 * When this load of the page began, which tags its own history entries. A reload keeps the entries the last
 * load pushed while its count starts again at the builder.
 */
const LOAD = Date.now();

/**
 * How deep a history entry is. An entry another load pushed counts as the builder, since its pages went with
 * that load. Read as its own depth, a reload's first sheet would push an entry as deep as the one under it, and
 * the back that should close the sheet would land on a depth already counted.
 */
function depthOf(state: unknown): number {
  const entry = state as { mosaicPage?: unknown; mosaicLoad?: unknown } | null;

  return entry && entry.mosaicLoad === LOAD && typeof entry.mosaicPage === 'number' ? entry.mosaicPage : 0;
}

/**
 * Keeps the browser's history in step with the pages open. Each step deeper adds an entry that carries how
 * many deep it is, and the phone's back or the back arrow takes the top one off and closes it, unless the
 * leave check holds it open, in which case the entry goes back on. A sheet counts as one more, so the phone's
 * back closes a sheet before the page under it. A tab tap from one page to another stays at the same depth,
 * so it adds nothing. One closed from inside takes its entry off too, and the back that causes lands at a
 * depth already counted, so it closes nothing more. A back that closes a sheet into another, as an import's
 * back into the Layouts sheet, leaves the depth where it was, so the entry it took goes back on.
 *
 * The sheets are counted as the effect runs rather than at the draw. The draw a back's close causes still
 * counts the sheet going away, so a depth taken from it would push an entry and take it straight off again,
 * and a quick second back could land in between.
 *
 * @param pages How many pages are open, leaving out the sheets.
 * @param closeTop Closes the top one.
 * @param leave The check for the top one, or null when nothing holds it.
 * @return The back arrow's action.
 */
export function usePageHistory(pages: number, closeTop: () => void, leave: RefObject<LeaveCheck | null>): () => void {
  const pushed = useRef(0);
  // the back arrow checks before it goes back, so the back it causes is not checked a second time
  const checked = useRef(false);
  const live = useRef(closeTop);

  live.current = closeTop;

  // the builder under a page never moves, so the browser putting back an old scroll on a back would only jump it
  useEffect(() => {
    history.scrollRestoration = 'manual';
  }, []);

  // this runs after every draw rather than on a change of depth, since a back that closes one sheet into
  // another takes an entry and leaves the depth the same. it only compares, so a draw that changes nothing
  // touches nothing
  useEffect(() => {
    const depth = pages + (openSheets() > 0 ? 1 : 0);

    while (pushed.current < depth) {
      pushed.current += 1;
      history.pushState({ mosaicPage: pushed.current, mosaicLoad: LOAD }, '');
    }

    if (pushed.current > depth) {
      const extra = pushed.current - depth;

      pushed.current = depth;
      history.go(-extra);
    }
  });

  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const at = depthOf(event.state);
      const ownBack = at >= pushed.current;
      const arrow = checked.current;

      checked.current = false;

      if (ownBack) {
        return;
      }

      if (!arrow && leave.current && !leave.current()) {
        history.pushState({ mosaicPage: pushed.current, mosaicLoad: LOAD }, '');
        return;
      }

      pushed.current = at;
      live.current();
    };

    window.addEventListener('popstate', onPop);

    return () => window.removeEventListener('popstate', onPop);
  }, [leave]);

  return () => {
    if (leave.current && !leave.current()) {
      return;
    }

    checked.current = true;
    history.back();
  };
}
