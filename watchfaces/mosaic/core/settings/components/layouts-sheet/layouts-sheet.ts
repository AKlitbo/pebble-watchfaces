/**
 * The Layouts sheet's logic: which layout is open and the jobs each one does, the open layout's name and
 * jobs, a starter to begin from, and the layout's own sharing.
 */

import { NAME_MAX, ROLE_NONE } from '../../layout/library';
import type { LayoutRole } from '../../layout/library';
import { serializeLayout } from '../../layout/wire';
import { useStore } from '../../store/context';
import type { Doc, Placed } from '../../store/doc';
import { isPluginModule, layoutName, placedFrom } from '../../store/doc';
import type { FaceSetup } from '../../face';
import { sectionsOf, splitLayoutRows } from '../app/app.ts';
import { roleTags } from '../status-bar/status-bar.ts';

/** One job a layout can do, and whether the open layout does it. */
export interface Job {
  role: LayoutRole;
  label: string;
  on: boolean;
  /** Whether it cannot be switched off, for the day job, which always needs a layout. */
  locked: boolean;
}

/** One button in the switcher along the sheet's top. */
export interface SwitcherItem {
  index: number;
  /** The name the wearer gave it, or empty for one still called by its number. */
  name: string;
  /** The jobs it does, such as Day and Night, or Empty or Spare for a layout with no job and no name. */
  tags: string[];
  /** What a screen reader says, its number first since the button shows the number. */
  label: string;
  open: boolean;
}

/**
 * The jobs the sheet offers for a layout.
 *
 * @param doc The Doc.
 * @param index The layout.
 * @return The jobs, Day first.
 */
export function jobsOf(doc: Doc, index: number): Job[] {
  return [
    { role: 'day', label: 'Day', on: doc.day === index, locked: doc.day === index },
    { role: 'night', label: 'Night', on: doc.night === index, locked: false },
    { role: 'quiet', label: 'Quiet Time', on: doc.quiet === index, locked: false },
  ];
}

/**
 * The switcher's buttons, one a layout with its number, the name the wearer gave it, and the jobs it does.
 *
 * @param doc The Doc.
 * @param open The layout being edited.
 * @return One item a layout, in order.
 */
export function switcherOf(doc: Doc, open: number): SwitcherItem[] {
  return doc.layouts.map((_, index) => {
    const number = 'Layout ' + (index + 1);
    const name = layoutName(doc, index) === number ? '' : layoutName(doc, index);
    const tags = roleTags(doc, index);
    // a layout with no job and no name says whether it holds anything, so every button carries a word under
    // its number. a named one is told apart by its name
    const shown = tags.length > 0 || name ? tags : [doc.layouts[index].blocks.length === 0 ? 'Empty' : 'Spare'];
    const label = [number, name, ...shown].filter(Boolean).join(', ');

    return { index, name, tags: shown, label, open: index === open };
  });
}

/**
 * The layout the starter card offers to copy from: the day layout, or the night layout while the day
 * layout is the one open. One with no panels is left out, since copying it would only clear the layout.
 *
 * @param doc The Doc.
 * @param open The layout being edited.
 * @return The layout to copy from, or null when there is none worth offering.
 */
export function copySource(doc: Doc, open: number): number | null {
  const source = doc.day === open ? doc.night : doc.day;

  return source !== ROLE_NONE && source !== open && doc.layouts[source].blocks.length > 0 ? source : null;
}

/**
 * A layout as the text an export hands over, the layout string the watch reads. Plugin panels are left
 * out, since their numbers mean nothing on another phone, the same as the Clay builder's export.
 *
 * @param face The face.
 * @param blocks The layout's blocks.
 * @return The text.
 */
export function layoutText(face: FaceSetup, blocks: Placed[]): string {
  return serializeLayout(blocks.filter((block) => !block.plugin && !isPluginModule(face, block.module)));
}

/**
 * The Layouts sheet: the five layouts, the open one's name and jobs, the starters, and the actions its view
 * calls.
 *
 * @return The sheet's state and actions.
 */
export function useLayoutsSheet() {
  const { state, doc, face, page, change, dispatch } = useStore();
  const index = state.open;
  const layout = doc.layouts[index];
  const jobs = jobsOf(doc, index);
  const source = copySource(doc, index);

  return {
    index,
    switcher: switcherOf(doc, index),
    name: layout.name,
    nameMax: NAME_MAX,
    jobs,
    dayLocked: jobs[0].locked,
    // the page's own Layout rows, such as the night schedule, which sit with the jobs they decide
    rows: splitLayoutRows(sectionsOf(page.sections).layout).rows,
    starters: face.starters,
    empty: layout.blocks.length === 0,
    close: () => dispatch({ type: 'sheet', sheet: null }),
    // the sheet stays up, so the wearer can set up each layout in turn
    openLayout: (layoutIndex: number) => dispatch({ type: 'open', layout: layoutIndex }),
    rename: (name: string) => change({ type: 'rename', layout: index, name }),
    toggleJob: (job: Job) => {
      if (!job.locked) {
        change({ type: 'role', role: job.role, layout: job.on ? ROLE_NONE : index });
      }
    },
    start: (starter: string) => change({ type: 'start', layout: index, starter }),
    copyName: source === null ? null : layoutName(doc, source),
    // fresh ids, so a panel picked on one layout never also picks its copy on the other
    copy: () => {
      if (source !== null) {
        change({ type: 'importLayout', layout: index, blocks: placedFrom(doc.layouts[source].blocks), note: 'Copied from ' + layoutName(doc, source) });
      }
    },
    clear: () => change({ type: 'clear', layout: index }),
    // the layout's sharing opens in this sheet's place, and closing it comes back here
    exportLayout: () => dispatch({ type: 'sheet', sheet: 'layout-export', exportText: layoutText(face, layout.blocks), back: 'layouts' }),
    importLayout: () => dispatch({ type: 'sheet', sheet: 'layout-import', back: 'layouts' }),
  };
}
