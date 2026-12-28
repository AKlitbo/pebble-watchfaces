/**
 * Everything the wearer edits, as one plain value, and the changes they can make to it.
 *
 * The store keeps one Doc and swaps it for a new one on every change, so undo and redo are a list of
 * earlier Docs. Each change here is a plain function of the Doc, which is what lets the specs run
 * them without a page.
 */

import type { Block, SizeKey } from '../../pkjs/types';
import type { ColorMap, ColorRecord, FlagMap } from '../types';
import { ROLE_NONE, cleanName } from '../layout/library';
import { sizesLine, takesSize } from '../layout/fit';
import type { LayoutRole } from '../layout/library';
import { setFlag } from '../theme/codec';
import { LIBRARY_FULL, NUMBERS_FULL, PANEL_NUMBERS, complicationPanel, copyName, newComplicationPanel, newPanelId, resized } from '../plugin/model';
import { LIBRARY_MAX, PANEL_FIELDS, shareComplicationGauge } from '../../../paf/ts/readings/plugin-panels';
import type { PanelDef } from '../../../paf/ts/readings/plugin-panels';
import type { PickStamp } from '../model/plugin-view';
import type { FaceSetup } from '../face';
import type { SettingValue } from '../data';
import { firstSpot, sizeLabel, sizeText, spanOf } from '../model/grid';
import { sizeKey } from '../layout/grid';
import { moduleOf } from '../model/catalogue';
import { THEME_MONO } from '../model/colours';
import { placedPanels } from '../model/budget';

/** A panel on a layout. A Plugin panel also names the library panel it shows. */
export interface Placed extends Block {
  id: string;
  plugin?: string;
}

export interface LayoutDoc {
  blocks: Placed[];
  /** What the wearer called it, or empty for its number. */
  name: string;
  theme: number;
  /**
   * A layout read with the old Custom theme, held here as Mono Dark. The save writes it back as
   * Custom until the wearer picks a theme, since the watch only shows an old Look string's colours under Custom
   * until the page's first save reaches it.
   */
  fromCustom?: boolean;
}

/**
 * A panel in the Plugin panel library. A complication panel also keeps the pick it was made for, which
 * rides in the library text on the phone and never in the watch's stores or an export.
 */
export type LibraryPanel = PanelDef & {
  /** The pick this variation was made or last saved for, which its warning goes by. */
  madeFor?: PickStamp;
};

export interface Doc {
  layouts: LayoutDoc[];
  day: number;
  night: number;
  quiet: number;
  /** The Plugin panel library, each with its id. */
  library: LibraryPanel[];
  colors: ColorMap;
  headerless: FlagMap;
  borderless: FlagMap;
  settings: Record<string, SettingValue>;
  pin: boolean;
}

/** What a palette tile or an Add row places. */
export type Tile =
  | { kind: 'module'; module: number; size: SizeKey }
  | { kind: 'plugin'; panel: string }
  | { kind: 'complication'; complication: number; size: SizeKey; /** The pick a panel the tile makes is stamped with. */ madeFor?: PickStamp };

/** The part of a library panel's look the placed-panel sheet and the Look page change. */
export type PanelLook = Partial<Pick<PanelDef, 'header' | 'border' | 'colours'>>;

/** Keeping the watch in view or letting it scroll. The store sets it on every Doc in the history, so undo leaves it alone. */
export type PinChange = { type: 'pin'; on: boolean };

/** A change to the Doc. Every one of them goes on the undo list. */
export type Change =
  | { type: 'place'; layout: number; tile: Tile; row: number; col: number }
  | { type: 'add'; layout: number; tile: Tile; /** The toast's line once it goes on, for a place made away from the watch. */ note?: string }
  | { type: 'swap'; layout: number; id: string; tile: Tile }
  | { type: 'move'; layout: number; id: string; row: number; col: number }
  | { type: 'remove'; layout: number; id: string }
  | { type: 'resize'; layout: number; id: string; size: SizeKey }
  | { type: 'start'; layout: number; starter: string }
  | { type: 'clear'; layout: number }
  | { type: 'rename'; layout: number; name: string }
  | { type: 'theme'; layout: number; theme: number }
  | { type: 'role'; role: LayoutRole; layout: number }
  | { type: 'setting'; key: string; value: SettingValue }
  | { type: 'reset'; values: Record<string, SettingValue>; note: string }
  | { type: 'colours'; module: number; record: ColorRecord }
  | { type: 'appearance'; colors: ColorMap; headerless: FlagMap; borderless: FlagMap }
  /** The colours reading an older Look string left off, put back beside the ones on Look. */
  | { type: 'bringBack'; colors: ColorMap }
  | { type: 'importLayout'; layout: number; blocks: Placed[]; /** The toast's line, when it is not an import from the share sheet. */ note?: string }
  | { type: 'flag'; module: number; size: string; flag: 'header' | 'border'; on: boolean }
  | { type: 'savePanel'; panel: LibraryPanel }
  /** A new panel saved and placed at a spot as one undo step. */
  | { type: 'savePlace'; panel: LibraryPanel; layout: number; row: number; col: number }
  | { type: 'panelLook'; id: string; look: PanelLook }
  | { type: 'duplicatePanel'; id: string }
  | { type: 'deletePanel'; id: string }
  | { type: 'library'; library: LibraryPanel[]; note?: string };

/** What a change did, beside the new Doc: a placed panel to open, or a line for the toast. */
export interface Outcome {
  doc: Doc;
  placed?: string;
  note?: string;
}

let counter = 0;

/** A short id for a placed panel, unique for this page. */
function placedId(): string {
  counter += 1;

  return 'b' + counter;
}

/**
 * A layout's blocks as the face reads them, each with an id of its own.
 *
 * @param blocks The blocks.
 * @return The blocks with their ids.
 */
export function placedFrom(blocks: Block[]): Placed[] {
  return blocks.map((block) => ({ ...block, id: placedId() }));
}

/** A copy of the Doc with one layout swapped for a new one. */
function withLayout(doc: Doc, index: number, change: Partial<LayoutDoc>): Doc {
  return { ...doc, layouts: doc.layouts.map((layout, each) => (each === index ? { ...layout, ...change } : layout)) };
}

/** The size a tile places at: its own, or the library panel's. */
function tileSize(doc: Doc, tile: Tile): SizeKey | null {
  if (tile.kind === 'plugin') {
    const panel = doc.library.find((each) => each.id === tile.panel);

    return panel ? panel.size : null;
  }

  return tile.size;
}

/**
 * The block a tile makes at a spot, and the library as it stands once the tile is placed. A
 * complication tile reuses the library's panel following that complication at that size, or makes one.
 */
function blockFor(face: FaceSetup, doc: Doc, tile: Tile, row: number, col: number): { block: Placed; library: LibraryPanel[] } | null {
  const size = tileSize(doc, tile);

  if (!size) {
    return null;
  }

  const span = spanOf(size);
  const block: Placed = { id: placedId(), module: 0, row, col, w: span.w, h: span.h };
  const firstId = face.data.pluginFirstId;

  if (tile.kind === 'module') {
    return { block: { ...block, module: tile.module }, library: doc.library };
  }

  if (firstId === null) {
    return null;
  }

  if (tile.kind === 'plugin') {
    return { block: { ...block, module: firstId, plugin: tile.panel }, library: doc.library };
  }

  const found = complicationPanel(doc.library, tile.complication, size);

  if (found && found.id) {
    return { block: { ...block, module: firstId, plugin: found.id }, library: doc.library };
  }

  // a complication with no panel at this size makes one, which a full library has no room for
  if (doc.library.length >= LIBRARY_MAX) {
    return null;
  }

  const made: LibraryPanel = newComplicationPanel(doc.library, tile.complication, size, newPanelId(doc.library));

  if (tile.madeFor) {
    made.madeFor = tile.madeFor;
  }

  return { block: { ...block, module: firstId, plugin: made.id }, library: doc.library.concat([made]) };
}

// the watch draws a built-in panel once per layout, so a second copy is refused, as on the Clay page. a
// plugin panel goes on once too, since a copy reads the same slots and only shows the same readings twice
const ALREADY_PLACED = 'That panel is already on this layout.';

/** The reason a complication cannot go on a layout that already shows it at some size. */
export const COMPLICATION_PLACED = 'That complication is already on this layout.';

/**
 * The complication a tile's panel follows: its own for a complication tile, and for a plugin tile, the one
 * its library panel follows. A tile that follows none gives undefined.
 */
function tileComplication(doc: Doc, tile: Tile): number | undefined {
  if (tile.kind === 'complication') {
    return tile.complication;
  }

  const panel = tile.kind === 'plugin' ? doc.library.find((each) => each.id === tile.panel) : undefined;

  return panel ? panel.complication : undefined;
}

/**
 * Whether a complication already shows on a layout, in any of its variations. Every variation reads the
 * one slot, so a second copy would only show the same reading twice, and a layout takes each complication
 * once the way it takes a built-in panel once.
 *
 * @param doc The Doc, for its library.
 * @param blocks The layout's blocks.
 * @param complication The complication, 1 to 5.
 * @return Whether a block on the layout follows it.
 */
export function showsComplication(doc: Doc, blocks: Placed[], complication: number): boolean {
  return blocks.some((block) => block.plugin !== undefined && doc.library.some((panel) => panel.id === block.plugin && panel.complication === complication));
}

/**
 * Whether a tile would put a second copy of a panel on a layout: a built-in panel, or a plugin panel, both of
 * which a layout takes once.
 *
 * @param blocks The layout's blocks.
 * @param tile The tile.
 * @return Whether the layout already has the tile's panel.
 */
export function alreadyOn(blocks: Placed[], tile: Tile): boolean {
  if (tile.kind === 'module') {
    return isOnLayout(blocks, tile.module);
  }

  return tile.kind === 'plugin' && blocks.some((block) => block.plugin === tile.panel);
}

/** Whether a tile would put a second copy of a complication on a layout. */
function secondCopy(doc: Doc, blocks: Placed[], tile: Tile): boolean {
  const complication = tileComplication(doc, tile);

  return complication !== undefined && showsComplication(doc, blocks, complication);
}

/** The reason a panel cannot go on for want of a free spot. */
export const NO_ROOM = 'No room on the watch. Swap or remove a panel first.';

/**
 * Why a panel at a size cannot go on for want of a free spot. The face's smallest size has nothing smaller
 * to pick, so only a bigger size adds that to the line. A size the face does not take never has a spot, so
 * the line names the sizes it does.
 *
 * @param face The face, for its name and sizes.
 * @param size The size.
 * @return The reason.
 */
export function noRoomText(face: Pick<FaceSetup, 'name' | 'sizes'>, size: SizeKey): string {
  if (!takesSize(face, size)) {
    return sizesLine(face);
  }

  const area = (key: SizeKey) => spanOf(key).w * spanOf(key).h;
  const smallest = Math.min(...face.sizes.map((each) => area(each.key)));

  return area(size) > smallest ? NO_ROOM + ' Or pick a smaller size.' : NO_ROOM;
}

/**
 * What a layout is called, its own name or its number, as the Clay page names it.
 *
 * @param doc The Doc.
 * @param index The layout.
 * @return The name.
 */
export function layoutName(doc: Doc, index: number): string {
  return doc.layouts[index].name || 'Layout ' + (index + 1);
}

/**
 * The toast's line for a panel placed away from the watch, where the wearer cannot see it land.
 *
 * @param doc The Doc, for the layout's name.
 * @param layout The layout it went on.
 * @param name What the panel is called, such as `Complication 2`.
 * @return The line, such as `Placed Complication 2 on Day`.
 */
export function placedLine(doc: Doc, layout: number, name: string): string {
  return 'Placed ' + name + ' on ' + layoutName(doc, layout);
}

/**
 * Whether a built-in panel already sits on a layout. A Plugin panel can go on more than once.
 *
 * @param blocks The layout's blocks.
 * @param module The panel's id.
 * @return True when it is on the layout.
 */
export function isOnLayout(blocks: Placed[], module: number): boolean {
  return blocks.some((block) => block.module === module && !block.plugin);
}

/** Whether a block fits on a layout, by the face's own rule. */
function fits(face: FaceSetup, blocks: Placed[], row: number, col: number, w: number, h: number, ignore?: string): boolean {
  const ignoreIdx = ignore === undefined ? undefined : blocks.findIndex((block) => block.id === ignore);

  return face.canPlace(blocks, row, col, w, h, ignoreIdx);
}

/** Whether a change to one panel's library entry would leave it at a size a placed block cannot follow. */
function placedSizeChanged(doc: Doc, panel: PanelDef): boolean {
  const before = doc.library.find((each) => each.id === panel.id);

  return Boolean(before) && before?.size !== panel.size && doc.layouts.some((layout) => layout.blocks.some((block) => block.plugin === panel.id));
}

/** How many blocks across every layout show a library panel. */
function placements(doc: Doc, id: string): number {
  return doc.layouts.reduce((count, layout) => count + layout.blocks.filter((block) => block.plugin === id).length, 0);
}

/**
 * The sizes a placed plugin panel can change to from its sheet, its own among them. A complication takes
 * every size, since it has a variation at each or makes one. Any other plugin panel changes size only while
 * one block on one layout places it, since every block follows the library panel's size, and only to a size
 * that holds all its fields, so a size chip never cuts one.
 *
 * @param doc The Doc.
 * @param id The library panel's id.
 * @return The sizes, or none for a panel the library lacks.
 */
export function panelSizes(doc: Doc, id: string): SizeKey[] {
  const panel = doc.library.find((each) => each.id === id);

  if (!panel) {
    return [];
  }

  const sizes = Object.keys(PANEL_FIELDS) as SizeKey[];

  if (panel.complication !== undefined) {
    return sizes;
  }

  const fields = panel.from ? panel.from.fields.length : 0;

  return placements(doc, id) === 1 ? sizes.filter((size) => size === panel.size || PANEL_FIELDS[size] >= fields) : [panel.size];
}

/**
 * The library panel a placed plugin panel shows at a new size, and the library once it does. A complication
 * moves to its variation at that size, or to a copy of the one it shows made at that size, so the copy keeps
 * its colours, border, header, and gauge. Any other plugin panel just takes the size. A one-row size always
 * draws Big, and a two-row size keeps the style the panel has.
 */
function panelAt(doc: Doc, id: string, size: SizeKey): { plugin: string; library: LibraryPanel[] } | { note?: string } {
  const panel = doc.library.find((each) => each.id === id);

  if (!panel || !panelSizes(doc, id).includes(size)) {
    return {};
  }

  if (panel.complication === undefined) {
    return { plugin: id, library: doc.library.map((each) => (each.id === id ? resized(each, size) : each)) };
  }

  const found = complicationPanel(doc.library, panel.complication, size);
  const staysPlaced = placements(doc, id) > 1;

  // the variation it leaves keeps its watch number where it stays, so a variation placed nowhere yet needs a
  // number of its own, which the watch may have none of
  if (staysPlaced && !(found && found.id && placements(doc, found.id) > 0) && placedPanels(doc).size >= PANEL_NUMBERS) {
    return { note: NUMBERS_FULL };
  }

  // a variation already at that size keeps the look the wearer gave it, and so does the one it leaves
  if (found && found.id) {
    return { plugin: found.id, library: doc.library };
  }

  // the copy carries the look of the variation it leaves, so that one goes when nothing else places it, and
  // trying a few sizes never fills the library
  const rest = staysPlaced ? doc.library : doc.library.filter((each) => each.id !== id);

  if (rest.length >= LIBRARY_MAX) {
    return { note: LIBRARY_FULL };
  }

  // the id comes from the whole library, so the copy never takes the id of the variation that just went
  const made = resized({ ...panel, id: newPanelId(doc.library) }, size);

  // the copy takes a watch number of its own at the next save, so it never shares the one it was copied from
  delete made.number;

  return { plugin: made.id as string, library: rest.concat([made]) };
}

/** Where a placed panel's size changes, since the plugin editor leaves it alone. */
export const SIZE_ON_WATCH = 'Change its size from the panel on the watch.';

/** Why a plugin panel in more than one slot keeps its size, since every slot follows the one library panel. */
const PLACED_TWICE = 'A panel placed more than once keeps its size. Duplicate it to make one at another size.';

/**
 * What the plugin editor says about a placed panel's size. A complication, or a plugin panel in one slot, changes
 * size from its sheet, and a plugin panel in more than one slot only through a duplicate. A panel in one slot whose
 * fields fit no other size the face takes has no size to change to on its sheet, so the line says to remove
 * fields to make it one of the others.
 *
 * @param face The face, for the sizes it takes.
 * @param doc The Doc.
 * @param panel The library panel, or the editor's draft of it.
 * @return The line, or empty for a face with one size.
 */
export function sizeNote(face: Pick<FaceSetup, 'sizes'>, doc: Doc, panel: PanelDef): string {
  if (panel.complication !== undefined) {
    return SIZE_ON_WATCH;
  }

  if (placements(doc, panel.id as string) > 1) {
    return PLACED_TWICE;
  }

  const fields = panel.from ? panel.from.fields.length : 0;
  const others = face.sizes.filter((size) => size.key !== panel.size);

  if (others.length === 0) {
    return '';
  }

  return others.some((size) => PANEL_FIELDS[size.key] >= fields) ? SIZE_ON_WATCH : 'Remove fields to make it ' + others.map((size) => size.label).join(' or ') + '.';
}

/** The five colour channels, with the names a reset note gives them. */
const CHANNEL_NAMES: Array<[keyof ColorRecord, string]> = [
  ['accent', 'accent'],
  ['value', 'value'],
  ['icon', 'icon'],
  ['subtitle', 'sub'],
  ['background', 'background'],
];

/** A built-in panel's name as a note says it. */
function panelName(face: FaceSetup, module: number): string {
  const found = moduleOf(face.data, module);

  return found ? found.label : 'the panel';
}

/**
 * A placed panel's name as a note says it, so a toast after a swap, a resize, or a drag off the watch says
 * which panel it caught: a plugin or complication panel's own name, or a built-in panel's.
 */
function blockName(face: FaceSetup, library: readonly PanelDef[], block: Placed): string {
  const panel = block.plugin ? library.find((each) => each.id === block.plugin) : undefined;

  return panel ? panel.name : panelName(face, block.module);
}

/**
 * The note for a colour change that clears a channel the panel had set, such as Reset to Theme in the picker, so the
 * toast names it and offers Undo. One channel is named, and more than one reads as the panel's colours. A change
 * that only sets colours gets none.
 */
function resetNote(face: FaceSetup, before: ColorRecord | undefined, after: ColorRecord, module: number): string | undefined {
  // a record saved before the background existed has none, which reads as on the theme
  const cleared = CHANNEL_NAMES.filter(([channel]) => before && (before[channel] ?? null) !== null && (after[channel] ?? null) === null).map(([, name]) => name);

  if (cleared.length === 0) {
    return undefined;
  }

  if (cleared.length === 1) {
    return 'Reset ' + cleared[0] + ' on ' + panelName(face, module);
  }

  return 'Reset colours on ' + panelName(face, module);
}

/**
 * Applies one change.
 *
 * @param face The face, for its grid rules and starters.
 * @param doc The Doc as it stands.
 * @param change The change.
 * @return The new Doc, or the same one when the change was refused, with what it did.
 */
export function applyChange(face: FaceSetup, doc: Doc, change: Change): Outcome {
  switch (change.type) {
    case 'place': {
      const made = blockFor(face, doc, change.tile, change.row, change.col);
      const blocks = doc.layouts[change.layout].blocks;

      if (alreadyOn(blocks, change.tile)) {
        return { doc, note: ALREADY_PLACED };
      }

      if (secondCopy(doc, blocks, change.tile)) {
        return { doc, note: COMPLICATION_PLACED };
      }

      if (!made) {
        return { doc, note: change.tile.kind === 'complication' && doc.library.length >= LIBRARY_MAX ? LIBRARY_FULL : undefined };
      }

      if (!fits(face, blocks, change.row, change.col, made.block.w, made.block.h)) {
        return { doc };
      }

      const next = withLayout({ ...doc, library: made.library }, change.layout, { blocks: blocks.concat([made.block]) });

      return { doc: next, placed: made.block.id };
    }

    case 'add': {
      const size = tileSize(doc, change.tile);
      const blocks = doc.layouts[change.layout].blocks;
      const spot = size ? firstSpot(face, blocks, size) : null;

      if (!spot) {
        return { doc, note: size ? noRoomText(face, size) : NO_ROOM };
      }

      const outcome = applyChange(face, doc, { type: 'place', layout: change.layout, tile: change.tile, row: spot.row, col: spot.col });

      return change.note && outcome.doc !== doc ? { ...outcome, note: change.note } : outcome;
    }

    case 'swap': {
      const blocks = doc.layouts[change.layout].blocks;
      const old = blocks.find((each) => each.id === change.id);

      if (!old) {
        return { doc };
      }

      const rest = blocks.filter((each) => each.id !== change.id);

      if (alreadyOn(rest, change.tile)) {
        return { doc, note: ALREADY_PLACED };
      }

      // the panel going out is left out, so a swap can trade one variation of a complication for another
      if (secondCopy(doc, rest, change.tile)) {
        return { doc, note: COMPLICATION_PLACED };
      }

      // the new panel takes the old one's top left corner, and it has to fit there with the old one gone
      const made = blockFor(face, doc, change.tile, old.row, old.col);

      if (!made) {
        return { doc, note: change.tile.kind === 'complication' && doc.library.length >= LIBRARY_MAX ? LIBRARY_FULL : undefined };
      }

      if (!face.canPlace(rest, old.row, old.col, made.block.w, made.block.h)) {
        return { doc, note: 'That panel does not fit in this slot.' };
      }

      const swapped = blocks.map((each) => (each.id === change.id ? made.block : each));

      return { doc: withLayout({ ...doc, library: made.library }, change.layout, { blocks: swapped }), placed: made.block.id, note: 'Swapped in ' + blockName(face, made.library, made.block) };
    }

    case 'move': {
      const blocks = doc.layouts[change.layout].blocks;
      const block = blocks.find((each) => each.id === change.id);

      // a panel let go where it already sits changes nothing, so it leaves no undo step and sends nothing
      if (!block || (block.row === change.row && block.col === change.col) || !fits(face, blocks, change.row, change.col, block.w, block.h, block.id)) {
        return { doc };
      }

      const moved = blocks.map((each) => (each.id === change.id ? { ...each, row: change.row, col: change.col } : each));

      return { doc: withLayout(doc, change.layout, { blocks: moved }) };
    }

    case 'resize': {
      const blocks = doc.layouts[change.layout].blocks;
      const block = blocks.find((each) => each.id === change.id);
      const span = spanOf(change.size);
      // a full width panel starts at the left, so a panel growing to one moves over
      const col = span.w === 4 ? 0 : block ? block.col : 0;

      if (!block || sizeKey(block.w, block.h) === change.size) {
        return { doc };
      }

      if (!fits(face, blocks, block.row, col, span.w, span.h, block.id)) {
        return { doc, note: 'No room for that size here. Move the panel or make room first.' };
      }

      if (!block.plugin) {
        const sized = blocks.map((each) => (each.id === change.id ? { ...each, col, w: span.w, h: span.h } : each));

        return { doc: withLayout(doc, change.layout, { blocks: sized }) };
      }

      const moved = panelAt(doc, block.plugin, change.size);

      if (!('plugin' in moved)) {
        return { doc, note: moved.note };
      }

      const sized = blocks.map((each) => (each.id === change.id ? { ...each, col, w: span.w, h: span.h, plugin: moved.plugin } : each));
      const name = blockName(face, moved.library, { ...block, plugin: moved.plugin });

      return { doc: withLayout({ ...doc, library: moved.library }, change.layout, { blocks: sized }), note: 'Resized ' + name + ' to ' + sizeLabel(face, change.size) };
    }

    case 'remove': {
      const blocks = doc.layouts[change.layout].blocks;
      const gone = blocks.find((each) => each.id === change.id);

      if (!gone) {
        return { doc };
      }

      return { doc: withLayout(doc, change.layout, { blocks: blocks.filter((each) => each.id !== change.id) }), note: 'Removed ' + blockName(face, doc.library, gone) };
    }

    case 'start': {
      const preset = face.presets[change.starter];

      if (preset === undefined) {
        return { doc };
      }

      // a starter only names the face's own panels, so its blocks are read the same way a saved layout is
      const blocks = placedFrom(face.parse(preset).filter((block) => !isPluginModule(face, block.module)));
      const name = (face.starters.find((each) => each.id === change.starter) || { name: 'the starter' }).name;

      return { doc: withLayout(doc, change.layout, { blocks }), note: 'Started from ' + name };
    }

    case 'clear':
      return { doc: withLayout(doc, change.layout, { blocks: [] }), note: 'Cleared the layout' };

    case 'rename': {
      const name = cleanName(change.name);

      // a name that only gained a space at an end saves as it was, so it makes no undo step
      return { doc: name === doc.layouts[change.layout].name ? doc : withLayout(doc, change.layout, { name }) };
    }

    case 'theme': {
      const layout = doc.layouts[change.layout];

      // a layout carried over from Custom already reads as Mono, so picking Mono there keeps it written as
      // Custom, which the watch needs until the first save brings it the new Look string
      if (layout.fromCustom && change.theme === THEME_MONO) {
        return { doc };
      }

      return { doc: withLayout(doc, change.layout, { theme: change.theme, fromCustom: undefined }) };
    }

    case 'role': {
      // the day always has a layout, so it can be moved but never taken off
      if (change.role === 'day' && change.layout === ROLE_NONE) {
        return { doc };
      }

      return { doc: { ...doc, [change.role]: change.layout } };
    }

    case 'setting':
      return { doc: { ...doc, settings: { ...doc.settings, [change.key]: change.value } } };

    case 'reset': {
      // a reset with every value already at its default makes no undo step
      const same = Object.keys(change.values).every((key) => String(doc.settings[key]) === String(change.values[key]));

      return same ? { doc } : { doc: { ...doc, settings: { ...doc.settings, ...change.values } }, note: change.note };
    }

    case 'colours': {
      const before = doc.colors[change.module];
      const same = CHANNEL_NAMES.every(([channel]) => (before ? (before[channel] ?? null) : null) === (change.record[channel] ?? null));

      // an Apply that changes no channel leaves the Doc as it is, so it makes no undo step and keeps the
      // opening Bring Back up
      if (same) {
        return { doc };
      }

      return { doc: { ...doc, colors: { ...doc.colors, [change.module]: change.record } }, note: resetNote(face, before, change.record, change.module) };
    }

    case 'appearance':
      return { doc: { ...doc, colors: change.colors, headerless: change.headerless, borderless: change.borderless }, note: 'Took the colours' };

    case 'bringBack': {
      const count = Object.keys(change.colors).length;

      return { doc: { ...doc, colors: { ...doc.colors, ...change.colors } }, note: 'Brought back colours on ' + count + (count === 1 ? ' panel' : ' panels') };
    }

    case 'importLayout':
      return { doc: withLayout(doc, change.layout, { blocks: change.blocks }), note: change.note || 'Took the layout' };

    case 'flag': {
      const key = change.flag === 'header' ? 'headerless' : 'borderless';
      // setFlag changes the map in place, so it works on a copy of the one module it touches
      const map: FlagMap = { ...doc[key], [change.module]: { ...(doc[key][change.module] || {}) } };

      setFlag(map, change.module, change.size, !change.on);

      // the switch changes one size, so the line names it
      return { doc: { ...doc, [key]: map }, note: 'Turned ' + change.flag + (change.on ? ' on' : ' off') + ' for ' + panelName(face, change.module) + ' at ' + sizeText(change.size) };
    }

    case 'savePanel': {
      if (!change.panel.id) {
        return { doc };
      }

      const complication = change.panel.complication;

      if (placedSizeChanged(doc, change.panel)) {
        return { doc, note: sizeNote(face, doc, change.panel) };
      }

      const known = doc.library.some((each) => each.id === change.panel.id);

      if (!known && doc.library.length >= LIBRARY_MAX) {
        return { doc, note: LIBRARY_FULL };
      }

      const library = known ? doc.library.map((each) => (each.id === change.panel.id ? change.panel : each)) : doc.library.concat([change.panel]);

      if (complication === undefined) {
        return { doc: { ...doc, library } };
      }

      // every panel following one complication shares its slot, so they draw one bar and share one gauge
      return { doc: { ...doc, library: shareComplicationGauge(library, complication, (change.panel.gauges || [])[0]) } };
    }

    case 'savePlace': {
      const saved = applyChange(face, doc, { type: 'savePanel', panel: change.panel });

      if (saved.doc === doc) {
        return saved;
      }

      // a saved panel always has an id, since savePanel turns one without away
      const placed = applyChange(face, saved.doc, { type: 'place', layout: change.layout, tile: { kind: 'plugin', panel: change.panel.id as string }, row: change.row, col: change.col });

      // it goes in whole or not at all, so its one Undo never leaves a saved panel the wearer did not place
      if (placed.doc === saved.doc) {
        return { doc, note: placed.note };
      }

      return { doc: placed.doc, placed: placed.placed, note: placedLine(doc, change.layout, change.panel.name) };
    }

    case 'panelLook': {
      if (!doc.library.some((each) => each.id === change.id)) {
        return { doc };
      }

      // only the look moves, so the panel keeps its reading, size, and gauges, and the panels sharing its
      // complication keep theirs
      return { doc: { ...doc, library: doc.library.map((each) => (each.id === change.id ? { ...each, ...change.look } : each)) } };
    }

    case 'duplicatePanel': {
      const panel = doc.library.find((each) => each.id === change.id);

      // a complication has one variation at each size, so a copy of one at the same size is refused
      if (!panel || panel.complication !== undefined) {
        return { doc };
      }

      if (doc.library.length >= LIBRARY_MAX) {
        return { doc, note: LIBRARY_FULL };
      }

      const copy: PanelDef = { ...panel, id: newPanelId(doc.library), name: copyName(panel.name, doc.library) };

      delete copy.number;

      return { doc: { ...doc, library: doc.library.concat([copy]) }, note: 'Made ' + copy.name };
    }

    case 'deletePanel': {
      const gone = doc.library.find((each) => each.id === change.id);

      if (!gone) {
        return { doc };
      }

      // a panel goes from every layout it sits on as well, so no layout names a panel the library lost
      const layouts = doc.layouts.map((layout) => ({ ...layout, blocks: layout.blocks.filter((block) => block.plugin !== change.id) }));

      return { doc: { ...doc, layouts, library: doc.library.filter((each) => each.id !== change.id) }, note: 'Deleted ' + gone.name };
    }

    case 'library':
      return { doc: { ...doc, library: change.library }, note: change.note };
    default:
      return { doc };
  }
}

/**
 * Whether a module id is one of the face's sixteen Plugin panel ids.
 *
 * @param face The face, for its first Plugin panel id.
 * @param module The id.
 * @return True for a Plugin panel id.
 */
export function isPluginModule(face: FaceSetup, module: number): boolean {
  const firstId = face.data.pluginFirstId;

  return firstId !== null && module >= firstId && module < firstId + PANEL_NUMBERS;
}

