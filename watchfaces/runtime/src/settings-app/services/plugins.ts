/**
 * How Runtime's slots name plugin readouts, for the framework's rules over picks that name a watch number.
 *
 * A slot showing a plugin readout or a complication is saved as a pick past Runtime's own readouts, 24 to 39,
 * one for each of the framework's watch numbers, so pick 24 is watch number 1. Inside the page each library
 * panel that sits in a slot keeps its watch number in `number`, 1 to 16, and its slots hold the pick for that
 * number, so a swap or a copy between setups moves a plugin readout the same way it moves one of Runtime's own.
 * The save hands the numbers out again and writes each slot from what it handed out, so the codes and
 * READINGS_PANELS always name the same panel.
 */

import { numberedPanels } from '../../../paf/plugins/settings/app/plugins/numbered-panels';
import type { NumberedPanels, PanelLists } from '../../../paf/plugins/settings/app/plugins/numbered-panels';
import type { PanelControls } from '../../../paf/plugins/settings/app/plugins/ports';
import type { PanelSize } from '../../../paf/ts/readings/plugin-panels';
import { READOUT_NOTHING } from '../models/readouts';
import type { RuntimeFace } from '../models/doc.models';
import { PICK_COUNT, READOUT_COUNT, READOUT_DEFAULT } from '../models/runtime-look';

/** The one size a plugin readout comes in, which the shared editor's grid counts as a 1x2. */
export const SLOT_SIZE: PanelSize = '1x2';

/** The pick for watch number 1, the first past Runtime's own readouts, plugin_picks.h's PLUGIN_PICK_FIRST. */
export const PLUGIN_PICK_FIRST = READOUT_COUNT;

/**
 * The plugin editor's look controls Runtime offers, which is only the label's text. A slot draws in the desktop's
 * own style, its label shaped the desktop's way, one line in the desktop's own colours with no box around it, so a
 * border, a colour, Rows, or a gauge picked on the page would change nothing on the wrist. The label always shows,
 * so it is Auto or Custom with no switch to turn it off.
 */
export const RUNTIME_CONTROLS: PanelControls = { header: 'text', border: false, colours: false, style: false, gauges: false };

/**
 * Whether a slot's pick is a plugin readout's.
 *
 * @param pick The pick.
 * @return True for 24 to 39.
 */
export function isPluginPick(pick: number): boolean {
  return Number.isInteger(pick) && pick >= PLUGIN_PICK_FIRST && pick < PICK_COUNT;
}

/**
 * The pick a watch number is saved under.
 *
 * @param number The watch number, 1 to 16.
 * @return The pick.
 */
export function pickOfNumber(number: number): number {
  return PLUGIN_PICK_FIRST + number - 1;
}

/**
 * The part with every setup's slots passed through a change. A setup whose slots come back as they were stays the
 * same object, which is how an undo finds the setup a change touched and opens it.
 */
function mapSetups(face: RuntimeFace, change: (slots: number[]) => number[]): RuntimeFace {
  let changed = false;
  const setups = face.setups.map((setup) => {
    if (!setup) {
      return setup;
    }

    const slots = change(setup.look.slots);

    if (slots === setup.look.slots) {
      return setup;
    }

    changed = true;
    return { name: setup.name, look: { ...setup.look, slots } };
  });

  return changed ? { ...face, setups } : face;
}

/**
 * Runtime's slots as the framework's numbered panel rules take them. Every list is a setup's slots, all of them
 * saved, so there is nothing the page only remembers. A readout taken off goes to Nothing, and one that cannot
 * come along goes back to Default, as a watch from before plugin readouts stored a pick past its list.
 */
export const RUNTIME_LISTS: PanelLists<RuntimeFace> = {
  numberOf: (pick) => (isPluginPick(pick) ? pick - PLUGIN_PICK_FIRST + 1 : null),
  withNumber: (_pick, number) => pickOfNumber(number),
  sizeOf: () => SLOT_SIZE,
  removed: READOUT_NOTHING,
  dropped: READOUT_DEFAULT,
  controls: RUNTIME_CONTROLS,
  mapLists: mapSetups,
  saved: (face) => ({ looks: face.setups.map((setup) => (setup ? setup.look.slots : [])), more: [] }),
  mapSaved: mapSetups,
};

/** The rules over Runtime's slots: which panel a pick names, what each setup places, and the three stores. */
export const PANELS: NumberedPanels<RuntimeFace> = numberedPanels(RUNTIME_LISTS);
