/**
 * The watch: its grid, the panels on the open layout, its open spots, and where a drag would land. A tap
 * on a panel opens its editor, a drag moves it, and a drag off the watch removes it. A tap on an open spot
 * opens the picker for that spot. The pin that keeps it in view sits in its card's header.
 */

import type { RefObject } from 'preact';
import { sizeKey } from '../../../../models/grid';
import type { Placed } from '../../../../services/store/doc';
import { pinned as withPin } from '../../../../services/store/store';
import type { DragSource, DragState } from '../../drag';
import { scaled } from '../../../../models/watch-shape';
import { isLight } from '../../../../models/panel-colours';
import { useStore } from '../../../../services/store/store.context';
import { usePicture } from '../../../../../../paf/plugins/settings/app/pictures/source';
import { PanelPicture } from '../../../../components/panel-picture/panel-picture.component.tsx';
import { headerBar, layoutTheme, placedPicture, roundInset } from '../../../../components/panel-picture/panel-picture.ts';
import { spotTarget } from '../../../../../../paf/plugins/settings/app/target';
import { barePicture, cellsOf, openSpots } from './watch-preview.ts';
import './watch-preview.component.scss';

/** Whether the main pointer is a mouse or a trackpad, which drags at once rather than after a hold as a finger does. */
function finePointer(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(pointer: fine)').matches;
}

interface Props {
  watchRef: RefObject<HTMLDivElement>;
  /** How many page pixels to a watch pixel, which the card's width can bring down. */
  scale: number;
  /** Whether the pin keeps the watch in view, which only an upright phone draws. */
  pinned: boolean;
  drag: DragState | null;
  onPress: (source: DragSource, event: PointerEvent) => void;
  /** A click, which opens the panel's editor unless a pointer tap already did. */
  onActivate: (source: DragSource, event?: MouseEvent) => void;
  /** Opens the picker for an open spot, by its top left cell. */
  onOpenSlot: (row: number, col: number) => void;
  /** The panel a tapped tile just put on the watch, which pulses once where it landed, or null. */
  landed: string | null;
}

/**
 * The watch with the open layout on it.
 *
 * @param props The watch's ref, its scale, whether it is pinned, the drag, what a press, a click, and a tap
 * on an open spot do, and the panel that just landed.
 * @return The watch.
 */
export function WatchPreview({ watchRef, scale, pinned, drag, onPress, onActivate, onOpenSlot, landed }: Props) {
  const store = useStore();
  const { face, doc, state, shape, change } = store;
  const layout = doc.layouts[state.open];
  const bare = usePicture(barePicture(face, shape, layout.theme, layout.style));
  const target = drag && drag.moved ? drag.target : null;
  const moving = drag && drag.moved && drag.source.type === 'move' ? drag.source.block.id : null;
  // the open spots step aside while something is dragged, so the drop target shows clear
  const spots = drag && drag.moved ? [] : openSpots(face, layout.blocks);
  const bar = headerBar(face, layout.blocks);
  const picking = state.sheet === 'pick' && state.pickAt && !state.pickAt.swap ? state.pickAt : null;

  const press = (block: Placed, event: PointerEvent) => {
    const rect = watchRef.current ? watchRef.current.getBoundingClientRect() : null;
    const grabRow = rect ? shape.cellAt((event.clientX - rect.left) / scale, (event.clientY - rect.top) / scale).r - block.row : 0;

    // a finger's tap opens the sheet as it lifts, before the browser would focus the panel, so the panel takes
    // the focus as it is pressed. the sheet then hands the focus back to it as it closes, as it does for a mouse
    (event.currentTarget as HTMLElement | null)?.focus({ preventScroll: true });
    onPress({ type: 'move', block, grabRow: Math.max(0, Math.min(block.h - 1, grabRow)) }, event);
  };

  return (
    <div class={'watch-preview' + (pinned ? ' is-pinned' : '')}>
      {/* over the watch, so the gap a tile crosses from the palette up to the watch stays short and empty.
          one line, so the watch and the first tiles fit the first screen. pinned, it goes, so the riding card
          stays small. a face's own line on where it takes panels follows on a line of its own */}
      {!pinned && (
        <div class="watch-preview-help">
          <p>{finePointer() ? 'Click to edit. Drag to move or remove.' : 'Tap to edit. Hold, then drag to move or remove.'}</p>
          {face.hint && <p>{face.hint}</p>}
        </div>
      )}
      <div
        class={'watch-preview-screen' + (isLight(layoutTheme(face, doc, state.open)) ? ' is-light' : '') + (shape.round ? ' is-round' : '')}
        ref={watchRef}
        style={{ width: shape.width * scale, height: shape.height * scale, backgroundImage: bare ? `url(${bare})` : undefined, '--watch-scale': scale }}
        role="group"
        aria-label="The watch. Drag a tile onto it, or drag a panel to move it."
        // a held finger starts a drag here, so the phone's own long press menu stays away
        onContextMenu={(event) => event.preventDefault()}
      >
        {cellsOf(face, shape).map((cell) => (
          <span key={cell.row + '-' + cell.col} class={'watch-preview-cell' + (cell.own ? ' is-own' : '')} style={scaled(cell.box, scale)} />
        ))}
        {spots.map((spot) => {
          const box = shape.rect(spot.row, spot.col, spot.w, spot.h);
          const hit = spotTarget(box, scale);
          const drawn = scaled(box, scale);
          // on the round watch the words sit in the part of the spot the ring leaves, which has no header
          const cut = shape.round ? roundInset(shape.round, spot, false, bar) : null;
          const side = spot.col === 0 ? 'left' : 'right';
          const picked = picking && picking.row === spot.row && picking.col === spot.col;

          return (
            <button
              key={'spot-' + spot.row + '-' + spot.col}
              type="button"
              class={'watch-preview-spot' + (picked ? ' is-picked' : '')}
              style={{ ...hit }}
              aria-label={`Open slot, row ${spot.row + 1} ${side}. Tap to pick a panel for it.`}
              onClick={() => onOpenSlot(spot.row, spot.col)}
            >
              <span
                class="watch-preview-spot-box"
                style={{ left: drawn.left - hit.left, top: drawn.top - hit.top, width: drawn.width, height: drawn.height, paddingLeft: cut ? cut.left * scale : undefined, paddingRight: cut ? cut.right * scale : undefined, paddingTop: cut ? cut.top * scale : undefined, paddingBottom: cut ? cut.bottom * scale : undefined }}
              >
                + Open Slot
              </span>
            </button>
          );
        })}
        {target && <span class={'watch-preview-target' + (target.ok ? ' is-ok' : ' is-blocked')} style={scaled(shape.rect(target.row, target.col, target.w, target.h), scale)} />}
        {layout.blocks.map((block) => {
          const box = scaled(shape.rect(block.row, block.col, block.w, block.h), scale);
          const panel = block.plugin ? doc.library.find((each) => each.id === block.plugin) : undefined;
          const name = panel ? panel.name : (face.data.modules.find((module) => module.value === block.module) || { label: 'Panel' }).label;

          return (
            <button
              key={block.id}
              type="button"
              class={'watch-preview-panel' + (state.selected === block.id ? ' is-selected' : '') + (moving === block.id ? ' is-moving' : '') + (landed === block.id ? ' is-landed' : '')}
              style={box}
              aria-label={`${name}, ${sizeKey(block.w, block.h)}. Tap to edit, drag to move.`}
              aria-pressed={state.selected === block.id}
              onPointerDown={(event) => press(block, event as unknown as PointerEvent)}
              onClick={(event) => onActivate({ type: 'move', block, grabRow: 0 }, event as unknown as MouseEvent)}
              onKeyDown={(event) => {
                if (event.key === 'Delete' || event.key === 'Backspace') {
                  change({ type: 'remove', layout: state.open, id: block.id });
                }
              }}
            >
              <PanelPicture picture={placedPicture(store, block, state.open, bar)} width={box.width} height={box.height} />
            </button>
          );
        })}
        {/* the round face's rim goes over the panels, since their pictures are square */}
        {shape.round && bare && <span class="watch-preview-rim" style={{ backgroundImage: `url(${bare})` }} />}
      </div>
    </div>
  );
}

/**
 * The pin in the watch card's header: it keeps the watch in view while the palette scrolls. It sits up
 * there rather than under the watch, where a tile dragged up onto the watch would pass over it.
 *
 * @return The pin.
 */
export function WatchPin() {
  const { doc, set } = useStore();

  return (
    <button type="button" class="watch-preview-pin" aria-pressed={doc.pin} aria-label="Keep the watch in view" title={doc.pin ? 'The watch stays in view. Tap to let it scroll.' : 'Keep the watch in view'} onClick={() => set(withPin(!doc.pin))}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 3h6l-1 6 3 3v2h-4v6l-1 1-1-1v-6H7v-2l3-3z" />
      </svg>
      <span>{doc.pin ? 'Pinned' : 'Pin'}</span>
    </button>
  );
}
