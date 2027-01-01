/** What the layout pill in the top bar shows: the layout being edited and its jobs. */

import { layoutName } from '../../services/store/doc';
import type { PanelKitFace } from '../../services/store/doc';
import { roleTags } from '../../../../paf/plugins/settings/app/library/role-library';

/**
 * The layout pill's words: the layout's name, and its jobs after it, such as `Workday` and `Day, Night`.
 *
 * @param doc The Doc.
 * @param index The open layout.
 * @return The name, and the jobs joined, empty for a spare layout.
 */
export function pillLabel(doc: PanelKitFace, index: number): { name: string; roles: string } {
  return { name: layoutName(doc, index), roles: roleTags(doc, index).join(', ') };
}
