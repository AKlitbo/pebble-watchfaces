/**
 * Runtime's part of the settings app's Doc: five setups, and which of them the watch wears by day, at night,
 * and in Quiet Time. When night comes is an ordinary row of the page.
 *
 * The watch wears the Day setup through its ordinary keys, and the Night and Quiet Time setups as setup codes
 * on keys of their own. The whole library goes on a key the phone keeps for itself. The setup open in the page
 * is page state, kept beside the shell's, so it is not here.
 */

import type { SavedSetup, SetupJobs } from '../../../paf/plugins/settings/app/library/setup-library';
import type { SetupChange } from '../../../paf/plugins/settings/app/library/setups';
import type { LibraryPanel, PanelTile } from '../../../paf/plugins/settings/app/plugins/plugin-view';
import type { LibraryChange } from '../../../paf/plugins/settings/app/plugins/ports';
import type { RuntimeLook } from './runtime-look';

/** One saved setup: the name the wearer gave it, empty for one called by its look, and the look. */
export type RuntimeSetup = SavedSetup<RuntimeLook>;

/** Runtime's part of the Doc. */
export interface RuntimeFace extends SetupJobs<RuntimeLook> {
  /** The setups, each a name and a look, or null for an empty one. Always five. */
  setups: (RuntimeSetup | null)[];
  /** Which setup the watch wears by day. It always names one that holds a look. */
  day: number;
  /** Which setup the watch wears at night, ROLE_NONE for none. */
  night: number;
  /** Which setup the watch wears in Quiet Time, ROLE_NONE for none. */
  quiet: number;
  /**
   * The plugin readout library. Each panel in a slot anywhere holds its watch number, which its slots' picks
   * carry, as plugins.ts keeps it.
   */
  library: LibraryPanel[];
}

/**
 * One change to Runtime's part: a change to the look of the setup it names, which is the one open in the page,
 * or one the Setups sheet makes.
 */
export type RuntimeChange =
  /** Puts a setup on a desktop. Its slots and both themes stay as they are. */
  | { type: 'desktop'; setup: number; desktop: number }
  /** Sets a setup's VS Code theme. */
  | { type: 'theme'; setup: number; theme: number }
  /** Sets a setup's Desktop Theme, the look of every other desktop. */
  | { type: 'desktopTheme'; setup: number; desktopTheme: number }
  /**
   * Picks a readout for one slot. With `removed`, the name of the readout that Nothing takes out of the slot,
   * the change says so in a line that offers Undo. With `swapped`, the name of a readout that takes another's
   * place, it does the same.
   */
  | { type: 'slot'; setup: number; slot: number; pick: number; removed?: string; swapped?: string }
  /**
   * Swaps two slots. With `shown`, the pick each slot hands the other, it trades those, so a slot on Default
   * hands over the desktop's own readout rather than the word Default, which would show something else in the
   * other slot. Left out, it trades the picks as they are. With `note`, the change says so in a line that offers
   * Undo.
   */
  | { type: 'swap'; setup: number; from: number; to: number; shown?: [number, number]; note?: string }
  /**
   * Puts a plugin readout or a complication in a slot, making the complication's panel when there is none. Over a
   * slot showing something, it says so in a line that offers Undo.
   */
  | { type: 'placePanel'; setup: number; tile: PanelTile; slot: number }
  /**
   * Puts a plugin readout or a complication in the first slot on Nothing. Its line names that slot, so `note`, the
   * plugin pages' own line, goes unused.
   */
  | { type: 'addPanel'; setup: number; tile: PanelTile; note?: string }
  /** Takes a library panel out of every slot of one setup. */
  | { type: 'takeOff'; setup: number; panel: string }
  /** Saves a new panel and puts it in a slot, as one step. */
  | { type: 'savePlace'; panel: LibraryPanel; setup: number; slot: number }
  /** Puts in a whole library, as an import of panels does. */
  | { type: 'library'; library: LibraryPanel[]; note: string }
  | SetupChange
  | LibraryChange;
