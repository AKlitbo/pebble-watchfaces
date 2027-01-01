/**
 * Panel-kit's half of the page's logic: the sections in order, what a drag does when it lets go, and the watch's
 * size for the room its card gives it. The shell's frame keeps the pages, the bars, and the browser's back.
 */

import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useDrag } from './pages/build/drag';
import type { DragEnds } from './pages/build/drag';
import { LAYOUT_SECTION, LOOK_SECTION } from './app.sections';
import type { Section } from '../../paf/plugins/settings/app/rows/page';
import { useStore } from './services/store/store.context';
import type { LeaveCheck } from '../../paf/plugins/settings/app/components/page/page.ts';
import { fitScale } from './pages/build/components/watch-preview/watch-preview.ts';
import { usePinnable, useWide } from '../../paf/plugins/settings/app/wide';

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

/** What useApp hands the shell and the Build page's cards. */
export type AppState = ReturnType<typeof useApp>;

/**
 * Panel-kit's half of the app: the drag, the watch's size, and the actions the watch and the palette call.
 *
 * @return The state and actions the builder draws from.
 */
export function useApp() {
  const store = useStore();
  const { face, page, doc, state, shape, dispatch, change } = store;
  const watch = useRef<HTMLDivElement>(null);
  const watchCard = useRef<HTMLDivElement>(null);
  // the open editor's check before its page closes, so a draft that cannot be kept yet holds the page open
  const leave = useRef<LeaveCheck | null>(null);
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

  // the card's width brings the watch down on a narrow phone. it measures before the first paint, so the
  // watch never shows at a size it then gives up
  useLayoutEffect(() => {
    const card = watchCard.current;

    if (!card) {
      return undefined;
    }

    const measure = () => setRoom(watch.current?.parentElement?.clientWidth || 0);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);

    measure();
    observer?.observe(card);

    return () => observer?.disconnect();
  }, []);

  const split = splitLayoutRows(sections.layout);
  // only an upright phone pins the watch, so the pin is drawn only there. the saved pin is left as it is for
  // when the phone turns back upright
  const wide = useWide();
  const pinnable = usePinnable();
  const pinned = doc.pin && pinnable;

  return {
    store,
    sections,
    notes: split.notes,
    watch,
    watchCard,
    /** The scale the watch draws at, and the dragged panel's, which keeps the unpinned watch's size. */
    watchScale: fitScale(pinned ? shape.pinnedScale : shape.scale, shape.width, room),
    ghostScale: fitScale(shape.scale, shape.width, room),
    drag,
    start,
    activate,
    pinned,
    pinnable,
    wide,
    landed: state.landed,
    openSlot: (row: number, col: number) => dispatch({ type: 'pick', at: { row, col } }),
    leave,
  };
}
