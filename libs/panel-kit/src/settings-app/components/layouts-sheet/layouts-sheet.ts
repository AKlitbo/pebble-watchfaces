/**
 * Panel-kit's Layouts sheet: the five layouts handed to the shell's library sheet as entries, with panel-kit's
 * starters, its noun, and the layout's own sharing.
 */

import { LAYOUT_NOUN, NAME_MAX } from '../../services/library/layout-library';
import { serializeLayout } from '../../services/codec/layout-wire';
import { copySource as entryToCopy } from '../../../../paf/plugins/settings/app/library/role-library';
import type { LibraryEntry } from '../../../../paf/plugins/settings/app/library/role-library';
import { libraryNotes } from '../../../../paf/plugins/settings/app/library/library-words';
import type { LibraryView } from '../../../../paf/plugins/settings/app/library/library.models';
import { useStore } from '../../services/store/store.context';
import type { PanelKitFace, Placed } from '../../services/store/doc';
import { isPluginModule, layoutName, placedFrom } from '../../services/store/doc';
import type { FaceSetup } from '../../models/face.models';
import { sectionsOf, splitLayoutRows } from '../../app.state.ts';

/**
 * The layouts as the library sheet reads them: each one's name, or empty for one still called by its number,
 * and whether it holds any panels.
 *
 * @param doc The Doc.
 * @return One entry a layout, in order.
 */
export function entriesOf(doc: PanelKitFace): LibraryEntry[] {
  return doc.layouts.map((layout, index) => {
    const name = layoutName(doc, index);

    return { name: name === LAYOUT_NOUN.one + ' ' + (index + 1) ? '' : name, empty: layout.blocks.length === 0 };
  });
}

/**
 * The layout the Replace With card offers to copy from: the day layout, or the night layout while the day
 * layout is the one open. One with no panels is left out, since copying it would only clear the layout.
 *
 * @param doc The Doc.
 * @param open The layout being edited.
 * @return The layout to copy from, or null when there is none worth offering.
 */
export function copySource(doc: PanelKitFace, open: number): number | null {
  return entryToCopy(doc, entriesOf(doc), open);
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
 * The Layouts sheet as the shell's library sheet draws it: the five layouts, the open one's name and jobs,
 * the starters, and what each control changes.
 *
 * @return The library's view.
 */
export function useLayoutsSheet(): LibraryView {
  const { state, doc, face, page, change, dispatch } = useStore();
  const index = state.open;
  const layout = doc.layouts[index];
  const source = copySource(doc, index);

  return {
    noun: LAYOUT_NOUN,
    entries: entriesOf(doc),
    open: index,
    day: doc.day,
    night: doc.night,
    quiet: doc.quiet,
    name: layout.name,
    nameMax: NAME_MAX,
    // the page's own Layout rows, such as the night schedule, which sit with the jobs they decide
    rows: splitLayoutRows(sectionsOf(page.sections).layout).rows,
    starters: face.starters,
    copyName: source === null ? null : layoutName(doc, source),
    close: () => dispatch({ type: 'sheet', sheet: null }),
    // the sheet stays up, so the wearer can set up each layout in turn
    openEntry: (layoutIndex) => dispatch({ type: 'open', layout: layoutIndex }),
    rename: (name) => change({ type: 'rename', layout: index, name }),
    setRole: (role, layoutIndex) => change({ type: 'role', role, layout: layoutIndex }),
    start: (starter) => change({ type: 'start', layout: index, starter }),
    // fresh ids, so a panel picked on one layout never also picks its copy on the other
    copy: () => {
      if (source !== null) {
        change({ type: 'importLayout', layout: index, blocks: placedFrom(doc.layouts[source].blocks), note: libraryNotes(LAYOUT_NOUN).copied(layoutName(doc, source)) });
      }
    },
    clear: () => change({ type: 'clear', layout: index }),
    // the layout's sharing opens in this sheet's place, and closing it comes back here
    exportEntry: () => dispatch({ type: 'sheet', sheet: 'layout-export', exportText: layoutText(face, layout.blocks), back: 'layouts' }),
    importEntry: () => dispatch({ type: 'sheet', sheet: 'layout-import', back: 'layouts' }),
  };
}
