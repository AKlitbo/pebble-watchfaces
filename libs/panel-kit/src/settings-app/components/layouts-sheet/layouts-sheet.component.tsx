/** Panel-kit's Layouts sheet, the shell's library sheet over its five layouts. */

import { LibrarySheet } from '../../../../paf/plugins/settings/app/library/library-sheet.component.tsx';
import { useLayoutsSheet } from './layouts-sheet.ts';

/**
 * The Layouts sheet over the builder.
 *
 * @return The sheet.
 */
export function LayoutsSheet() {
  return <LibrarySheet view={useLayoutsSheet()} />;
}
