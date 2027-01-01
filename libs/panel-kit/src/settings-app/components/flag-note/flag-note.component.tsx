/** The quiet note that stands in for a Header switch at a size the watch never heads. */

import './flag-note.component.scss';

/**
 * A size the watch never heads, said quietly in the Header switch's place and at its width.
 *
 * @return The note.
 */
export function FlagNote() {
  return <span class="flag-note">No header at this size</span>;
}
