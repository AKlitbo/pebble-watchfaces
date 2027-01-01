/**
 * Runtime's part of the settings app's Doc: five setups, and which of them the watch wears by day, at night,
 * and in Quiet Time. When night comes is an ordinary row of the page.
 *
 * The watch wears the Day setup through its ordinary keys, and the Night and Quiet Time setups as setup codes
 * on keys of their own. The whole library goes on a key the phone keeps for itself. The setup open in the page
 * is page state, kept beside the shell's, so it is not here.
 */

import type { SavedSetup, SetupJobs } from '../../../paf/plugins/settings/app/library/setup-library';
import type { Noun, Role } from '../../../paf/plugins/settings/app/library/role-library';
import type { RuntimeLook } from './look';

export type { Role } from '../../../paf/plugins/settings/app/library/role-library';

/** What Runtime calls an entry of its library. */
export const SETUP_NOUN: Noun = { one: 'Setup', many: 'Setups' };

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
}

/**
 * One change to Runtime's part. A look change names the setup it changes, which is the one open in the page.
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
   * the change says so in a line that offers Undo.
   */
  | { type: 'slot'; setup: number; slot: number; pick: number; removed?: string }
  /**
   * Swaps two slots. With `shown`, the pick each slot hands the other, it trades those, so a slot on Default
   * hands over the desktop's own readout rather than the word Default, which would show something else in the
   * other slot. Left out, it trades the picks as they are.
   */
  | { type: 'swap'; setup: number; from: number; to: number; shown?: [number, number] }
  /** Replaces a setup with a starter, one of STARTERS. */
  | { type: 'start'; setup: number; starter: string }
  /** Replaces a setup with a copy of another one's look. */
  | { type: 'copy'; setup: number; from: number }
  /** Empties a setup, and takes Night and Quiet Time off it. */
  | { type: 'clear'; setup: number }
  | { type: 'rename'; setup: number; name: string }
  /** Gives a job to a setup, or ROLE_NONE to take Night or Quiet Time off every setup. */
  | { type: 'role'; role: Role; setup: number }
  /** Replaces a setup with the look a pasted setup code holds. */
  | { type: 'import'; setup: number; code: string };
