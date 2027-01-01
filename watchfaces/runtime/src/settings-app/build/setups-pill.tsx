/** The pill at the start of the status bar that names the open setup and its jobs, and opens the Setups sheet. */

import { useShell } from '../../../paf/plugins/settings/app/context.tsx';
import { LibraryPill } from '../../../paf/plugins/settings/app/library/library-pill.tsx';
import { SETUP_NOUN } from '../model/doc';
import type { RuntimeChange, RuntimeFace } from '../model/doc';
import type { OpenAction, OpenState } from '../model/open';
import { SETUPS_SHEET, pillLabel } from './setups';

/**
 * The Setups pill.
 *
 * @return The pill.
 */
export function SetupsPill() {
  const { state, doc } = useShell<RuntimeFace, RuntimeChange, OpenState, OpenAction>();
  const pill = pillLabel(doc.face, state.open);

  return <LibraryPill noun={SETUP_NOUN} name={pill.name} roles={pill.roles} sheet={SETUPS_SHEET} />;
}
