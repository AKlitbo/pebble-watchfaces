/** The panel in hand during a drag, drawn over the page at the watch's size. */

import { useLayoutEffect, useRef } from 'preact/hooks';
import { complicationPanel } from '../../../../../../paf/plugins/settings/app/plugins/model';
import type { DragState } from '../../drag';
import { scaled } from '../../../../models/watch-shape';
import { useStore } from '../../../../services/store/store.context';
import { PanelPicture } from '../../../../components/panel-picture/panel-picture.component.tsx';
import { headerBar, placedPicture } from '../../../../components/panel-picture/panel-picture.ts';
import type { Picture } from '../../../../components/panel-picture/panel-picture.ts';
import './drag-ghost.component.scss';

/** How far the ghost's hint keeps from the edge of the screen, in px. */
const HINT_EDGE = 8;

interface Props {
  drag: DragState;
  /** The scale the ghost draws at. */
  scale: number;
}

/**
 * The panel following the pointer at the watch's size, with a word on what letting go does. On the round
 * watch it shows the panel as it looks where it would land, since a panel looks different in every spot,
 * and in the second row before it is over the watch, where the ring leaves it nearly whole.
 *
 * @param props The drag and the scale to draw at.
 * @return The ghost.
 */
export function DragGhost({ drag, scale }: Props) {
  const store = useStore();
  const { face, doc, state, shape } = store;
  const bar = headerBar(face, doc.layouts[state.open].blocks);
  const source = drag.source;
  const span = source.type === 'move' ? { w: source.block.w, h: source.block.h } : { w: source.w, h: source.h };
  const spot = drag.target || face.snapDrop({ r: 1, c: 2 }, span.w, span.h);
  const box = scaled(shape.rect(spot.row, spot.col, span.w, span.h), scale);
  let picture: Picture;

  if (source.type === 'move') {
    picture = placedPicture(store, { ...source.block, row: spot.row, col: spot.col }, state.open, bar);
  } else {
    const tile = source.tile;
    const plugin = tile.kind === 'plugin' ? tile.panel : tile.kind === 'complication' ? complicationPanel(doc.library, tile.complication, tile.size)?.id : undefined;
    const module = tile.kind === 'module' ? tile.module : 0;

    picture =
      tile.kind !== 'module' && !plugin
        ? { kind: 'blank', label: 'Complication ' + (tile.kind === 'complication' ? tile.complication : '') }
        : placedPicture(store, { id: 'ghost', module, plugin, row: spot.row, col: spot.col, ...span }, state.open, bar);
  }

  const hint = !drag.inside && source.type === 'move' ? 'Let go to remove' : drag.target && !drag.target.ok ? 'No room here' : '';
  const hintRef = useRef<HTMLSpanElement>(null);

  // the hint sits centred under the ghost, but a ghost dragged off the watch near the edge of the screen would
  // take half of it past the edge, so it slides back in to keep 8px clear. the ghost is drawn a little larger
  // than its box, so the move is worked out on screen and scaled back into the ghost
  useLayoutEffect(() => {
    const label = hintRef.current;
    const ghost = label ? label.parentElement : null;

    if (!label || !ghost) {
      return;
    }

    const drawn = ghost.getBoundingClientRect();
    const grow = ghost.offsetWidth > 0 ? drawn.width / ghost.offsetWidth : 1;
    const width = label.offsetWidth * grow;
    const left = Math.min(Math.max(drawn.left + drawn.width / 2 - width / 2, HINT_EDGE), window.innerWidth - width - HINT_EDGE);

    label.style.left = (left - drawn.left) / grow + 'px';
  });

  return (
    <div class="drag-ghost" style={{ left: drag.x - box.width / 2, top: drag.y - box.height / 2, width: box.width, height: box.height }} aria-hidden="true">
      <PanelPicture picture={picture} width={box.width} height={box.height} />
      {hint && (
        <span class="drag-ghost-hint" ref={hintRef}>
          {hint}
        </span>
      )}
    </div>
  );
}
