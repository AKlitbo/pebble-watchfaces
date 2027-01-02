/**
 * The panels to add, right under the watch, on the shell's tile palette: the size tabs, then the category
 * chips, then the tiles, then the count line. A tap on a tile places it in the first free spot, and a drag
 * drops it where the ghost snaps. An empty layout gets the face's starters over it.
 */

import type { DragSource } from '../../drag';
import { ALL_GROUP, COMPLICATIONS_CHIP, PLUGIN_GROUP } from '../../../../models/catalogue';
import { SIZE_PX } from '../../../../models/grid-spots';
import { sizeText, spanOf } from '../../../../../../paf/plugins/settings/app/plugins/model';
import { useStore } from '../../../../services/store/store.context';
import { PanelPicture } from '../../../../components/panel-picture/panel-picture.component.tsx';
import { layoutTheme, pluginPicture } from '../../../../components/panel-picture/panel-picture.ts';
import { tileTap, usePalette } from './palette.ts';
import type { PaletteTile } from './palette.ts';
import { TilePalette } from '../../../../../../paf/plugins/settings/app/components/tile-palette/tile-palette.component.tsx';
import type { SizeKey } from '../../../../models/panel.models';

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
  const { face, doc, state, catalogue, dispatch, shape } = useStore();
  const theme = layoutTheme(face, doc, state.open);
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
    <TilePalette<PaletteTile>
      start={palette.empty ? { text: 'This layout is empty. Start from one of these, or tap a tile below.', items: palette.starters, pick: palette.start } : undefined}
      sizes={palette.sizes.map((each) => ({ key: each.key, label: each.label, span: sizeText(each.key) }))}
      size={palette.size}
      pickSize={(key) => palette.pickSize(key as SizeKey)}
      chips={palette.chips.map((chip) => ({
        name: chip.name,
        label: chipName(chip.name),
        iconSvg: chip.iconSvg,
        iconColor: chip.iconColor,
        icon: chip.icon,
        count: chip.name === COMPLICATIONS_CHIP ? { value: palette.unplaced, spoken: palette.unplaced + ' to place' } : undefined,
      }))}
      chip={palette.chip}
      pickChip={palette.pickChip}
      action={palette.plugins ? { label: '+ New Plugin Panel', onClick: palette.newPanel } : undefined}
      noRoom={palette.noRoom}
      wide={wide}
      aspect={px.width + ' / ' + px.height}
      tiles={palette.tiles}
      empty={palette.plugins && palette.noOwnPanels ? 'No plugin panels yet.' : 'Nothing here comes in ' + sizeText(palette.size) + '.'}
      view={(tile) => {
        // a tile with no spot to go to stays focusable, and its name carries the line over the tiles
        const noRoom = palette.noRoom !== null && !tile.placed && !tile.reason;

        return {
          key: tile.key,
          title: sizeText(tile.title),
          spoken: (tile.spoken || tile.title) + (tile.placed ? ', on this layout' : '') + (noRoom ? '. ' + palette.noRoom : '') + (tile.reason ? '. ' + tile.reason : ''),
          picture: tile.picture ? (
            <PanelPicture picture={tile.picture} width={px.width} height={px.height} fill />
          ) : tile.panel ? (
            <PanelPicture picture={pluginPicture(tile.panel, catalogue, theme, shape.round !== null)} width={px.width} height={px.height} fill />
          ) : null,
          placed: tile.placed,
          reason: tile.reason,
          noRoom,
        };
      }}
      onPress={press}
      onActivate={activate}
      // the line says what the number counts, and the button how many All would show
      status={{
        text: palette.chip === ALL_GROUP.name ? panelCount(palette.total) : panelCount(palette.tiles.length) + ' in ' + chipName(palette.chip),
        all:
          palette.chip !== ALL_GROUP.name
            ? {
              label: (
                <>
                  Show All {palette.total} Panels
                </>
              ),
              onClick: palette.showAll,
            }
            : undefined,
      }}
    />
  );
}
