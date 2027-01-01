/**
 * The Build page's shared state for the setup open in the page: the slot whose readout sheet is open, the chip
 * the sheet shows, and the library and the phone's readings a plugin readout's slot draws from.
 *
 * BuildProvider holds it for the watch and the readout sheet, so the app's frame can place each where it
 * wants. Every edit is one of the model's changes on the open setup, so Undo steps back through each.
 */

import { createContext } from 'preact';
import type { ComponentChildren } from 'preact';
import { useContext, useEffect, useMemo, useState } from 'preact/hooks';
import { useShell } from '../../../../paf/plugins/settings/app/context.tsx';
import type { OpenAction, OpenState } from '../../../../paf/plugins/settings/app/library/open-setup';
import type { PanelTile } from '../../../../paf/plugins/settings/app/plugins/plugin-view';
import type { RuntimeChange, RuntimeFace } from '../../models/doc.models';
import type { RuntimeLook } from '../../models/runtime-look';
import type { PluginWords } from '../../components/screen/plugin-shows';
import { chipFor } from './components/slot-sheet/palette';
import { openLook, pickChange, slotViews, swapChange, swapLine } from './slots';

/** Everything the Build page's parts share. */
export interface Build {
  face: RuntimeFace;
  open: number;
  /** The open setup's look, or null for an empty setup. */
  look: RuntimeLook | null;
  /** The slot whose readout sheet is open, or -1. */
  slot: number;
  /**
   * The chip the readout sheet shows.
   *
   * @param waiting Whether a complication picked in the Pebble app waits for a slot on the open setup.
   * @return The chip's name.
   */
  chipOf(waiting: boolean): string;
  /** The library and the phone's readings, which a slot holding a plugin readout draws. */
  words: PluginWords;
  openSlot(slot: number): void;
  closeSlot(): void;
  pickChip(chip: string): void;
  /** Puts a readout in the sheet's slot and closes the sheet. */
  pick(pick: number): void;
  /** Puts a complication or a library panel in the sheet's slot and closes the sheet. */
  pickPanel(tile: PanelTile): void;
  /** Trades the sheet's slot with another and closes the sheet. */
  swap(other: number): void;
  /**
   * Trades the sheet's slot with the one showing a tile tapped on the sheet, with a toast naming both slots and
   * offering Undo, and closes the sheet.
   */
  swapIn(other: number): void;
}

const BuildContext = createContext<Build | null>(null);

/**
 * The Build page's shared state, from anywhere under BuildProvider.
 *
 * @return The state.
 */
export function useBuild(): Build {
  const build = useContext(BuildContext);

  if (!build) {
    throw new Error('useBuild outside BuildProvider');
  }

  return build;
}

/** The slot sheet open on one setup. */
interface Held {
  open: number;
  slot: number;
}

/**
 * Holds the Build page's shared state for the parts under it.
 *
 * @param props The parts.
 * @return The provider.
 */
export function BuildProvider({ children }: { children: ComponentChildren }) {
  const { state, doc, change, catalogue } = useShell<RuntimeFace, RuntimeChange, OpenState, OpenAction>();
  const face = doc.face;
  const words = useMemo(() => ({ library: face.library, catalogue }), [face.library, catalogue]);
  const open = state.open;
  const look = openLook(face, open);
  const [held, hold] = useState<Held>({ open, slot: -1 });
  const [chip, setChip] = useState<string | null>(null);
  // a slot names a spot on the setup it was tapped on, so the sheet shows only over that setup and only while
  // the setup holds a look
  const slot = look && held.open === open ? held.slot : -1;
  const closeSlot = () => hold({ open, slot: -1 });

  const empty = look === null;

  // an undo that opens another setup or empties this one lets the sheet go, so a redo or coming back to the
  // setup does not bring it back
  useEffect(() => {
    hold((now) => (now.open === open && (!empty || now.slot < 0) ? now : { open, slot: -1 }));
  }, [open, empty]);

  const build: Build = {
    face,
    open,
    look,
    slot,
    chipOf: (waiting) => chipFor(chip, waiting),
    words,
    openSlot: (tapped) => hold({ open, slot: tapped }),
    closeSlot,
    pickChip: setChip,
    pick: (pick) => {
      // a tap on what the slot already shows changes nothing, so the model hands the same part back and no
      // undo step is taken
      if (look && slot >= 0) {
        const here = slotViews(look, face.library)[slot];

        change(pickChange(open, slot, pick, here.shown, here.name));
      }

      closeSlot();
    },
    pickPanel: (tile) => {
      if (look && slot >= 0) {
        change({ type: 'placePanel', setup: open, tile, slot });
      }

      closeSlot();
    },
    swap: (other) => {
      if (look && slot >= 0) {
        const views = slotViews(look, face.library);

        change(swapChange(open, views[slot], views[other]));
      }

      closeSlot();
    },
    // a Swap With button names the other slot on its face, but a tile only shows ✓ On, so the toast says where each
    // readout went
    swapIn: (other) => {
      if (look && slot >= 0) {
        const views = slotViews(look, face.library);

        change(swapChange(open, views[slot], views[other], swapLine(views[slot], views[other])));
      }

      closeSlot();
    },
  };

  return <BuildContext.Provider value={build}>{children}</BuildContext.Provider>;
}
