/**
 * Sketchbook Horizon's part of the settings app's Doc: five setups, and which of them the watch wears by day, at
 * night, and in Quiet Time. When night comes is an ordinary row of the page.
 *
 * The watch wears the Day setup through its ordinary keys, and the Night and Quiet Time setups as setup codes on
 * keys of their own. The whole library goes on a key the phone keeps for itself. The setup open in the page is
 * page state, kept beside the shell's, so it is not here.
 */

import type { SavedSetup, SetupJobs } from '../../../paf/plugins/settings/app/library/setup-library';
import type { SetupChange } from '../../../paf/plugins/settings/app/library/setups';
import type { HorizonLook } from './horizon-look';
import type { SpotPickValue } from './spots';

/** One saved setup: the name the wearer gave it, empty for one called by its scene, and the look. */
export type HorizonSetup = SavedSetup<HorizonLook>;

/** Sketchbook Horizon's part of the Doc. */
export interface HorizonFace extends SetupJobs<HorizonLook> {
  /** The setups, each a name and a look, or null for an empty one. Always five. */
  setups: (HorizonSetup | null)[];
  /** Which setup the watch wears by day. It always names one that holds a look. */
  day: number;
  /** Which setup the watch wears at night, ROLE_NONE for none. */
  night: number;
  /** Which setup the watch wears in Quiet Time, ROLE_NONE for none. */
  quiet: number;
}

/**
 * One change to Sketchbook Horizon's part: a change to the look of the setup it names, which is the one open in the
 * page, or one the Setups sheet makes.
 */
export type HorizonChange =
  /** Puts a setup on a scene. */
  | { type: 'scene'; setup: number; scene: number }
  /** Puts a setup on a palette, and takes it off Shuffle. */
  | { type: 'palette'; setup: number; palette: number }
  /** Puts a setup on Shuffle. It keeps its palette for when it comes off. */
  | { type: 'shuffle'; setup: number }
  /** Sets a setup's layout. */
  | { type: 'layout'; setup: number; layout: number }
  /** Sets what a setup does for a Quick View card. */
  | { type: 'quickView'; setup: number; quickView: number }
  /** Picks what one stats spot of a setup shows. */
  | { type: 'spot'; setup: number; spot: number; pick: SpotPickValue }
  | SetupChange;
