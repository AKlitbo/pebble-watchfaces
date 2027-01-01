/**
 * Mosaic's rows for the picker: what fits in one spot on the grid, under the chips the palette uses, and the
 * change a tap sends. An open spot places a panel there, and a placed panel's Swap puts another in its place.
 * The rows for the complications and the library's plugin panels come from the picker's own builder, which
 * this hands the grid's spots.
 */

import type { SizeKey } from '../../pkjs/types';
import type { PanelDef } from '../../../paf/ts/readings/plugin-panels';
import { spanOf } from '../../../paf/plugins/settings/app/plugins/model';
import { COMPLICATIONS_SECTION, IN_SPOT, ON_LAYOUT, PLUGINS_SECTION, panelPickRows } from '../../../paf/plugins/settings/app/plugins/pick-sheet/pick-sheet.ts';
import type { PickList } from '../../../paf/plugins/settings/app/plugins/ports';
import { spotFor } from '../model/grid';
import { PALETTE_GROUPS } from '../layout/palette-groups';
import type { Store } from '../store/context';
import type { PickAt } from '../store/store';
import { isOnLayout, layoutIds, showsComplication } from '../store/doc';
import type { Change, Placed, Tile } from '../store/doc';
import { writeFace } from '../store/codec';
import { headerBar, placedPicture, pluginPicture, roundInset } from '../components/panel-picture/panel-picture.ts';
import type { Picture } from '../components/panel-picture/panel-picture.ts';
import { budgetOf } from '../../../paf/plugins/settings/app/plugins/budget';

/** One row of the picker: one panel at one size, in the spot it would take. */
export interface PickRow {
  key: string;
  title: string;
  /** A second line, such as what a complication shows, or empty. */
  line: string;
  size: SizeKey;
  /** Where it would go, its top left cell. */
  row: number;
  col: number;
  /** Draws its picture, which only the rows of the size showing need. */
  draw: () => Picture;
  /** The tile a tap places, or null when it is held back. */
  tile: Tile | null;
  /** Why it is held back: already on the layout, no readings left, or the library is full. */
  reason?: string;
}

/** A Plugin panel's drawn picture, cut to the glass on the round watch. */
function boxPicture(store: Pick<Store, 'catalogue' | 'shape'>, panel: PanelDef, spot: { row: number; col: number }, size: SizeKey, theme: number, bar: number): Picture {
  const picture = pluginPicture(panel, store.catalogue, theme, store.shape.round !== null);
  const span = spanOf(size);

  return store.shape.round && picture.kind === 'box' ? { ...picture, inset: roundInset(store.shape.round, { row: spot.row, col: spot.col, w: span.w, h: span.h }, picture.view.header !== null, bar) } : picture;
}

/**
 * Everything that fits in a spot, each panel at each of its sizes that fits there, under the palette's
 * chips in its order: Complications, Plugins, then the face's own groups. A row that fits but cannot go on
 * says why, so the picker never places what the palette would grey. For a swap the panel being swapped is
 * gone from the layout first, and the same panel at the same size is held back, since swapping it for
 * itself changes nothing.
 *
 * @param store The face, the panels the watch can show, the Doc, the readings, and the watch's shape.
 * @param layout The open layout.
 * @param at The spot, or the placed panel being swapped.
 * @return The groups with rows, in the palette's order, and the sizes that have any.
 */
export function pickList(store: Pick<Store, 'face' | 'offered' | 'doc' | 'catalogue' | 'written' | 'shape'>, layout: number, at: PickAt): PickList<PickRow> {
  const { face, offered, doc, catalogue } = store;
  const all = doc.layouts[layout].blocks;
  const theme = doc.layouts[layout].theme;
  const old = at.swap ? all.find((block) => block.id === at.swap) : undefined;

  if (at.swap && !old) {
    return { sections: [], sizes: [] };
  }

  // a swap frees what the old panel alone held, a reading or a watch number, so the budget is the one the
  // layout has with it gone. the readings are counted from the plain write, as the Plugins page does, and
  // moved by the difference so the count keeps the slots the last save handed out
  const budget = old ? budgetWithout(store, layout, old.id) : budgetOf(doc.library, layoutIds(doc), store.written.readings);

  const blocks = old ? all.filter((block) => block.id !== old.id) : all;
  const bar = headerBar(face, blocks);
  const corner = old ? { row: old.row, col: old.col } : { row: at.row, col: at.col };
  const order = face.sizes.map((size) => size.key);
  const same = (size: SizeKey) => Boolean(old) && spanOf(size).w === old?.w && spanOf(size).h === old?.h;
  let complications: PickRow[] = [];
  let plugins: PickRow[] = [];

  if (face.data.pluginFirstId !== null) {
    const rows = panelPickRows({
      library: doc.library,
      catalogue,
      budget,
      sizes: order,
      spotFor: (size) => spotFor(face, blocks, corner, size, Boolean(old)),
      swapped: old,
      showsComplication: (number) => showsComplication(doc, blocks, number),
      places: (id) => blocks.some((block) => block.plugin === id),
      draw: (panel, spot, size) => boxPicture(store, panel, spot, size, theme, bar),
    });

    complications = rows.complications;
    plugins = rows.plugins;
  }

  const builtIn = PALETTE_GROUPS.map((group) => {
    const rows: PickRow[] = [];

    offered
      .filter((module) => module.group === group.name)
      .forEach((module) => {
        const sizes = order.filter((size) => (module.sizes || []).includes(size));

        sizes.forEach((size) => {
          const spot = spotFor(face, blocks, corner, size, Boolean(old));

          if (!spot) {
            return;
          }

          const span = spanOf(size);
          const placed = isOnLayout(blocks, module.value);
          const reason = old && !old.plugin && old.module === module.value && same(size) ? IN_SPOT : placed ? ON_LAYOUT : undefined;

          rows.push({
            key: 'm' + module.value + '-' + size,
            title: module.label,
            line: '',
            size,
            ...spot,
            draw: () => placedPicture(store, { id: 'pick', module: module.value, ...spot, w: span.w, h: span.h }, layout, bar),
            tile: reason ? null : { kind: 'module', module: module.value, size },
            reason,
          });
        });
      });

    return { name: group.name, rows };
  });

  const sections = [{ name: COMPLICATIONS_SECTION, rows: complications }, { name: PLUGINS_SECTION, rows: plugins }, ...builtIn];
  const sizes = order.filter((size) => sections.some((section) => section.rows.some((row) => row.size === size)));

  return { sections: sections.filter((section) => section.rows.length > 0), sizes };
}

/** The readings and watch numbers the Doc would use with one placed panel gone from a layout. */
function budgetWithout(store: Pick<Store, 'face' | 'doc' | 'written'>, layout: number, id: string) {
  const { face, doc } = store;
  const without = { ...doc, layouts: doc.layouts.map((each, index) => (index === layout ? { ...each, blocks: each.blocks.filter((block) => block.id !== id) } : each)) };
  const readings = store.written.readings + writeFace(face, without).readings - writeFace(face, doc).readings;

  return budgetOf(without.library, layoutIds(without), readings);
}

/**
 * The size the picker opens on: the swapped panel's own size when it is there, and otherwise the smallest
 * size that fits, which an open spot always takes.
 *
 * @param sizes The sizes with rows, in the face's order.
 * @param old The panel being swapped, if any.
 * @return The size, or null when nothing fits.
 */
export function startSize(sizes: SizeKey[], old?: Placed): SizeKey | null {
  const own = old ? sizes.find((size) => spanOf(size).w === old.w && spanOf(size).h === old.h) : undefined;

  return own || sizes[0] || null;
}

/**
 * The change a tap on a row sends. A placed panel's Swap swaps the old panel for the row's, and an open spot
 * places the row's panel at the spot the row worked out for it.
 *
 * @param at The spot the picker opened on, with the panel being swapped if any.
 * @param layout The open layout.
 * @param row The row tapped.
 * @return The change, or null for a row held back.
 */
export function pickChange(at: PickAt, layout: number, row: Pick<PickRow, 'tile' | 'row' | 'col'>): Change | null {
  if (!row.tile) {
    return null;
  }

  if (at.swap) {
    return { type: 'swap', layout, id: at.swap, tile: row.tile };
  }

  return { type: 'place', layout, tile: row.tile, row: row.row, col: row.col };
}

/**
 * The spot the picker's New Plugin Panel Here starts a new panel from: the tapped cell rather than where one size
 * snaps to, so a panel resized in the editor still lands over the spot the wearer tapped. A swap never offers it,
 * and neither does a size that does not fit the spot.
 *
 * @param store The face and the Doc.
 * @param layout The open layout.
 * @param at The spot the picker opened on.
 * @param size The size tab showing.
 * @return The spot, or null when it is not offered.
 */
export function newHereSpot(store: Pick<Store, 'face' | 'doc'>, layout: number, at: PickAt, size: SizeKey): { row: number; col: number } | null {
  if (at.swap || !spotFor(store.face, store.doc.layouts[layout].blocks, at, size)) {
    return null;
  }

  return { row: at.row, col: at.col };
}
