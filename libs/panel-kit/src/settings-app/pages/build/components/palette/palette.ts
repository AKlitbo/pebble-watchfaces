/**
 * The palette's logic: the size picked, the chip each size has picked, and the tiles they offer. Each
 * size keeps its own chip, so going from Small to Big and back keeps Clock.
 *
 * On a face with Plugin panels the chips open on Complications then Plugins, and Complications is the one
 * a size opens on while the wearer has complications picked in the Pebble app that the open layout lacks and
 * has room for. Its count waits while the layout is full.
 */

import { useEffect } from 'preact/hooks';
import type { SizeKey } from '../../../../../pkjs/types';
import { complicationPanel, complicationReason, newComplicationPanel, tileReason } from '../../../../../../paf/plugins/settings/app/plugins/model';
import { PALETTE_GROUPS, PLUGIN_ICON } from '../../../../models/palette-groups';
import { GROUP_ICONS } from '../../../../../../paf/plugins/settings/app/components/tile-palette/group-icons';
import type { PanelDef } from '../../../../../../paf/ts/readings/plugin-panels';
import type { PaletteGroup } from '../../../../../../paf/plugins/settings/app/components/tile-palette/group-icons';
import { panelKitBudget, waitingPicks } from '../../../plugins/plugin-budget';
import { ALL_GROUP, COMPLICATIONS_CHIP, PLUGIN_GROUP, modulesFor, pictureOf } from '../../../../models/catalogue';
import { firstSpot } from '../../../../models/grid-spots';
import { ASSIGN_IT, complicationIs, isAssigned, stampedTile } from '../../../../../../paf/plugins/settings/app/plugins/plugin-view';
import { useStore } from '../../../../services/store/store.context';
import { isOnLayout, noRoomText, showsComplication } from '../../../../services/store/doc';
import type { Tile } from '../../../../services/store/doc';
import type { Store } from '../../../../services/store/store.context';
import { defaultPaint, layoutTheme, squarePicture } from '../../../../components/panel-picture/panel-picture.ts';
import type { Picture } from '../../../../components/panel-picture/panel-picture.ts';
import type { ModuleData } from '../../../../models/settings-data.models';

// the shared star, in the gold the Pebble app's complications wear
const COMPLICATIONS_GROUP: PaletteGroup = { name: COMPLICATIONS_CHIP, ...GROUP_ICONS.Complications };

/** One tile: what it places, what it says, its picture, and why it cannot be placed when it cannot. */
export interface PaletteTile {
  key: string;
  tile: Tile;
  title: string;
  /** What a screen reader says for it, when the title is cut short. */
  spoken?: string;
  /** A built-in panel's square picture in the layout's theme and its own Look colours, or null for none. */
  picture: Picture | null;
  /** A drawn panel standing in for a picture, for a Plugin panel or a complication. */
  panel?: PanelDef;
  /** Why it is greyed, or undefined for a tile that places. */
  reason?: string;
  /** Whether it already sits on the open layout. */
  placed: boolean;
}

/** What a tap on a tile already on the open layout says, since the layout takes each panel once. */
export const ALREADY_ON = 'Already on this layout.';

/** The chip each size has picked, by size. */
export type Chosen = Partial<Record<SizeKey, string>>;

/**
 * The chip a size shows: the one picked under it, or the size's default to start. A chip that offers
 * nothing at the size falls back to All, so a size never opens on an empty box.
 *
 * @param chosen The chip each size has picked.
 * @param size The size.
 * @param offered The chips the size offers.
 * @param fallback The chip a size opens on when nothing was picked under it.
 * @return The chip's name.
 */
export function chipFor(chosen: Chosen, size: SizeKey, offered: string[], fallback: string = offered[0]): string {
  const picked = chosen[size] || fallback || ALL_GROUP.name;

  return offered.includes(picked) ? picked : ALL_GROUP.name;
}

/**
 * The chip a size opens on: Complications while picked complications are missing from the open layout and it
 * has room for one, otherwise the face's first group.
 *
 * @param store The store.
 * @param chips The chips the size offers.
 * @param layout The open layout.
 * @return The chip's name.
 */
export function defaultChip(store: Pick<Store, 'face' | 'doc' | 'catalogue'>, chips: string[], layout: number): string {
  if (chips.includes(COMPLICATIONS_CHIP) && waitingPicks(store, layout).length > 0) {
    return COMPLICATIONS_CHIP;
  }

  return chips.find((chip) => chip !== COMPLICATIONS_CHIP && chip !== PLUGIN_GROUP) || ALL_GROUP.name;
}

/**
 * The chips that have something at a size, in order: Complications and Plugins on a face with Plugin
 * panels, then the face's groups that offer a panel at the size, then All.
 *
 * @param store The face and the panels the watch can show.
 * @param size The size.
 * @return The chips.
 */
export function chipsAt(store: Pick<Store, 'face' | 'offered'>, size: SizeKey): PaletteGroup[] {
  const groups = PALETTE_GROUPS.filter((group) => modulesFor(store.offered, size, group.name).length > 0);

  return [COMPLICATIONS_GROUP, { name: PLUGIN_GROUP, ...PLUGIN_ICON }, ...groups, ALL_GROUP];
}

/** The library's own panels at a size, the ones the Plugins chip offers. */
function ownPanelsAt(library: PanelDef[], size: SizeKey): PanelDef[] {
  return library.filter((panel) => panel.complication === undefined && panel.size === size && panel.id);
}

/**
 * The tiles a chip offers at a size. Complications offers the five complications, Plugins the library's
 * own panels at that size, and All every built-in panel then both of those.
 *
 * @param store The store.
 * @param size The size.
 * @param chip The chip.
 * @param layout The open layout, whose panels show dimmed.
 * @return The tiles.
 */
export function tilesFor(store: Pick<Store, 'face' | 'offered' | 'doc' | 'catalogue' | 'written'>, size: SizeKey, chip: string, layout: number): PaletteTile[] {
  const { face, doc, catalogue } = store;
  const { blocks } = doc.layouts[layout];
  const theme = layoutTheme(face, doc, layout);
  const builtIn = chip === COMPLICATIONS_CHIP || chip === PLUGIN_GROUP ? [] : modulesFor(store.offered, size, chip);
  const pictureAt = (module: ModuleData) => {
    const file = pictureOf(face.data, module, size);

    return file ? squarePicture(face.data, file, module.label, defaultPaint(face.data, doc, theme, module.value, size)) : null;
  };
  const tiles: PaletteTile[] = builtIn.map((module) => ({
    key: 'm' + module.value,
    tile: { kind: 'module', module: module.value, size },
    title: module.label,
    picture: pictureAt(module),
    // the watch draws a built-in panel once a layout, so one placed at any size marks every size
    placed: isOnLayout(blocks, module.value),
  }));

  const all = chip === ALL_GROUP.name;
  const budget = panelKitBudget(store);

  if (all || chip === COMPLICATIONS_CHIP) {
    for (let complication = 1; complication <= 5; complication++) {
      const panel = complicationPanel(doc.library, complication, size);
      // with no panel following it at the size yet, the tile draws the one a tap would make
      const stand = panel || newComplicationPanel(doc.library, complication, size, '');

      tiles.push({
        key: 'c' + complication,
        tile: stampedTile(catalogue, complication, size),
        // the tile is narrow, so it shows C1 and the full name is what a screen reader says
        title: 'C' + complication + ' · ' + complicationIs(catalogue, complication),
        spoken: 'Complication ' + complication + ', ' + complicationIs(catalogue, complication),
        picture: null,
        panel: stand,
        // an unassigned complication would only place an empty panel, so its tile says where to assign it
        reason: !isAssigned(catalogue, complication) ? ASSIGN_IT : complicationReason(doc.library, complication, size, budget),
        // a layout takes each complication once, so one on it at any size marks every size
        placed: showsComplication(doc, blocks, complication),
      });
    }
  }

  if (all || chip === PLUGIN_GROUP) {
    ownPanelsAt(doc.library, size).forEach((panel) => {
      tiles.push({
        key: 'p' + panel.id,
        tile: { kind: 'plugin', panel: panel.id as string },
        title: panel.name,
        picture: null,
        panel,
        reason: tileReason(panel, budget),
        placed: blocks.some((block) => block.plugin === panel.id),
      });
    });
  }

  return tiles;
}

/**
 * How many tiles All offers at a size, which the count line counts against: every built-in panel at the
 * size, then on a face with Plugin panels the five complications and the library's own panels at it.
 *
 * @param store The face, the panels the watch can show, and the Doc.
 * @param size The size.
 * @return The count.
 */
export function tileCount(store: Pick<Store, 'face' | 'offered' | 'doc'>, size: SizeKey): number {
  const builtIn = modulesFor(store.offered, size, ALL_GROUP.name).length;

  return builtIn + 5 + ownPanelsAt(store.doc.library, size).length;
}

/**
 * What a tap on a tile does. A tile that can go on places, and one that cannot answers with why, its own
 * reason first, then being on the layout already, then the watch having no room.
 *
 * @param tile The tile.
 * @param noRoom Why nothing of the size showing fits on the open layout, or null when something does.
 * @return 'place', or the words a toast shows.
 */
export function tileTap(tile: PaletteTile, noRoom: string | null): 'place' | { toast: string } {
  if (tile.reason) {
    return { toast: tile.reason };
  }

  if (tile.placed) {
    return { toast: ALREADY_ON };
  }

  return noRoom ? { toast: noRoom } : 'place';
}

/**
 * The palette for the open layout: the size and chip showing, their tiles, and what the empty state needs.
 *
 * @return The palette's state and the actions its view calls.
 */
export function usePalette() {
  const store = useStore();
  const { face, doc, state, change, dispatch } = store;
  const layout = state.open;
  const sizes = face.sizes;
  const size = state.palette.size || sizes[0].key;
  const chips = chipsAt(store, size);
  const names = chips.map((each) => each.name);
  const chip = chipFor(state.palette.chosen, size, names, defaultChip(store, names, layout));
  const opened = state.palette.chosen[size];

  // a size that opened on Complications keeps it, so placing the last pick never swaps the tiles under the finger
  useEffect(() => {
    if (chip === COMPLICATIONS_CHIP && !opened) {
      dispatch({ type: 'palette', size, chip });
    }
  }, [chip, size, opened]);

  const blocks = doc.layouts[layout].blocks;

  return {
    sizes,
    size,
    chips,
    chip,
    tiles: tilesFor(store, size, chip, layout),
    total: tileCount(store, size),
    plugins: chip === PLUGIN_GROUP,
    /** Whether the wearer has no plugin panels of their own at any size, which the empty Plugins chip says. */
    noOwnPanels: !doc.library.some((panel) => panel.complication === undefined && panel.id),
    /** How many picked complications the open layout lacks while it has room, which the Complications chip counts. */
    unplaced: waitingPicks(store, layout).length,
    /** Why no panel of the size showing fits anywhere on the open layout, or null when one does. */
    noRoom: firstSpot(face, blocks, size) === null ? noRoomText(face, size) : null,
    empty: blocks.length === 0,
    starters: face.starters,
    pickSize: (next: SizeKey) => dispatch({ type: 'palette', size: next }),
    pickChip: (name: string) => dispatch({ type: 'palette', size, chip: name }),
    showAll: () => dispatch({ type: 'palette', size, chip: ALL_GROUP.name }),
    newPanel: () => dispatch({ type: 'edit', id: 'new:' + size }),
    start: (starter: string) => change({ type: 'start', layout, starter }),
  };
}
