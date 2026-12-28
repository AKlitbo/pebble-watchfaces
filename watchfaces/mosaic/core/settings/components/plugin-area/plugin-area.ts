/**
 * The Plugins & Complications page's logic: the readings bar, what each complication is with its
 * variations and its sizes, which the complication's edit view shows too, and the library's own panels with
 * where each one sits.
 */

import type { SizeKey } from '../../../pkjs/types';
import { READINGS_FULL, READINGS_MAX, SAVE_REFUSED, complicationReason, newComplicationPanel, panelSummary, placedWords, tileReason } from '../../plugin/model';
import { exportPanels } from '../../../../paf/ts/readings/plugin-panels';
import type { PanelCatalogue, PanelDef } from '../../../../paf/ts/readings/plugin-panels';
import { ROLE_NONE } from '../../layout/library';
import { budgetOf } from '../../model/budget';
import { complicationIs, stampChange, stampedTile, withoutStamps } from '../../model/plugin-view';
import { useStore } from '../../store/context';
import type { Store } from '../../store/context';
import { layoutName, noRoomText, placedLine, showsComplication } from '../../store/doc';
import type { Doc, LibraryPanel, Tile } from '../../store/doc';
import type { AreaTab } from '../../store/store';
import { roomFor, sizeLabel, sizeText } from '../../model/grid';
import { newEditId, variationEditId } from '../plugin-editor/plugin-editor.ts';

/** How close to the sixteen readings the bar has to get before it turns amber. */
const BUDGET_WARN = 14;

/** The readings bar under the Panels heading: a pip for each reading the watch has, and a line under it. */
export interface Meter {
  /** The line under the bar: the count, then how many are left as it nears the limit, or why the next is held back once full. */
  line: string;
  /** Calm, amber as it nears the limit, or red once full or refused. */
  level: 'calm' | 'near' | 'full';
  /** How many pips are lit, from none up to every one. */
  lit: number;
}

/** Whether a panel can go on the open layout: the tile a tap places, or why it cannot. */
export interface Placing {
  tile: Tile | null;
  reason?: string;
}

/** What the page reads from the store. */
type AreaStore = Pick<Store, 'face' | 'doc' | 'written' | 'catalogue'>;

/**
 * Where a panel sits, in words: the jobs of the layouts placing it, then any layout with no job by its
 * name, such as `on Day and Layout 3`, or `not placed`.
 *
 * @param doc The Doc.
 * @param id The library panel's id.
 * @return The words.
 */
export function whereOf(doc: Doc, id: string): string {
  return placedWords(rolesPlacing(doc, id, ROLE_NONE));
}

/** Each job and each layout with no job, and whether it places the panel, leaving out the layout `skip`. */
function rolesPlacing(doc: Doc, id: string, skip: number): { name: string; places: boolean }[] {
  const places = (index: number) => index !== ROLE_NONE && index !== skip && doc.layouts[index].blocks.some((block) => block.plugin === id);
  const jobs = [doc.day, doc.night, doc.quiet];

  return [
    { name: 'Day', places: places(doc.day) },
    { name: 'Night', places: places(doc.night) },
    { name: 'Quiet Time', places: places(doc.quiet) },
    ...doc.layouts.map((layout, index) => ({ name: layoutName(doc, index), places: !jobs.includes(index) && places(index) })),
  ];
}

/**
 * Where else a panel sits besides the open layout, such as `on Night`, or empty when the open layout is the only
 * one placing it. A panel off the open layout reads as whereOf does.
 *
 * @param doc The Doc.
 * @param id The library panel's id.
 * @param open The open layout.
 * @return The words, or empty.
 */
export function elsewhereOf(doc: Doc, id: string, open: number): string {
  if (!doc.layouts[open].blocks.some((block) => block.plugin === id)) {
    return whereOf(doc, id);
  }

  // the open layout is left out, so its job and name both drop out
  const roles = rolesPlacing(doc, id, open);

  return roles.some((role) => role.places) ? placedWords(roles) : '';
}

/**
 * A plugin panel card's line, such as `1×2 · Big Value · 2 fields · on Night`. A panel on the open layout
 * carries the `✓ On` badge naming it, so the line leaves that layout out and says only where else it sits.
 *
 * @param doc The Doc.
 * @param panel The library panel.
 * @param open The open layout.
 * @return The line.
 */
export function cardSummary(doc: Doc, panel: PanelDef, open: number): string {
  return sizeText(panelSummary(panel, elsewhereOf(doc, panel.id as string, open)));
}

/**
 * The readings bar the Plugins page and the plugin editor both show: a calm count, amber with how many are
 * left at 14 and 15, and red once full or when the save was refused, with the reason the next one is held
 * back.
 *
 * @param used How many readings the placed panels take.
 * @param refused Whether the last save was refused for having too many.
 * @return The bar and its line.
 */
export function meterOf(used: number, refused: boolean): Meter {
  const count = used + ' of ' + READINGS_MAX + ' plugin readings used.';
  // a refused save can take more than the watch has, and the bar still stops at its last pip
  const bar = { lit: Math.min(used, READINGS_MAX) };

  if (refused || used >= READINGS_MAX) {
    return { line: count + ' ' + (refused ? SAVE_REFUSED : READINGS_FULL), level: 'full', ...bar };
  }

  if (used >= BUDGET_WARN) {
    return { line: count + ' ' + (READINGS_MAX - used) + ' left.', level: 'near', ...bar };
  }

  return { line: count, level: 'calm', ...bar };
}

/**
 * Whether one of the library's own panels can go on the open layout.
 *
 * @param store The face, the Doc, and what it writes.
 * @param layout The open layout.
 * @param panel The panel.
 * @return The tile a tap places, or why it cannot go on.
 */
export function placePanel(store: AreaStore, layout: number, panel: PanelDef): Placing {
  const blocks = store.doc.layouts[layout].blocks;

  if (!roomFor(store.face, blocks, [panel.size])) {
    return { tile: null, reason: noRoomText(store.face, panel.size) };
  }

  const reason = tileReason(panel, budgetOf(store));

  return reason ? { tile: null, reason } : { tile: { kind: 'plugin', panel: panel.id as string } };
}

/**
 * Whether a complication can go on the open layout at a size with a tap.
 *
 * @param store The face, the Doc, what it writes, and the catalogue the tile is stamped from.
 * @param layout The open layout.
 * @param complication The complication, 1 to 5.
 * @param size The size it would go on at.
 * @return The tile a tap places, or why it cannot go on.
 */
export function placeComplication(store: AreaStore, layout: number, complication: number, size: SizeKey): Placing {
  const { face, doc } = store;

  // a bigger size says a smaller one may still fit, since its tab is one tap away
  if (!roomFor(face, doc.layouts[layout].blocks, [size])) {
    return { tile: null, reason: noRoomText(face, size) };
  }

  const reason = complicationReason(doc.library, complication, size, budgetOf(store));

  return reason ? { tile: null, reason } : { tile: stampedTile(store.catalogue, complication, size) };
}

/** One variation of a complication: a library panel following it, at a size with its look. */
export interface Variation {
  panel: PanelDef;
  /** Its size, such as `1×2`. */
  size: string;
  /** Where it is placed, such as `on Day` or `not placed`. */
  where: string;
  /** The warning while its pick changed in the Pebble app, or empty while there is nothing to say. */
  warning: string;
}

/**
 * The warning on a variation whose complication shows something other than the pick it was made for. Its
 * own header text and a goal set for the old reading are the two things a new pick leaves wrong, so it names
 * each one the variation has. A variation with neither follows the new pick as it is and gets no warning.
 *
 * @param panel The variation.
 * @param catalogue The phone's picks.
 * @return The line, or empty while there is nothing to say.
 */
export function warningOf(panel: LibraryPanel, catalogue: PanelCatalogue): string {
  const checks: string[] = [];

  if (panel.header === 'own') {
    checks.push('Check its header text.');
  }

  if (((panel.gauges || [])[0] || { mode: 'plugin' }).mode === 'goal') {
    checks.push('Check its goal.');
  }

  const change = checks.length > 0 ? stampChange(panel, catalogue) : null;

  return change ? ['Made for ' + change.was + ', now showing ' + change.now + '.', ...checks].join(' ') : '';
}

/** One size of a complication, as its edit view's size tabs show it. */
export interface ComplicationSize {
  size: SizeKey;
  /** The variation at this size, or the one a change or Place would make while there is none. */
  panel: PanelDef;
  /** The variation at this size, or null while there is none. */
  variation: Variation | null;
  /** Whether the open layout shows the complication at this size. */
  onWatch: boolean;
  /** Where the variation sits besides the open layout, such as `on Night` or `not placed`, or empty for none. */
  where: string;
  /** Whether a tap on Place puts it on the open layout at this size, or why it cannot go on. */
  place: Placing;
  /** The warning on the variation whose pick changed in the Pebble app, or empty while there is nothing to say. */
  warning: string;
}

/** One complication's row. */
export interface ComplicationRow {
  number: number;
  /** What the Pebble app has assigned to it, or Unassigned. */
  is: string;
  picked: boolean;
  onLayout: boolean;
  /** Every library panel following it, placed or not, in the library's order. */
  variations: Variation[];
  /** One for each of the face's sizes, in its order, or none while it is unassigned. */
  sizes: ComplicationSize[];
  /**
   * The variations of a picked complication no size shows, such as a second one at a size an import brought
   * in, or one at a size the face does not have. Listed under the row, they can still be deleted.
   */
  extra: Variation[];
}

/**
 * One complication, with what it is, whether it is on the open layout, its variations, and each of the face's
 * sizes. A variation stays, placed or not, until the wearer deletes it or a resize copies it from its only slot
 * to a size with no variation yet. A size with no variation shows the one a change or Place would make, so
 * nothing is kept until the wearer does one of them.
 *
 * @param store The face, the Doc, and the catalogue naming what the complication is.
 * @param layout The open layout.
 * @param number The complication, 1 to 5.
 * @return The row.
 */
export function complicationRow(store: AreaStore, layout: number, number: number): ComplicationRow {
  const { face, doc, catalogue } = store;
  const blocks = doc.layouts[layout].blocks;
  const entry = catalogue.complications.find((each) => each.number === number);
  const picked = Boolean(entry && entry.value);
  const variations = doc.library
    .filter((panel) => panel.complication === number && panel.id)
    .map((panel) => ({ panel, size: sizeText(panel.size), where: whereOf(doc, panel.id as string), warning: warningOf(panel, catalogue) }));
  const sizes = face.sizes.map(({ key }) => {
    const variation = variations.find((each) => each.panel.size === key) || null;
    const id = variation ? (variation.panel.id as string) : '';

    return {
      size: key,
      panel: variation ? variation.panel : newComplicationPanel(doc.library, number, key, ''),
      variation,
      onWatch: id !== '' && blocks.some((block) => block.plugin === id),
      where: id ? elsewhereOf(doc, id, layout) : '',
      place: placeComplication(store, layout, number, key),
      warning: variation ? variation.warning : '',
    };
  });

  const shown = sizes.map((each) => each.variation);
  const extra = picked ? variations.filter((each) => !shown.includes(each)) : [];

  return { number, is: complicationIs(catalogue, number), picked, onLayout: showsComplication(doc, doc.layouts[layout].blocks, number), variations, sizes: picked ? sizes : [], extra };
}

/**
 * The five complications the page lists.
 *
 * @param store The face, the Doc, and the catalogue naming what each complication is.
 * @param layout The open layout.
 * @return The rows, Complication 1 first.
 */
export function complicationRows(store: AreaStore, layout: number): ComplicationRow[] {
  return [1, 2, 3, 4, 5].map((number) => complicationRow(store, layout, number));
}

/**
 * The size a picked complication's row shows and opens its edit view at: the one the open layout shows, or
 * else the first with a variation, or else the face's first size.
 *
 * @param row The picked complication.
 * @return The size.
 */
export function rowSize(row: ComplicationRow): ComplicationSize {
  return row.sizes.find((each) => each.onWatch) || row.sizes.find((each) => each.variation !== null) || row.sizes[0];
}

/**
 * A row's line: what the complication shows. A warning sign leads it while any size warns, so the wearer knows
 * to open it without opening every one. Where it sits on the open layout is a line of its own under it.
 *
 * @param row The complication.
 * @return The line.
 */
export function rowLine(row: ComplicationRow): string {
  const warned = row.sizes.some((each) => each.warning !== '');

  // the sign keeps to the word after it, so a wrapped line never leaves it alone at an end
  return (warned ? '⚠\u00a0' : '') + row.is;
}

/**
 * A size tab's line, On Watch or Styled, with a warning sign in front when its variation warns.
 *
 * @param size The size.
 * @return The line, or undefined for a size with no variation.
 */
export function sizeMark(size: ComplicationSize): string | undefined {
  const mark = size.onWatch ? 'On Watch' : size.variation ? 'Styled' : undefined;

  return mark && size.warning ? '⚠ ' + mark : mark;
}

/**
 * The Plugins & Complications page for the open layout: the meter, a row for each complication, the plugin
 * panels, and the actions its view calls.
 *
 * @return The page's state and actions.
 */
export function usePluginArea() {
  const store = useStore();
  const { face, doc, state, written, dispatch, change } = store;
  const layout = state.open;
  const own = doc.library.filter((panel) => panel.complication === undefined);
  const complications = complicationRows(store, layout);

  return {
    /** Whether the page has no phone behind it, so no plugin can be read and no complication shows its pick. */
    away: store.host.away !== undefined,
    tab: state.areaTab,
    setTab: (next: AreaTab) => dispatch({ type: 'areaTab', tab: next }),
    meter: meterOf(written.readings, written.refused !== null),
    layoutName: layoutName(doc, layout),
    complications,
    picked: complications.filter((row) => row.picked).length,
    panels: own.map((panel) => ({
      panel,
      summary: cardSummary(doc, panel, layout),
      onLayout: doc.layouts[layout].blocks.some((block) => block.plugin === panel.id),
      place: placePanel(store, layout, panel),
    })),
    focused: state.focusPanel,
    // placing stays on this page and leaves the scroll alone. the card's line turns to say it is on, and the
    // toast names it with Undo, since the watch is out of view
    place: (tile: Tile, name: string) => change({ type: 'add', layout, tile, note: placedLine(doc, layout, name) }),
    edit: (panel: PanelDef) => dispatch({ type: 'edit', id: panel.id as string }),
    /** Opens a picked complication's edit view at the size its row shows. A size with no variation keeps nothing until the wearer changes or places it. */
    open: (row: ComplicationRow) => dispatch({ type: 'edit', id: variationEditId(doc.library, row.number, rowSize(row).size) }),
    create: () => dispatch({ type: 'edit', id: newEditId('1x2') }),
    sizeName: (size: SizeKey) => sizeLabel(face, size),
    duplicate: (panel: PanelDef) => change({ type: 'duplicatePanel', id: panel.id as string }),
    remove: (panel: PanelDef) => change({ type: 'deletePanel', id: panel.id as string }),
    // a stamp names a pick on this phone, so an export leaves it out
    exportOne: (panel: PanelDef) => dispatch({ type: 'sheet', sheet: 'export', exportText: exportPanels(withoutStamps([panel])) }),
    exportAll: () => dispatch({ type: 'sheet', sheet: 'export', exportText: exportPanels(withoutStamps(own)) }),
    importPanels: () => dispatch({ type: 'sheet', sheet: 'import' }),
  };
}
