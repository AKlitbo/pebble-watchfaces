/**
 * Which setup the page has open, the framework's open setup state sized to Runtime's five setups.
 *
 * Every edit on the Build and Look pages lands in the open setup. Opening one is page state, so it takes no
 * undo step and sends the watch nothing.
 */

import { reduceOpen } from '../../../paf/plugins/settings/app/library/open-setup';
import type { OpenAction, OpenState } from '../../../paf/plugins/settings/app/library/open-setup';
import { SETUP_COUNT } from './codec';

export { openAfter, startOpen } from '../../../paf/plugins/settings/app/library/open-setup';
export type { OpenAction, OpenState } from '../../../paf/plugins/settings/app/library/open-setup';

/**
 * Opens one of the five setups, for the page rules' `reduce`.
 *
 * @param state The page state.
 * @param action The action.
 * @return The state on the setup, or the same state for a setup past the five or the one already open.
 */
export function openSetup<S extends OpenState>(state: S, action: OpenAction): S {
  return reduceOpen(state, action, SETUP_COUNT);
}
