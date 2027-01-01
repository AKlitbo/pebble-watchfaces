/**
 * The stats row preview: the spots drawn in the hand font, spread as the watch spreads them, so the wearer sees one,
 * two, or three spots before the watch does. On the Pebble Round 2 it draws the one reading the scene carries, on
 * a board like the scene's sign.
 */

import type { SpotView } from './spot-row';
import { SpotMark } from '../spot-mark/spot-mark.component.tsx';
import './spot-row.component.scss';

interface Props {
  views: SpotView[];
  round: boolean;
  /** The line under the row. */
  caption: string;
  /** True when the Layout leaves the row off, so the preview greys it. */
  off: boolean;
}

/**
 * The preview.
 *
 * @param props The spots that show, whether the watch is round, the line under it, and whether the row is off.
 * @return The preview.
 */
export function SpotRow({ views, round, caption, off }: Props) {
  return (
    <figure class={'spot-row' + (round ? ' is-round' : '') + (off ? ' is-off' : '')}>
      <div class={'spot-row-line is-' + views.length} aria-hidden="true">
        {views.map((view) => (
          <span key={view.spot} class={'spot-row-spot' + (view.small ? ' is-small' : '')}>
            {view.mark && <SpotMark kind={view.mark} />}
            <span class="spot-row-text">{view.text}</span>
          </span>
        ))}
      </div>
      <figcaption class="spot-row-caption">{caption}</figcaption>
    </figure>
  );
}
