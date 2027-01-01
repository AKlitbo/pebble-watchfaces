/**
 * The store the Build page's specs drive: the app's own reducer over Runtime's model with the open setup laid
 * beside it, so a spec counts undo steps and reads what a save would write.
 */

import { writeDoc } from '../../../../paf/plugins/settings/app/store/doc';
import type { ShellAction } from '../../../../paf/plugins/settings/app/store/shell';
import type { Settings } from '../../../../paf/plugins/settings/app/types';
import { MODEL, reduce, startState } from '../../face';
import type { RuntimeAction, RuntimeState } from '../../face';
import type { RuntimeChange, RuntimeFace } from '../../model/doc';
import { loadOpening, openFace } from '../../model/testing/fixtures';
import type { OpeningName } from '../../model/testing/fixtures';

/** The store's state, the shell's with the open setup beside it. */
export type BuildState = RuntimeState;

/** Anything the page sends the store. */
export type BuildAction = ShellAction<RuntimeFace, RuntimeChange> | RuntimeAction;

export { reduce };

/**
 * The store as the page opens on a saved opening, with the Day setup open.
 *
 * @param name The opening.
 * @return The state.
 */
export function startStore(name: OpeningName): BuildState {
  const face = openFace(loadOpening(name));

  return startState({ settings: {}, face }, null);
}

/**
 * Runs each action through the store in turn.
 *
 * @param state The state.
 * @param actions The actions.
 * @return The state after the last.
 */
export function run(state: BuildState, ...actions: BuildAction[]): BuildState {
  return actions.reduce(reduce, state);
}

/**
 * The part as it stands.
 *
 * @param state The state.
 * @return The part.
 */
export function faceOf(state: BuildState): RuntimeFace {
  return state.history.now.face;
}

/**
 * What a save of the state would write, the model's keys alone.
 *
 * @param state The state.
 * @return The values by key.
 */
export function savedOf(state: BuildState): Settings {
  return writeDoc(MODEL, state.history.now).values;
}

/**
 * A recorder for the store's two ways to act, for the plain views that take them.
 *
 * @return The actions it heard, and the two ways to act.
 */
export function recorder(): { heard: BuildAction[]; change: (change: RuntimeChange) => void; dispatch: (action: BuildAction) => void } {
  const heard: BuildAction[] = [];

  return { heard, change: (change) => heard.push({ type: 'change', change }), dispatch: (action) => heard.push(action) };
}
