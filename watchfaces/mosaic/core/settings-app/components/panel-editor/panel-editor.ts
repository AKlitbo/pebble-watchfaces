/**
 * The sheet for a panel placed on the open layout: swapping it for another, its size, its header and
 * border, moving it without a drag, and taking it off. A built-in panel's header, border, and colours here are the
 * ones the Look page sets for the panel, so they change it on every layout. A Plugin panel's look is the library
 * panel's, so its header, border, and colours change that panel on every layout too, and the rest of it is set in
 * the plugin editor.
 *
 * The plugin editor works on a draft, and a toggle here never meets one. The editor is a page over Build,
 * which leaves Build inert, and opening it closes this sheet, so the sheet only opens with the editor shut.
 * An editor opened later reads the library afresh.
 */

import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { SizeKey } from '../../../pkjs/types';
import { headerlessAt } from '../../theme/model';
import type { PanelColours } from '../../../../paf/ts/readings/plugin-panels';
import { moduleOf } from '../../model/catalogue';
import { flagOn } from '../../theme/codec';
import { complicationIs } from '../../../../paf/plugins/settings/app/plugins/plugin-view';
import { panelSizes } from '../../store/doc';
import { sizeKey } from '../../layout/grid';
import type { Change, PanelLook, Placed } from '../../store/doc';
import { useStore } from '../../store/context';
import { headerBack } from '../../../../paf/plugins/settings/app/plugins/ports';
import type { ModuleData } from '../../data';
import type { BlockSize, FaceSetup } from '../../face';

/** The line on a plugin panel's look, which is the one library panel on every layout it sits on. */
export const PLUGIN_LOOK_HELP = 'Changes this panel on every layout.';

/** The line on a built-in panel's header and border, which are the panel's own at its size wherever it sits. */
export const BUILT_IN_LOOK_HELP = 'On every layout.';

/**
 * The line under a built-in panel's Header switch on the round watch. Round pictures always draw the header,
 * so the picture stays the same when the switch goes off and only the watch shows it.
 */
export const ROUND_HEADER_NOTE = 'Header changes show on the watch.';

/**
 * The change the sheet's Header or Border makes for a built-in panel: the same one Look's switches make for the
 * panel at the size it is placed at.
 *
 * @param block The placed panel.
 * @param flag Header or border.
 * @param on Whether it is drawn.
 * @return The change.
 */
export function sheetFlag(block: Placed, flag: 'header' | 'border', on: boolean): Change {
  return { type: 'flag', module: block.module, size: sizeKey(block.w, block.h), flag, on };
}

/**
 * The line under the Move on the Watch arrows when none of them can step. A drag still reaches an open spot
 * further off, and a full watch needs a panel taken off first, so the line names both.
 */
export const NO_STEP_HELP = 'No open spot beside it. Drag it to an open spot, or remove a panel to make room.';

/** The ways a placed panel can step, one cell at a time. */
export type Step = 'up' | 'down' | 'left' | 'right';

/**
 * The steps the Move on the Watch card offers. A face with one column leaves out left and right, since no
 * panel there could ever take them.
 *
 * @param face The face.
 * @return The steps, in the order the card shows them.
 */
export function stepsOf(face: Pick<FaceSetup, 'oneColumn'>): Step[] {
  return face.oneColumn ? ['up', 'down'] : ['up', 'down', 'left', 'right'];
}

/**
 * Where a step takes a panel, or null when the face's rule has no room there. A half width panel steps
 * a half across, and a full width one only up and down.
 *
 * @param face The face, for its rule.
 * @param blocks The layout's blocks.
 * @param block The panel.
 * @param step Which way.
 * @return The new spot, or null.
 */
export function stepTo(face: FaceSetup, blocks: Placed[], block: Placed, step: Step): { row: number; col: number } | null {
  const row = block.row + (step === 'up' ? -1 : step === 'down' ? 1 : 0);
  const col = block.w === 4 ? 0 : block.col + (step === 'left' ? -2 : step === 'right' ? 2 : 0);

  if ((step === 'left' || step === 'right') && col === block.col) {
    return null;
  }

  const index = blocks.findIndex((each) => each.id === block.id);

  return face.canPlace(blocks, row, col, block.w, block.h, index) ? { row, col } : null;
}

/**
 * The sizes a placed panel can change to, in the face's order and with the face's names. A plugin
 * panel takes the sizes its library panel can change to, and a panel the watch does not offer, such as a heart
 * rate panel carried onto a round watch, keeps the size it has.
 *
 * @param face The face, for its sizes.
 * @param module The panel as the watch offers it, or undefined when it does not.
 * @param pluginSizes The sizes a plugin panel can change to, or null for a built-in panel.
 * @param current The size the panel is now.
 * @return The sizes to offer, the current one among them.
 */
export function sizesFor(face: FaceSetup, module: ModuleData | undefined, pluginSizes: SizeKey[] | null, current: SizeKey): BlockSize[] {
  const comes = pluginSizes || (module ? module.sizes || [] : []);

  return face.sizes.filter((size) => size.key === current || comes.includes(size.key));
}

/** The room kept between a lifted panel and the edge it clears, enough for its selection ring. */
const LIFT_GAP = 8;

/**
 * How far Build scrolls to bring the selected panel above its sheet: just far enough for the panel's bottom
 * edge to clear the sheet's top, but never so far that the panel's top goes under the top bar.
 *
 * @param panel The panel's top and bottom on screen.
 * @param sheetTop Where the sheet's top edge sits on screen.
 * @param barsBottom Where the top bar ends on screen.
 * @return How far to scroll down, or 0 when the panel already shows.
 */
export function liftBy(panel: { top: number; bottom: number }, sheetTop: number, barsBottom: number): number {
  const needed = panel.bottom + LIFT_GAP - sheetTop;
  const room = panel.top - LIFT_GAP - barsBottom;

  return Math.max(0, Math.ceil(Math.min(needed, room)));
}

/**
 * How far the pinned watch card rises to bring the selected panel above its sheet. The panel is read where it
 * shows, which is already up by the card's last rise, so that rise goes back on before working out the next.
 * Read as it shows, a panel the card already lifted clear would need nothing, and the card would drop back
 * under the sheet at the next nudge.
 *
 * @param panel The panel's top and bottom on screen.
 * @param raised How far the card is up now.
 * @param sheetTop Where the sheet's top edge sits on screen.
 * @param barsBottom Where the top bar ends on screen.
 * @return How far up the card goes, or 0 when the panel shows with the card down.
 */
export function raiseBy(panel: { top: number; bottom: number }, raised: number, sheetTop: number, barsBottom: number): number {
  return liftBy({ top: panel.top + raised, bottom: panel.bottom + raised }, sheetTop, barsBottom);
}

/**
 * Keeps the selected panel in view over its sheet. As the sheet opens, and as the panel moves or changes size
 * under it, Build scrolls just enough to bring the panel above the sheet. As the sheet closes, Build scrolls
 * back to where it was. A wearer who scrolled in between keeps their own scroll.
 *
 * The pinned watch rides under the top bar however the page scrolls, so with the pin on the watch card rises
 * instead, by `--pinned-raise`, and comes back down as the sheet closes.
 *
 * @param block The selected panel, or null once it is gone.
 * @param pinned Whether the watch is pinned.
 * @param coloursOpen Whether the colour picker stands in the sheet's place.
 */
export function useLiftPanel(block: Placed | null, pinned: boolean, coloursOpen: boolean): void {
  // where Build was before the first lift, and where the last lift left it
  const from = useRef<number | null>(null);
  const left = useRef(0);
  // how far the pinned watch card is up
  const raised = useRef(0);
  const spot = block ? [block.id, block.row, block.col, block.w, block.h].join(',') : '';

  useLayoutEffect(() => {
    const panel = spot && !coloursOpen ? document.querySelector('.watch-preview-panel.is-selected') : null;
    const sheet = panel ? document.querySelector<HTMLElement>('.sheet-backdrop.is-light .sheet') : null;

    // unpinned, or with the panel gone, the card comes down. the colour picker stands in the sheet's place
    // only until the sheet comes back, so the card stays up under it
    if (!pinned || (!panel && !coloursOpen)) {
      raise(raised, 0);
    }

    if (!panel || !sheet) {
      return;
    }

    const bars = document.querySelector('.app-bars');
    const barsBottom = bars ? bars.getBoundingClientRect().bottom : 0;
    // the sheet rises into place as it opens, so its spot in the backdrop is read rather than where it shows
    // right now. the backdrop covers the whole screen
    const sheetTop = sheet.offsetTop;

    if (pinned) {
      raise(raised, raiseBy(panel.getBoundingClientRect(), raised.current, sheetTop, barsBottom));
      return;
    }

    const lift = liftBy(panel.getBoundingClientRect(), sheetTop, barsBottom);

    if (lift > 0) {
      // a wearer who scrolled since the last lift keeps their own scroll to come back to
      if (from.current === null || Math.abs(window.scrollY - left.current) >= 2) {
        from.current = window.scrollY;
      }

      window.scrollBy(0, lift);
      left.current = window.scrollY;
    }
  }, [spot, pinned, coloursOpen]);

  useLayoutEffect(() => {
    return () => {
      raise(raised, 0);

      if (from.current !== null && Math.abs(window.scrollY - left.current) < 2) {
        window.scrollTo(0, from.current);
      }
    };
  }, []);
}

/** Puts the pinned watch card up by so many pixels, through the page's `--pinned-raise`, or back down for 0. */
function raise(raised: { current: number }, by: number): void {
  if (by === raised.current) {
    return;
  }

  raised.current = by;

  if (by > 0) {
    document.documentElement.style.setProperty('--pinned-raise', by + 'px');
  } else {
    document.documentElement.style.removeProperty('--pinned-raise');
  }
}

/**
 * The selected placed panel's sheet: its size, header, border, colours, and nudges, and the actions its view
 * calls.
 *
 * @return The sheet's state and actions, or null once the panel is gone.
 */
export function usePanelEditor() {
  const { face, offered, doc, state, catalogue, shape, dispatch, change } = useStore();
  // the id of the panel whose colours are open, so another panel's sheet never opens on the picker
  const [picking, setPicking] = useState<string | null>(null);
  const layout = state.open;
  const blocks = doc.layouts[layout].blocks;
  const block = blocks.find((each) => each.id === state.selected) || null;

  if (!block) {
    return null;
  }

  const size = sizeKey(block.w, block.h);
  const known = moduleOf(face.data, block.module);
  const module = offered.find((each) => each.value === block.module);
  const panel = block.plugin ? doc.library.find((each) => each.id === block.plugin) : undefined;
  const plugin = Boolean(block.plugin);
  // a built-in panel the watch offers has a Look card, which holds its colours
  const colours = plugin || !module ? null : module;
  // every plugin panel size can draw a header, so only a built-in panel can leave it out
  const alwaysHeaderless = colours ? headerlessAt(colours, size) : false;
  // a plugin or complication panel keeps its header and border on its library entry. a built-in panel shows
  // the ones Look sets for it at its size
  const header = panel ? panel.header !== 'off' : !flagOn(doc.headerless, block.module, size);
  const border = panel ? panel.border !== false : !flagOn(doc.borderless, block.module, size);
  const steps = stepsOf(face).map((step) => ({ step, to: stepTo(face, blocks, block, step) }));
  const look = (patch: PanelLook) => {
    if (panel && panel.id) {
      change({ type: 'panelLook', id: panel.id, look: patch });
    }
  };

  return {
    block,
    size,
    panel,
    plugin,
    name: panel ? panel.name : known ? known.label : 'Panel',
    sizes: sizesFor(face, module, block.plugin ? panelSizes(doc, block.plugin) : null, size),
    header,
    border,
    alwaysHeaderless,
    lookHelp: panel ? PLUGIN_LOOK_HELP : BUILT_IN_LOOK_HELP,
    // a round picture keeps a built-in panel's header, so the line says where the switch shows
    headerNote: shape.round !== null && !plugin && !alwaysHeaderless ? ROUND_HEADER_NOTE : null,
    // the built-in panel whose Look colours the picker opens, or null for a plugin panel
    colours,
    coloursOpen: picking === block.id,
    setPanelColours: (next: PanelColours) => look({ colours: next }),
    complication: panel && panel.complication !== undefined ? { number: panel.complication, is: complicationIs(catalogue, panel.complication) } : null,
    steps,
    // with every arrow greyed out the card says why
    stepHelp: steps.some((each) => each.to) ? null : NO_STEP_HELP,
    // the colours open a picker in this sheet's place, so the wearer stays on Build
    openColours: () => setPicking(block.id),
    closeColours: () => setPicking(null),
    back: () => dispatch({ type: 'select', id: null }),
    // the picker opens on this panel's spot and closes this sheet as it opens
    swap: () => dispatch({ type: 'pick', at: { row: block.row, col: block.col, swap: block.id } }),
    remove: () => change({ type: 'remove', layout, id: block.id }),
    resize: (next: SizeKey) => change({ type: 'resize', layout, id: block.id, size: next }),
    setHeader: (on: boolean) => (panel ? look({ header: on ? headerBack(state, panel) : 'off' }) : change(sheetFlag(block, 'header', on))),
    setBorder: (on: boolean) => (panel ? look({ border: on }) : change(sheetFlag(block, 'border', on))),
    move: (step: Step) => {
      const to = stepTo(face, blocks, block, step);

      if (to) {
        change({ type: 'move', layout, id: block.id, row: to.row, col: to.col });
      }
    },
    editPlugin: () => panel && panel.id && dispatch({ type: 'edit', id: panel.id }),
  };
}
