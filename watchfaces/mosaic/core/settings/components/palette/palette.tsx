/**
 * The panels to add, right under the watch: the size tabs, then the category chips, then the tiles, then
 * the count line. A tap on a tile places it in the first free spot, and a drag drops it where the ghost
 * snaps. An empty layout gets the face's starters over it.
 */

import type { DragSource } from '../../drag';
import { ALL_GROUP, COMPLICATIONS_CHIP, PLUGIN_GROUP } from '../../model/catalogue';
import { SIZE_PX, sizeText, spanOf } from '../../model/grid';
import { useStore } from '../../store/context';
import { PanelPicture } from '../panel-picture/panel-picture.tsx';
import { pluginPicture } from '../panel-picture/panel-picture.ts';
import { tileTap, usePalette } from './palette.ts';
import type { PaletteTile } from './palette.ts';
import './palette.scss';

interface Props {
  onPress: (source: DragSource, event: PointerEvent) => void;
  /** A click, which places the tile in the first free spot unless a pointer tap already did. */
  onActivate: (source: DragSource, event?: MouseEvent) => void;
}

/** The short name a chip shows. Plugins & Complications is two chips here, so its own half reads Plugins. */
function chipName(name: string): string {
  return name === PLUGIN_GROUP ? 'Plugins' : name;
}

/** A count of panels in words, `1 panel` or `5 panels`. */
function panelCount(count: number): string {
  return count + (count === 1 ? ' panel' : ' panels');
}

/**
 * The palette under the watch.
 *
 * @param props What a press and a click on a tile do.
 * @return The palette.
 */
export function Palette({ onPress, onActivate }: Props) {
  const palette = usePalette();
  const { doc, state, catalogue, dispatch, shape } = useStore();
  const theme = doc.layouts[state.open].theme;
  const wide = spanOf(palette.size).w === 4;
  const px = SIZE_PX[palette.size];

  const sourceOf = (tile: PaletteTile): DragSource | null => {
    if (tileTap(tile, palette.noRoom) !== 'place') {
      return null;
    }

    const span = spanOf(palette.size);

    return { type: 'new', tile: tile.tile, w: span.w, h: span.h };
  };
  const press = (tile: PaletteTile, event: PointerEvent) => {
    const source = sourceOf(tile);

    if (source) {
      onPress(source, event);
    }
  };
  // a tile that cannot go on still answers a tap with why, such as a complication left unassigned, a panel
  // already on the layout, or a watch with no room for the size
  const activate = (tile: PaletteTile, event: MouseEvent) => {
    const source = sourceOf(tile);
    const tap = source ? null : tileTap(tile, palette.noRoom);

    if (source) {
      onActivate(source, event);
    } else if (tap && tap !== 'place') {
      dispatch({ type: 'toast', text: tap.toast });
    }
  };

  return (
    <div class="palette">
      {palette.empty && palette.starters.length > 0 && (
        <div class="palette-start">
          <p class="palette-start-text">This layout is empty. Start from one of these, or tap a tile below.</p>
          <div class="palette-start-list" role="group" aria-label="Start from">
            {palette.starters.map((starter) => (
              <button key={starter.id} type="button" class="palette-start-chip" onClick={() => palette.start(starter.id)}>
                {starter.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div class="palette-sizes" role="group" aria-label="Panel size">
        {palette.sizes.map((each) => (
          <button key={each.key} type="button" class={'palette-size' + (each.key === palette.size ? ' is-picked' : '')} aria-pressed={each.key === palette.size} onClick={() => palette.pickSize(each.key)}>
            {each.label}
            <span class="palette-size-key">{sizeText(each.key)}</span>
          </button>
        ))}
      </div>
      <div class="palette-box">
        <div class="palette-chips" role="group" aria-label="Kind of panel">
          {palette.chips.map((chip) => (
            <button key={chip.name} type="button" class="palette-chip" aria-pressed={chip.name === palette.chip} onClick={() => palette.pickChip(chip.name)}>
              {chip.iconSvg ? (
                <svg class="palette-chip-icon" viewBox="0 0 24 24" aria-hidden="true" style={{ color: chip.name === palette.chip ? undefined : chip.iconColor }} dangerouslySetInnerHTML={{ __html: chip.iconSvg }} />
              ) : (
                <span aria-hidden="true">{chip.icon}</span>
              )}
              <span>{chipName(chip.name)}</span>
              {chip.name === COMPLICATIONS_CHIP && palette.unplaced > 0 && (
                <span class="palette-chip-count" aria-label={palette.unplaced + ' to place'}>
                  {palette.unplaced}
                </span>
              )}
            </button>
          ))}
        </div>

        {palette.plugins && (
          <button type="button" class="palette-new" onClick={palette.newPanel}>
            + New Plugin Panel
          </button>
        )}

        {palette.noRoom && palette.tiles.length > 0 && <p class="palette-room">{palette.noRoom}</p>}

        {/* a held finger starts a drag on a tile, so the phone's own long press menu stays away */}
        <div class={'palette-tiles' + (wide ? ' is-wide' : '')} role="group" aria-label="Drag one onto the watch, or tap it to add it" onContextMenu={(event) => event.preventDefault()}>
          {palette.tiles.length === 0 && <p class="palette-empty">{palette.plugins && palette.noOwnPanels ? 'No plugin panels yet.' : 'Nothing here comes in ' + sizeText(palette.size) + '.'}</p>}
          {palette.tiles.map((tile) => {
            // a tile with no spot to go to stays focusable, and its name carries the line over the tiles
            const noRoom = palette.noRoom !== null && !tile.placed && !tile.reason;
            const kind = (tile.placed ? ' is-placed' : '') + (tile.reason ? ' is-disabled' : '') + (noRoom ? ' is-no-room' : '');
            const spoken = (tile.spoken || tile.title) + (tile.placed ? ', on this layout' : '') + (noRoom ? '. ' + palette.noRoom : '') + (tile.reason ? '. ' + tile.reason : '');

            return (
              <button key={tile.key} type="button" class={'palette-tile' + kind} aria-label={spoken} aria-disabled={tile.reason ? 'true' : undefined} title={tile.reason} onPointerDown={(event) => press(tile, event as unknown as PointerEvent)} onClick={(event) => activate(tile, event as unknown as MouseEvent)}>
                <span class="palette-tile-face" style={{ aspectRatio: px.width + ' / ' + px.height }}>
                  {tile.picture ? (
                    <PanelPicture picture={tile.picture} width={px.width} height={px.height} fill />
                  ) : tile.panel ? (
                    <PanelPicture picture={pluginPicture(tile.panel, catalogue, theme, shape.round !== null)} width={px.width} height={px.height} fill />
                  ) : null}
                </span>
                <span class="palette-tile-name">
                  <span class="palette-tile-title">{sizeText(tile.title)}</span>
                  {/* beside the name rather than over the picture, so it never covers the panel's readout.
                      the tile's name already says it is on the layout to a screen reader */}
                  {tile.placed && (
                    <span class="palette-tile-on" aria-hidden="true">
                      ✓ On
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div class="palette-status">
          {/* the line says what the number counts, and the button how many All would show */}
          <span>{palette.chip === ALL_GROUP.name ? panelCount(palette.total) : panelCount(palette.tiles.length) + ' in ' + chipName(palette.chip)}</span>
          {palette.chip !== ALL_GROUP.name && (
            <button type="button" class="palette-all" onClick={palette.showAll}>
              Show All {palette.total} Panels
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
