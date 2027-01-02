/**
 * Panel-kit's answers to the plugin pages: the plugin editor, the Plugins & Complications page, and the picker ask
 * these rather than reading the grid, the layouts, or the panel pictures themselves. A spot is a cell on the grid,
 * and the picker opens on a cell or on a placed panel to swap.
 */

import type { ComponentChildren } from 'preact';
import { useMemo } from 'preact/hooks';
import type { PanelDef } from '../../../../paf/ts/readings/plugin-panels';
import { FAMILY_READING_CHARS } from '../../../pkjs/plugins/reading-chars';
import type { ModuleData } from '../../models/settings-data.models';
import type { FaceSetup } from '../../models/face.models';
import { SIZE_PX, spotFor } from '../../models/grid-spots';
import type { WatchShape } from '../../models/watch-shape';
import { fitBox } from '../../../../paf/plugins/settings/app/plugins/fit-box';
import { spanOf } from '../../../../paf/plugins/settings/app/plugins/model';
import { PluginsProvider, pluginStoreOf } from '../../../../paf/plugins/settings/app/plugins/ports';
import type { PickRow as ShownRow, PluginPorts } from '../../../../paf/plugins/settings/app/plugins/ports';
import { PanelPicture } from '../../components/panel-picture/panel-picture.component.tsx';
import { boxCaption, boxColours, layoutTheme, pluginPicture } from '../../components/panel-picture/panel-picture.ts';
import { writeFace } from '../../services/codec/settings-codec';
import { useStore } from '../../services/store/store.context';
import { applyChange, layoutName, noRoomText, sizeNote } from '../../services/store/doc';
import type { Change, PanelKitFace } from '../../services/store/doc';
import type { PickAt, Spot } from '../../services/store/store';
import { newHereSpot, pickChange, pickList, startSize } from './pick-list';
import { spotPorts } from './plugin-budget';
import type { PickRow } from './pick-list';

/** Panel-kit's answers, as the plugin pages type them. */
export type PanelKitPorts = PluginPorts<PanelKitFace, Change, Spot, PickAt>;

// the spot the picker reads while it is closed, which never changes so the rows it works out stay put
const NO_PICK: PickAt = { row: 0, col: 0 };

// the box each picker row's picture fits in, in the page's pixels, and the most it is scaled up. every row of a
// size shares one spot, so the rows line up and each keeps the watch's proportions
const PICTURE_ROOM = { width: 180, height: 64 };
const PICTURE_MOST = 1.25;

/**
 * A Plugin panel as panel-kit draws it in the open layout's theme.
 *
 * @param props The panel and the size to draw it at.
 * @return The picture.
 */
function PanelKitPreview({ panel, width, height }: { panel: PanelDef; width: number; height: number }) {
  const { face, doc, state, catalogue, shape } = useStore();
  const theme = layoutTheme(face, doc, state.open);

  return <PanelPicture picture={pluginPicture(panel, catalogue, theme, shape.round !== null)} width={width} height={height} />;
}

/**
 * Panel-kit's answers to the plugin pages for one face on one watch.
 *
 * @param face The face, for its grid rule, its sizes, and its panels.
 * @param shape The watch the page draws.
 * @param offered The face's panels the watch can show, which the picker offers.
 * @return The ports.
 */
export function panelKitPorts(face: FaceSetup, shape: WatchShape, offered: ModuleData[]): PanelKitPorts {
  return {
    ...spotPorts(face),
    round: shape.round !== null,
    chars: FAMILY_READING_CHARS,
    panelPx: (size) => SIZE_PX[size],
    layoutName,
    spotFor: (doc, layout, at, size) => spotFor(face, doc.layouts[layout].blocks, at, size),
    noRoom: (size) => noRoomText(face, size),
    sizeNote: (doc, panel) => sizeNote(face, doc, panel),
    apply: (doc, change) => {
      const outcome = applyChange(face, doc, change);

      return { face: outcome.doc, note: outcome.note };
    },
    write: (doc, last = null) => writeFace(face, doc, last),
    savePlace: (panel, layout, at) => ({ type: 'savePlace', panel, layout, row: at.row, col: at.col }),
    add: (layout, tile, note) => ({ type: 'add', layout, tile, note }),
    takeOff: (doc, layout, panel) => {
      const block = doc.layouts[layout].blocks.find((each) => each.plugin === panel);

      return block ? { type: 'remove', layout, id: block.id } : null;
    },
    // Rows gives every field its own line, so only Big Value is held to its caption lines
    captionRoom: (view, panel) => (panel.style === 'rows' ? Math.max(0, view.fields.length - 1) : boxCaption(view, panel.size, shape.round !== null).room),
    boxColours: (doc, layout, colours) => boxColours(colours, layoutTheme(face, doc, layout)),
    Preview: PanelKitPreview,
    pickList: (doc, layout, at, catalogue, written) => pickList({ face, offered, doc, catalogue, written, shape }, layout, at),
    pickSpot: (doc, layout, at, size) => newHereSpot({ face, doc }, layout, at, size),
    picker: {
      isSwap: (at) => Boolean(at.swap),
      pickSize: (doc, layout, at, sizes) => startSize(sizes, at.swap ? doc.layouts[layout].blocks.find((block) => block.id === at.swap) : undefined),
      pickChange: (at, layout, row: ShownRow) => pickChange(at, layout, row as PickRow),
      pickPicture: (shown: ShownRow) => {
        const row = shown as PickRow;
        const span = spanOf(row.size);
        const box = fitBox(shape.rect(row.row, row.col, span.w, span.h), PICTURE_ROOM, PICTURE_MOST, Math.round);

        return <PanelPicture picture={row.draw()} width={box.width} height={box.height} />;
      },
    },
  };
}

/**
 * Puts panel-kit's answers on the page for the plugin pages under it.
 *
 * @param props What it holds.
 * @return The provider.
 */
export function PanelKitPlugins({ children }: { children: ComponentChildren }) {
  const store = useStore();
  const { face, shape, offered } = store;
  const ports = useMemo(() => panelKitPorts(face, shape, offered), [face, shape, offered]);

  return <PluginsProvider value={pluginStoreOf({ ...store, doc: { face: store.doc } }, ports, NO_PICK)}>{children}</PluginsProvider>;
}
