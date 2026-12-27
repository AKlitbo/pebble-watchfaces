/**
 * The page's logic: the sections in order, how tall the top bar is for what rides under it, what a drag
 * does when it lets go, and the pages that open over the main one.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useDrag } from '../../drag';
import type { DragEnds } from '../../drag';
import { LAYOUT_SECTION, LOOK_SECTION } from '../../model/page';
import type { Section } from '../../model/page';
import { useStore } from '../../store/context';
import { closeTopSheet, openSheets, useSheetCount } from '../sheet/sheet-stack';
import { keptPages, pageDepth, pageTop, tabActions, usePageFocus, usePageHistory } from '../page/page.ts';
import type { LeaveCheck } from '../page/page.ts';
import type { PageName } from '../../store/store';
import { fitScale } from '../watch-preview/watch-preview.ts';
import { useWide } from '../../wide';

/**
 * The page's sections split by where they go. Its Layout rows go in the Layouts sheet and on the Plugins
 * page, its Appearance rows on the Look page, and the rest on the Settings page in page order.
 *
 * @param sections The page's sections.
 * @return The Layout and Appearance sections, and the rest that have rows.
 */
export function sectionsOf(sections: Section[]): { layout?: Section; appearance?: Section; rest: Section[] } {
  const layout = sections.find((section) => section.id === LAYOUT_SECTION);
  const appearance = sections.find((section) => section.id === LOOK_SECTION);
  const rest = sections.filter((section) => section !== layout && section !== appearance && section.rows.length > 0);

  return { layout, appearance, rest };
}

/**
 * The Layout section's page rows split in two: the plugin notes, which go on the Plugins page, and the rows
 * that are settings, such as the night schedule, which go in the Layouts sheet. Its lines of plain text are
 * left out, since the builder says what they say.
 *
 * @param layout The page's Layout section, or undefined for none.
 * @return The two halves, each undefined when empty.
 */
export function splitLayoutRows(layout: Section | undefined): { notes?: Section; rows?: Section } {
  if (!layout) {
    return {};
  }

  const notes = layout.rows.filter((row) => row.type === 'pluginNote');
  const rows = layout.rows.filter((row) => row.type !== 'text' && row.type !== 'pluginNote');

  return { notes: notes.length > 0 ? { ...layout, rows: notes } : undefined, rows: rows.length > 0 ? { ...layout, rows } : undefined };
}

/**
 * The app's shell: the page on top, the pages kept under it, the drag, and the actions the bar, the watch,
 * and the palette call.
 *
 * @return The shell's state and actions.
 */
export function useApp() {
  const store = useStore();
  const { face, page, doc, state, shape, dispatch, change } = store;
  const watch = useRef<HTMLDivElement>(null);
  const bars = useRef<HTMLDivElement>(null);
  const watchCard = useRef<HTMLDivElement>(null);
  // the open editor's check before its page closes, so a draft that cannot be kept yet holds the page open
  const leave = useRef<LeaveCheck | null>(null);
  const fromArea = state.editFrom === 'area';
  // back closes the top page: the editor over its page, or the page itself, which takes an editor opened
  // from the builder with it
  const closeTop = () => dispatch(state.editing && fromArea ? { type: 'edit', id: null } : { type: 'page', page: null });

  // a sheet is one more step back, over the builder or over a page, so the phone's back closes it first.
  // the colour pickers a component opens on its own count too, so none is left up over a page going away.
  // the count is read again as each effect runs, and the hook here only draws the app again as one comes or goes
  useSheetCount();

  const closeAny = () => {
    if (!closeTopSheet()) {
      closeTop();
    }
  };
  // the editor's check only holds its own page, never a sheet open over it
  const check = useRef<LeaveCheck | null>(null);

  useEffect(() => {
    check.current = openSheets() > 0 ? null : leave.current;
  });

  const depth = pageDepth(state.page !== null, state.editing !== null, fromArea);
  const top = pageTop(state.page, state.editing !== null);
  const back = usePageHistory(depth, closeAny, check);
  // each page stays on the page once opened, hidden while another is on top, so it keeps its own scroll
  const kept = useRef<PageName[]>([]);

  kept.current = keptPages(kept.current, top);
  usePageFocus(top);

  // a tab tap closes the editor like a back does, so a draft that cannot be kept yet holds the editor open
  const go = (name: PageName) => {
    if (state.editing !== null && leave.current && !leave.current()) {
      return;
    }

    tabActions(state, name).forEach((action) => dispatch(action));
  };
  const sections = useMemo(() => sectionsOf(page.sections), [page]);
  const layout = state.open;
  const blocks = doc.layouts[layout].blocks;

  const ends: DragEnds = {
    place: (tile, row, col) => change({ type: 'place', layout, tile, row, col }),
    move: (id, row, col) => change({ type: 'move', layout, id, row, col }),
    remove: (id) => change({ type: 'remove', layout, id }),
    refuse: () => dispatch({ type: 'toast', text: 'No room here. Drag the panel there off the watch first.' }),
    // a passing line from before the drag would sit over the ghost, so it goes as the panel comes up. one that
    // stays is left, since taking it down would lose its button
    lift: () => {
      if (state.toast && !state.toast.stays) {
        dispatch({ type: 'toast', text: null });
      }
    },
    tap: (source) => {
      if (source.type === 'move') {
        dispatch({ type: 'select', id: source.block.id });
      } else {
        change({ type: 'add', layout, tile: source.tile });
      }
    },
  };
  const { drag, start, activate } = useDrag({ face, shape, watch, blocks, ends });

  // the width the watch's card gives it, which brings the watch down on a narrow phone
  const [room, setRoom] = useState(0);

  // the pages and the pinned watch ride under the top bar, so the page keeps its height as it changes, such
  // as when the save line wraps. the watch card's width brings the watch down on a narrow phone. it
  // measures before the first paint, so the watch never shows at a size it then gives up
  useLayoutEffect(() => {
    const strip = bars.current;
    const card = watchCard.current;

    if (!strip || !card) {
      return undefined;
    }

    const measure = () => {
      document.documentElement.style.setProperty('--bars-only', strip.getBoundingClientRect().height + 'px');
      setRoom(watch.current?.parentElement?.clientWidth || 0);
    };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);

    measure();
    observer?.observe(strip);
    observer?.observe(card);

    return () => observer?.disconnect();
  }, []);

  const split = splitLayoutRows(sections.layout);
  // wide, the watch is always in view beside the page, so the pin is not drawn. the saved pin is left as it
  // is for the phone
  const wide = useWide();
  const pinned = doc.pin && !wide;

  return {
    store,
    sections,
    notes: split.notes,
    watch,
    bars,
    watchCard,
    /** The scale the watch draws at, and the dragged panel's, which keeps the unpinned watch's size. */
    watchScale: fitScale(pinned ? shape.pinnedScale : shape.scale, shape.width, room),
    ghostScale: fitScale(shape.scale, shape.width, room),
    drag,
    start,
    activate,
    pinned,
    wide,
    landed: state.landed,
    openSlot: (row: number, col: number) => dispatch({ type: 'pick', at: { row, col } }),
    go,
    back,
    top,
    kept: kept.current,
    leave,
  };
}
