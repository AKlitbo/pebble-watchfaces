/** The pill at the start of the top bar that names the open layout and its jobs, and opens the Layouts sheet. */

import { LibraryPill } from '../../../../paf/plugins/settings/app/library/library-pill.component.tsx';
import { useStore } from '../../services/store/store.context';
import { LAYOUT_NOUN } from '../../services/library/layout-library';
import { pillLabel } from './layout-pill.ts';

/**
 * The layout pill.
 *
 * @return The pill.
 */
export function LayoutPill() {
  const { state, doc } = useStore();
  const pill = pillLabel(doc, state.open);

  return <LibraryPill noun={LAYOUT_NOUN} name={pill.name} roles={pill.roles} sheet="layouts" />;
}
