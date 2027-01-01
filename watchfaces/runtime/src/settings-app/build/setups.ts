/**
 * Runtime's Setups sheet and pill: the five setups handed to the settings plugin's library sheet as entries,
 * with Runtime's noun, one starter for each desktop, and a setup's own sharing as its setup code.
 *
 * Everything here is plain, so the specs drive it with no page. setups-sheet.tsx and setups-pill.tsx read the
 * store and hand it over.
 */

import type { Section } from '../../../paf/plugins/settings/app/rows/page';
import { copySource, roleTags } from '../../../paf/plugins/settings/app/library/role-library';
import type { LibraryEntry } from '../../../paf/plugins/settings/app/library/role-library';
import type { LibraryView } from '../../../paf/plugins/settings/app/library/types';
import type { ShellAction } from '../../../paf/plugins/settings/app/store/shell';
import { applyChange } from '../model/apply';
import { NAME_MAX, encodeLook } from '../model/codec';
import { SETUP_NOUN } from '../model/doc';
import type { RuntimeChange, RuntimeFace } from '../model/doc';
import { DESKTOP_SHORT_NAMES, STARTERS, lookName, themeName } from '../model/look';
import type { OpenAction } from '../model/open';

/** The sheets the Setups pill opens, and the setup's sharing opens in its place. */
export const SETUPS_SHEET = 'setups';
export const SETUP_IMPORT_SHEET = 'setup-import';
export const SETUP_EXPORT_SHEET = 'setup-export';

/** What the import says to a text that is not a setup code. */
export const NOT_A_CODE = 'The text is not a setup code exported from Runtime.';

/**
 * The name a setup goes by: the one the wearer gave it, its desktop's short name, such as Desktop 95, or its
 * number for an empty one. The look it wears goes on the jobs line under it.
 *
 * @param face Runtime's part.
 * @param index The setup.
 * @return The name.
 */
export function setupName(face: RuntimeFace, index: number): string {
  const setup = face.setups[index];

  if (!setup) {
    return SETUP_NOUN.one + ' ' + (index + 1);
  }

  return setup.name || DESKTOP_SHORT_NAMES[setup.look.desktop];
}

/**
 * The name the Copy button gives the setup it copies from: the wearer's name for it, or its desktop and look,
 * such as Desktop 2000 Dark. The look is spelled out, so two unnamed setups on one desktop read apart.
 *
 * @param face Runtime's part.
 * @param index The setup copied from.
 * @return The name.
 */
export function copyName(face: RuntimeFace, index: number): string {
  const setup = face.setups[index];

  return setup ? setup.name || lookName(setup.look) : setupName(face, index);
}

/**
 * The setups as the library sheet reads them: the name the wearer gave each one, or empty for one still
 * called by its look, and whether it holds a look at all.
 *
 * @param face Runtime's part.
 * @return One entry a setup, in order.
 */
export function entriesOf(face: RuntimeFace): LibraryEntry[] {
  return face.setups.map((setup) => ({ name: setup ? setup.name : '', empty: !setup }));
}

/**
 * The Setups pill's words: the open setup's name, then its jobs and the look it wears on the line under it,
 * such as "Desktop 95" over "Day, Night, Classic". The look comes last, so the jobs read first, and a spare
 * setup shows its look alone.
 *
 * @param face Runtime's part.
 * @param open The open setup.
 * @return The name, and the jobs and the look joined, empty for an empty setup.
 */
export function pillLabel(face: RuntimeFace, open: number): { name: string; roles: string } {
  const setup = face.setups[open];
  const parts = setup ? [...roleTags(face, open), themeName(setup.look)] : roleTags(face, open);

  return { name: setupName(face, open), roles: parts.join(', ') };
}

/**
 * A pasted setup code, read onto the open setup. The model refuses a code that does not read, so the change
 * runs here first to say which.
 *
 * @param face Runtime's part.
 * @param open The open setup.
 * @param text What the wearer pasted.
 * @return The change to make, or null for text that is not a code, and the line to show under the box.
 */
export function readImport(face: RuntimeFace, open: number, text: string): { change: RuntimeChange | null; words: string } {
  const change: RuntimeChange = { type: 'import', setup: open, code: text.trim() };

  return applyChange(face, change).face === face ? { change: null, words: NOT_A_CODE } : { change, words: '' };
}

/** What the Setups sheet reads and changes. */
export interface SetupsInput {
  face: RuntimeFace;
  open: number;
  /** The page's own rows under Use For, the night schedule. */
  rows?: Section;
  change: (change: RuntimeChange) => void;
  dispatch: (action: ShellAction<RuntimeFace, RuntimeChange> | OpenAction) => void;
}

/**
 * The Setups sheet as the plugin's library sheet draws it: the five setups, the open one's name and jobs, the
 * starters, and what each control changes. Each control makes one change, so each is one undo step.
 *
 * @param input Runtime's part, the open setup, the rows under Use For, and the store's two ways to act.
 * @return The library's view.
 */
export function setupsView(input: SetupsInput): LibraryView {
  const { face, open, change, dispatch } = input;
  const setup = face.setups[open];
  const entries = entriesOf(face);
  const source = copySource(face, entries, open);

  return {
    noun: SETUP_NOUN,
    entries,
    open,
    day: face.day,
    night: face.night,
    quiet: face.quiet,
    name: setup ? setup.name : '',
    // a setup with no name of its own goes by its desktop's, so the box shows that rather than its number
    placeholder: setup ? DESKTOP_SHORT_NAMES[setup.look.desktop] : undefined,
    nameMax: NAME_MAX,
    rows: input.rows,
    // the sheet draws these under its own Start Fresh heading, after the copy of another setup
    starters: STARTERS.slice(),
    // the model refuses a name or a job on an empty setup and Clear on the Day setup, so the sheet holds those
    // back with a line saying why rather than letting a tap do nothing
    emptyHoldsNothing: true,
    copyName: source === null ? null : copyName(face, source),
    close: () => dispatch({ type: 'sheet', sheet: null }),
    // the sheet stays up, so the wearer can set up each setup in turn
    openEntry: (index) => dispatch({ type: 'openSetup', setup: index }),
    rename: (name) => change({ type: 'rename', setup: open, name }),
    setRole: (role, index) => change({ type: 'role', role, setup: index }),
    start: (id) => change({ type: 'start', setup: open, starter: id }),
    copy: () => {
      if (source !== null) {
        change({ type: 'copy', setup: open, from: source });
      }
    },
    clear: () => change({ type: 'clear', setup: open }),
    // the setup's sharing opens in this sheet's place, and closing it comes back here
    exportEntry: () => {
      if (setup) {
        dispatch({ type: 'sheet', sheet: SETUP_EXPORT_SHEET, exportText: encodeLook(setup.look), back: SETUPS_SHEET });
      }
    },
    importEntry: () => dispatch({ type: 'sheet', sheet: SETUP_IMPORT_SHEET, back: SETUPS_SHEET }),
  };
}
