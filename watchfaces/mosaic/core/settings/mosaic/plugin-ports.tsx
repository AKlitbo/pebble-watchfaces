/**
 * Mosaic's answers to the plugin pages: the plugin editor, the Plugins & Complications page, and the picker ask
 * these rather than reading the grid, the layouts, or the panel pictures themselves. A spot is a cell on the grid,
 * and the picker opens on a cell or on a placed panel to swap.
 */

import type { ComponentChildren } from 'preact';
import { useMemo } from 'preact/hooks';
import type { PanelDef } from '../../../paf/ts/readings/plugin-panels';
import { FAMILY_READING_CHARS } from '../../pkjs/reading-chars';
import type { ModuleData } from '../data';
import type { FaceSetup } from '../face';
import { SIZE_PX, firstSpot, roomFor, spotFor } from '../model/grid';
import type { WatchShape } from '../model/shape';
import { fitBox } from '../../../paf/plugins/settings/app/plugins/fit-box';
import { spanOf } from '../../../paf/plugins/settings/app/plugins/model';
import { PluginsProvider } from '../../../paf/plugins/settings/app/plugins/ports';
import type { PickRow as ShownRow, PluginPorts, PluginStore } from '../../../paf/plugins/settings/app/plugins/ports';
import { PanelPicture } from '../components/panel-picture/panel-picture.tsx';
import { boxCaption, boxColours, pluginPicture } from '../components/panel-picture/panel-picture.ts';
import { writeFace } from '../store/codec';
import { useStore } from '../store/context';
import type { Store } from '../store/context';
import { applyChange, layoutIds, layoutName, noRoomText, sizeNote } from '../store/doc';
import type { Change, MosaicFace } from '../store/doc';
import type { PickAt, Spot } from '../store/store';
import { newHereSpot, pickChange, pickList, startSize } from './pick-list';
import type { PickRow } from './pick-list';

/** Mosaic's answers, as the plugin pages type them. */
export type MosaicPorts = PluginPorts<MosaicFace, Change, Spot, PickAt>;

// the spot the picker reads while it is closed, which never changes so the rows it works out stay put
const NO_PICK: PickAt = { row: 0, col: 0 };

// the box each picker row's picture fits in, in the page's pixels, and the most it is scaled up. every row of a
// size shares one spot, so the rows line up and each keeps the watch's proportions
const PICTURE_ROOM = { width: 180, height: 64 };
const PICTURE_MOST = 1.25;

/**
 * A Plugin panel as mosaic draws it in the open layout's theme.
 *
 * @param props The panel and the size to draw it at.
 * @return The picture.
 */
function MosaicPreview({ panel, width, height }: { panel: PanelDef; width: number; height: number }) {
  const { doc, state, catalogue, shape } = useStore();
  const theme = doc.layouts[state.open].theme;

  return <PanelPicture picture={pluginPicture(panel, catalogue, theme, shape.round !== null)} width={width} height={height} />;
}

/**
 * Mosaic's answers to the plugin pages for one face on one watch.
 *
 * @param face The face, for its grid rule, its sizes, and its panels.
 * @param shape The watch the page draws.
 * @param offered The face's panels the watch can show, which the picker offers.
 * @return The ports.
 */
export function mosaicPorts(face: FaceSetup, shape: WatchShape, offered: ModuleData[]): MosaicPorts {
  return {
    sizes: face.sizes,
    hasPanels: face.data.pluginFirstId !== null,
    round: shape.round !== null,
    chars: FAMILY_READING_CHARS,
    panelPx: (size) => SIZE_PX[size],
    library: (doc) => doc.library,
    layouts: layoutIds,
    layoutName,
    jobs: (doc) => ({ day: doc.day, night: doc.night, quiet: doc.quiet }),
    firstSpot: (doc, layout, size) => firstSpot(face, doc.layouts[layout].blocks, size),
    spotFor: (doc, layout, at, size) => spotFor(face, doc.layouts[layout].blocks, at, size),
    hasRoom: (doc, layout, size) => roomFor(face, doc.layouts[layout].blocks, [size]) !== null,
    noRoom: (size) => noRoomText(face, size),
    sizeNote: (doc, panel) => sizeNote(face, doc, panel),
    apply: (doc, change) => {
      const outcome = applyChange(face, doc, change);

      return { face: outcome.doc, note: outcome.note };
    },
    write: (doc, last = null) => writeFace(face, doc, last),
    savePanel: (panel) => ({ type: 'savePanel', panel }),
    savePlace: (panel, layout, at) => ({ type: 'savePlace', panel, layout, row: at.row, col: at.col }),
    add: (layout, tile, note) => ({ type: 'add', layout, tile, note }),
    takeOff: (doc, layout, panel) => {
      const block = doc.layouts[layout].blocks.find((each) => each.plugin === panel);

      return block ? { type: 'remove', layout, id: block.id } : null;
    },
    deletePanel: (id) => ({ type: 'deletePanel', id }),
    duplicatePanel: (id) => ({ type: 'duplicatePanel', id }),
    // Rows gives every field its own line, so only Big Value is held to its caption lines
    captionRoom: (view, panel) => (panel.style === 'rows' ? Math.max(0, view.fields.length - 1) : boxCaption(view, panel.size, shape.round !== null).room),
    boxColours: (doc, layout, colours) => boxColours(colours, doc.layouts[layout].theme),
    Preview: MosaicPreview,
    pickList: (doc, layout, at, catalogue, written) => pickList({ face, offered, doc, catalogue, written, shape }, layout, at),
    isSwap: (at) => Boolean(at.swap),
    pickSize: (doc, layout, at, sizes) => startSize(sizes, at.swap ? doc.layouts[layout].blocks.find((block) => block.id === at.swap) : undefined),
    pickChange: (at, layout, row: ShownRow) => pickChange(at, layout, row as PickRow),
    pickSpot: (doc, layout, at, size) => newHereSpot({ face, doc }, layout, at, size),
    pickPicture: (shown: ShownRow) => {
      const row = shown as PickRow;
      const span = spanOf(row.size);
      const box = fitBox(shape.rect(row.row, row.col, span.w, span.h), PICTURE_ROOM, PICTURE_MOST, Math.round);

      return <PanelPicture picture={row.draw()} width={box.width} height={box.height} />;
    },
  };
}

/**
 * What the plugin pages read, from mosaic's store.
 *
 * @param store Mosaic's store as it stands.
 * @param ports Mosaic's answers for the face and the watch.
 * @return The plugin pages' store.
 */
export function pluginStoreOf(store: Store, ports: MosaicPorts): PluginStore<MosaicFace, Change, Spot, PickAt> {
  const { state } = store;

  return {
    ports,
    face: store.doc,
    page: {
      open: state.open,
      editing: state.editing,
      editAt: state.editAt,
      pickAt: state.pickAt || NO_PICK,
      areaTab: state.areaTab,
      focusPanel: state.focusPanel,
      headerBefore: state.headerBefore,
      editorUndo: state.toast ? state.toast.editorUndo : undefined,
    },
    host: store.host,
    catalogue: store.catalogue,
    assignment: store.assignment,
    written: store.written,
    readPlugin: store.readPlugin,
    dispatch: store.dispatch,
    change: store.change,
  };
}

/**
 * Puts mosaic's answers on the page for the plugin pages under it.
 *
 * @param props What it holds.
 * @return The provider.
 */
export function MosaicPlugins({ children }: { children: ComponentChildren }) {
  const store = useStore();
  const { face, shape, offered } = store;
  const ports = useMemo(() => mosaicPorts(face, shape, offered), [face, shape, offered]);

  return <PluginsProvider value={pluginStoreOf(store, ports)}>{children}</PluginsProvider>;
}
