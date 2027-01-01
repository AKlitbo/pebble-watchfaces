/** Runtime's Setups sheet, the settings plugin's library sheet over the five setups, with the night rows under Use For. */

import { useMemo } from 'preact/hooks';
import { useShell } from '../../../paf/plugins/settings/app/context.tsx';
import { LibrarySheet } from '../../../paf/plugins/settings/app/library/library-sheet.tsx';
import type { RuntimeChange, RuntimeFace } from '../model/doc';
import type { OpenAction, OpenState } from '../model/open';
import { setupRows } from '../sections';
import { setupsView } from './setups';

/**
 * The Setups sheet over the Build page.
 *
 * @return The sheet.
 */
export function SetupsSheet() {
  const { state, doc, page, change, dispatch } = useShell<RuntimeFace, RuntimeChange, OpenState, OpenAction>();
  const rows = useMemo(() => setupRows(page.sections), [page]);

  return <LibrarySheet view={setupsView({ face: doc.face, open: state.open, rows, change, dispatch })} />;
}
