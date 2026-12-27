/**
 * The picker's logic: what fits in one spot on the watch, under the chips the palette uses, and the change a
 * tap sends. An open spot places a panel there, and a placed panel's Swap puts another in its place.
 */

import { useMemo, useState } from 'preact/hooks';
import type { SizeKey } from '../../../pkjs/types';
import { LIBRARY_FULL, complicationPanel, complicationReason, newComplicationPanel, tileReason } from '../../plugin/model';
import { LIBRARY_MAX, pickOptions } from '../../../../paf/ts/readings/plugin-panels';
import type { PanelDef } from '../../../../paf/ts/readings/plugin-panels';
import { budgetOf } from '../../model/budget';
import { sizeLabel, spanOf, spotFor } from '../../model/grid';
import { COMPLICATIONS_CHIP } from '../../model/catalogue';
import { PALETTE_GROUPS } from '../../layout/palette-groups';
import { complicationIs, isAssigned, stampedTile } from '../../model/plugin-view';
import { useStore } from '../../store/context';
import type { Store } from '../../store/context';
import type { PickAt } from '../../store/store';
import { newEditId } from '../plugin-editor/plugin-editor.ts';
import { isOnLayout, showsComplication } from '../../store/doc';
import type { Change, Placed, Tile } from '../../store/doc';
import { writeValues } from '../../store/codec';
import { headerBar, placedPicture, pluginPicture, roundInset } from '../panel-picture/panel-picture.ts';
import type { Picture } from '../panel-picture/panel-picture.ts';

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

/** The picker's rows under each group, and the sizes that have any. */
export interface PickList {
  sections: { name: string; rows: PickRow[] }[];
  sizes: SizeKey[];
}

// the line a held back row shows when the layout already has that panel
const ON_LAYOUT = 'on this layout';
const IN_SPOT = 'in this slot now';

/** The picker's section for the library's own plugin panels, where New Plugin Panel Here sits last. */
export const PLUGINS_SECTION = 'Plugins';

/**
 * Whether a row is held back for being on the layout already, which the row shows with the On badge on its
 * picture rather than greyed like a row held back for another reason.
 *
 * @param row The row.
 * @return True when the layout already has the panel.
 */
export function isOnLayoutRow(row: PickRow): boolean {
  return row.reason === ON_LAYOUT;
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
export function pickList(store: Pick<Store, 'face' | 'offered' | 'doc' | 'catalogue' | 'written' | 'shape'>, layout: number, at: PickAt): PickList {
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
  const budget = old ? budgetWithout(store, layout, old.id) : budgetOf(store);

  const blocks = old ? all.filter((block) => block.id !== old.id) : all;
  const bar = headerBar(face, blocks);
  const corner = old ? { row: old.row, col: old.col } : { row: at.row, col: at.col };
  const order = face.sizes.map((size) => size.key);
  const same = (size: SizeKey) => Boolean(old) && spanOf(size).w === old?.w && spanOf(size).h === old?.h;
  const complications: PickRow[] = [];
  const plugins: PickRow[] = [];

  if (face.data.pluginFirstId !== null) {
    // an unassigned complication would only place an empty panel, so the picker leaves it out
    for (const number of [1, 2, 3, 4, 5].filter((each) => isAssigned(catalogue, each))) {
      for (const size of order) {
        const spot = spotFor(face, blocks, corner, size, Boolean(old));

        if (!spot) {
          continue;
        }

        const panel = complicationPanel(doc.library, number, size);
        const stand = panel || newComplicationPanel(doc.library, number, size, '');
        // a layout takes each complication once, though a swap can trade the variation in the spot for another
        const reason = panel && old && old.plugin === panel.id ? IN_SPOT : showsComplication(doc, blocks, number) ? ON_LAYOUT : complicationReason(doc.library, number, size, budget);

        complications.push({ key: 'c' + number + '-' + size, title: 'Complication ' + number, line: complicationIs(catalogue, number), size, ...spot, draw: () => boxPicture(store, stand, spot, size, theme, bar), tile: reason ? null : stampedTile(catalogue, number, size), reason });
      }
    }

    doc.library
      .filter((panel) => panel.complication === undefined && panel.id)
      .forEach((panel) => {
        const spot = spotFor(face, blocks, corner, panel.size, Boolean(old));

        if (!spot) {
          return;
        }

        // a layout takes each plugin panel once, as it takes a built-in panel once
        const reason = old && old.plugin === panel.id ? IN_SPOT : blocks.some((block) => block.plugin === panel.id) ? ON_LAYOUT : tileReason(panel, budget);

        plugins.push({ key: 'p' + panel.id, title: panel.name, line: 'Plugin panel', size: panel.size, ...spot, draw: () => boxPicture(store, panel, spot, panel.size, theme, bar), tile: reason ? null : { kind: 'plugin', panel: panel.id as string }, reason });
      });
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

  const sections = [{ name: COMPLICATIONS_CHIP, rows: complications }, { name: PLUGINS_SECTION, rows: plugins }, ...builtIn];
  const sizes = order.filter((size) => sections.some((section) => section.rows.some((row) => row.size === size)));

  return { sections: sections.filter((section) => section.rows.length > 0), sizes };
}

/** The readings and watch numbers the Doc would use with one placed panel gone from a layout. */
function budgetWithout(store: Pick<Store, 'face' | 'doc' | 'written'>, layout: number, id: string) {
  const { face, doc } = store;
  const without = { ...doc, layouts: doc.layouts.map((each, index) => (index === layout ? { ...each, blocks: each.blocks.filter((block) => block.id !== id) } : each)) };
  const readings = store.written.readings + writeValues(face, without).readings - writeValues(face, doc).readings;

  return budgetOf({ doc: without, written: { ...store.written, readings, refused: null } });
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
 * What the picker's New Plugin Panel Here starts from: the tapped spot, which the new panel's Save & Place
 * fills, and why it is held back when the library is full. It needs a face with plugin panels, a phone with a
 * plugin to read from, and a size that fits the spot, and a swap never offers it.
 *
 * @param store The face, the Doc, and the phone's plugins.
 * @param layout The open layout.
 * @param at The spot the picker opened on.
 * @param size The size tab showing, or null when nothing fits.
 * @return The spot and the reason, or null when it is not offered.
 */
export function newHereOf(store: Pick<Store, 'face' | 'doc' | 'catalogue'>, layout: number, at: PickAt, size: SizeKey | null): { at: { row: number; col: number }; reason?: string } | null {
  const { face, doc } = store;

  if (at.swap || !size || face.data.pluginFirstId === null || pickOptions(store.catalogue).plugins.length === 0 || !spotFor(face, doc.layouts[layout].blocks, at, size)) {
    return null;
  }

  return { at: { row: at.row, col: at.col }, reason: doc.library.length >= LIBRARY_MAX ? LIBRARY_FULL : undefined };
}

/**
 * The picker for the open spot or the panel being swapped: the rows that fit there and the action a tap
 * sends.
 *
 * @return The picker's rows and actions.
 */
export function usePickSheet() {
  const store = useStore();
  const { state, dispatch, change, face, offered, doc, catalogue, written, shape } = store;
  const at = state.pickAt || { row: 0, col: 0 };
  // every panel at every size is checked against the spot, so the list is only worked out again when what it reads changes
  const list = useMemo(() => pickList({ face, offered, doc, catalogue, written, shape }, state.open, at), [face, offered, doc, catalogue, written, shape, state.open, state.pickAt]);
  const old = at.swap ? doc.layouts[state.open].blocks.find((block) => block.id === at.swap) : undefined;
  const [picked, setPicked] = useState<SizeKey | null>(null);
  const size = picked && list.sizes.includes(picked) ? picked : startSize(list.sizes, old);
  const close = () => dispatch({ type: 'pick', at: null });
  const newHere = newHereOf(store, state.open, at, size);
  const sections = list.sections.map((section) => ({ ...section, rows: section.rows.filter((row) => row.size === size) })).filter((section) => section.rows.length > 0);

  // New Plugin Panel Here sits in the Plugins section, so one with no panel at this size still shows, after Complications
  if (newHere && !sections.some((section) => section.name === PLUGINS_SECTION)) {
    sections.splice(sections[0] && sections[0].name === COMPLICATIONS_CHIP ? 1 : 0, 0, { name: PLUGINS_SECTION, rows: [] });
  }

  return {
    swap: Boolean(at.swap),
    size,
    sizes: list.sizes.map((key) => ({ key, label: sizeLabel(face, key) })),
    sections,
    pickSize: setPicked,
    // the sheet's close, Escape, and the phone's back take a swap back to the panel's sheet
    back: () => dispatch({ type: 'pick', at: null, back: true }),
    newHere,
    // the editor opens over the builder for a new panel at this size, and its Save & Place fills the tapped spot
    startNew: () => {
      if (!newHere || newHere.reason || !size) {
        return;
      }

      close();
      dispatch({ type: 'edit', id: newEditId(size), at: newHere.at });
    },
    pick: (row: PickRow) => {
      const made = pickChange(at, state.open, row);

      if (!made) {
        return;
      }

      close();
      change(made);
    },
  };
}
