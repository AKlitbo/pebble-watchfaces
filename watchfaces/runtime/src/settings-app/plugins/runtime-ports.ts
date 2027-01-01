/**
 * Runtime's answers to the plugin pages: the plugin editor and the Plugins & Complications page ask these rather
 * than reading the setups, the slots, or the slot pictures themselves.
 *
 * A look the plugin pages count is a setup, so there are five, and a spot is a slot of a setup, 0 to 3. Runtime's
 * readout sheet is its picker, so the picker's ports answer for the slot the sheet is open on.
 */

import { SETUP_NOUN, fullSetupName } from '../../../paf/plugins/settings/app/library/setups';
import type { PluginPorts } from '../../../paf/plugins/settings/app/plugins/ports';
import { slotBox } from '../build/paint';
import { lookPlace } from '../data/looks';
import type { PickAt } from '../face';
import { MODEL } from '../face';
import { KEEPS_SIZE, NO_FREE_SLOT, firstFreeSlot } from '../model/apply';
import type { RuntimeChange, RuntimeFace } from '../model/doc';
import { SLOT_COUNT } from '../model/look';
import { RUNTIME_CONTROLS, SLOT_SIZE, layoutIds, placedIn } from '../model/plugins';
import { SETUP_RULES } from '../model/setups';
import { pickChange, pickList } from './pick-list';
import { RUNTIME_CHARS } from './plugin-shows';

/** Runtime's answers, as the plugin pages type them. */
export type RuntimePorts = PluginPorts<RuntimeFace, RuntimeChange, number, PickAt>;

/** The one size a plugin readout comes in, which the pages call a Slot and print no grid for. */
export const RUNTIME_SIZES: RuntimePorts['sizes'] = [{ key: SLOT_SIZE, label: 'Slot' }];

/**
 * The setup's desktop a slot is drawn on: the setup's own, or the Day setup's for an empty one.
 *
 * @param face The part.
 * @param open The setup.
 * @return The desktop.
 */
function desktopAt(face: RuntimeFace, open: number): number {
  const setup = face.setups[open] || face.setups[face.day];

  return setup ? lookPlace(setup.look).desktop : 0;
}

/**
 * Runtime's answers to the plugin pages with one setup open.
 *
 * @param open The setup open on the page, whose desktop sizes the editor's picture.
 * @param Preview The picture of a panel in the open setup's look, which the page draws.
 * @return The ports.
 */
export function runtimePorts(open: number, Preview: RuntimePorts['Preview']): RuntimePorts {
  return {
    sizes: RUNTIME_SIZES,
    round: false,
    chars: RUNTIME_CHARS,
    // the widest slot of the open setup's desktop, which every slot's picture fits inside
    panelPx: (_size, face) => {
      const desktop = desktopAt(face, open);
      const boxes = Array.from({ length: SLOT_COUNT }, (_each, slot) => slotBox(desktop, slot));
      const widest = boxes.reduce((most, box) => (box.w > most.w ? box : most));

      return { width: widest.w, height: widest.h };
    },
    controls: RUNTIME_CONTROLS,
    library: (face) => face.library,
    layouts: layoutIds,
    noun: SETUP_NOUN,
    layoutName: (face, index) => fullSetupName(SETUP_RULES, face, index),
    jobs: (face) => ({ day: face.day, night: face.night, quiet: face.quiet }),
    firstSpot: (face, layout) => {
      const setup = face.setups[layout];
      const slot = setup ? firstFreeSlot(setup.look) : -1;

      return slot < 0 ? null : slot;
    },
    // every slot takes a plugin readout, whatever it shows now
    spotFor: (face, layout, at) => (face.setups[layout] && at >= 0 && at < SLOT_COUNT ? at : null),
    noRoom: () => NO_FREE_SLOT,
    sizeNote: () => KEEPS_SIZE,
    apply: (face, change) => MODEL.apply(face, change, {}),
    write: (face, last = null) => {
      const written = MODEL.write(face, {}, last);

      return { readings: written.readings, refused: written.refused };
    },
    savePanel: (panel) => ({ type: 'savePanel', panel }),
    savePlace: (panel, layout, at) => ({ type: 'savePlace', panel, setup: layout, slot: at }),
    add: (layout, tile, note) => ({ type: 'addPanel', setup: layout, tile, note }),
    takeOff: (face, layout, panel) => {
      const setup = face.setups[layout];

      return setup && placedIn(face.library, setup.look.slots).includes(panel) ? { type: 'takeOff', setup: layout, panel } : null;
    },
    deletePanel: (id) => ({ type: 'deletePanel', id }),
    duplicatePanel: (id) => ({ type: 'duplicatePanel', id }),
    // a slot is one line, so it draws the first field and nothing under it
    captionRoom: () => 0,
    // the watch draws a slot in the look's own colours, whatever colours the panel names, with nothing behind it
    boxColours: () => ({ accent: 'currentColor', value: 'currentColor', icon: 'currentColor', sub: 'currentColor', background: 'transparent' }),
    Preview,
    pickList: (face, layout, at, catalogue, written) => pickList({ face, catalogue, written, readingsOf: (part) => MODEL.write(part, {}, null).readings }, layout, at),
    isSwap: () => false,
    pickSize: (_face, _layout, _at, sizes) => sizes[0] || null,
    pickChange,
    pickSpot: (face, layout, at) => (face.setups[layout] && at.slot >= 0 ? at.slot : null),
    // the readout sheet draws its own tiles, so the shared picker's pictures are never asked for
    pickPicture: () => null,
  };
}

