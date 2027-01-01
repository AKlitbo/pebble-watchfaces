/**
 * The rules for plugin readouts in Runtime's part: how a slot's pick names a library panel, which lists the
 * readings budget counts, and how a panel is numbered, taken off, and left out of a code that leaves this phone.
 *
 * A slot showing a plugin readout or a complication is saved as a pick past Runtime's own readouts, 24 to 39,
 * one for each of the framework's watch numbers, so pick 24 is watch number 1. Inside the page each library
 * panel that sits in a slot keeps its watch number in `number`, 1 to 16, and its slots hold the pick for that
 * number, so a swap or a copy between setups moves a plugin readout the same way it moves one of Runtime's own.
 * The save hands the numbers out again and writes each slot from what it handed out, so the codes and
 * READINGS_PANELS always name the same panel.
 */

import { PANEL_NUMBERS } from '../../../paf/plugins/settings/app/plugins/model';
import type { LibraryPanel } from '../../../paf/plugins/settings/app/plugins/plugin-view';
import type { PanelControls } from '../../../paf/plugins/settings/app/plugins/ports';
import type { PanelSize } from '../../../paf/ts/readings/plugin-panels';
import { READOUT_NOTHING } from '../build/readouts';
import type { RuntimeFace } from './doc';
import { PICK_COUNT, READOUT_COUNT, READOUT_DEFAULT } from './look';

/** The one size a plugin readout comes in, which the shared editor's grid counts as a 1x2. */
export const SLOT_SIZE: PanelSize = '1x2';

/** The pick for watch number 1, the first past Runtime's own readouts, plugin_picks.h's PLUGIN_PICK_FIRST. */
export const PLUGIN_PICK_FIRST = READOUT_COUNT;



/**
 * The plugin editor's look controls Runtime leaves out, which is all of them. A slot draws in the desktop's own
 * style, its label shaped the desktop's way, one line in the desktop's own colours with no box around it, so a
 * header, a border, a colour, Rows, or a gauge picked on the page would change nothing on the wrist.
 */
export const RUNTIME_CONTROLS: PanelControls = { header: false, border: false, colours: false, style: false, gauges: false };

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
 * The library panel a slot's pick stands for: the one holding the pick's watch number.
 *
 * @param library The library.
 * @param pick The slot's pick.
 * @return The panel, or undefined for a pick that is Runtime's own or names a number no panel holds.
 */
export function panelOfPick(library: readonly LibraryPanel[], pick: number): LibraryPanel | undefined {
  if (!isPluginPick(pick)) {
    return undefined;
  }

  const number = pick - PLUGIN_PICK_FIRST + 1;

  return library.find((panel) => panel.number === number);
}

/**
 * The library ids a setup's slots place, each once, in slot order.
 *
 * @param library The library.
 * @param slots The slots' picks.
 * @return The ids.
 */
export function placedIn(library: readonly LibraryPanel[], slots: readonly number[]): string[] {
  const ids: string[] = [];

  slots.forEach((pick) => {
    const panel = panelOfPick(library, pick);

    if (panel && panel.id && !ids.includes(panel.id)) {
      ids.push(panel.id);
    }
  });

  return ids;
}

/**
 * Every setup's placed plugin readouts by library id, an empty setup as none, as the plugin pages and the
 * readings budget count them.
 *
 * @param face The part.
 * @return One list of ids for each setup.
 */
export function layoutIds(face: RuntimeFace): string[][] {
  return face.setups.map((setup) => (setup ? placedIn(face.library, setup.look.slots) : []));
}

/** The watch numbers some setup's slots hold, with the panel holding each. */
function numbersInUse(face: RuntimeFace): Map<number, string> {
  const used = new Map<number, string>();

  face.setups.forEach((setup) =>
    (setup ? setup.look.slots : []).forEach((pick) => {
      const panel = panelOfPick(face.library, pick);

      if (panel && panel.id && panel.number !== undefined) {
        used.set(panel.number, panel.id);
      }
    })
  );

  return used;
}

/** A library panel with its number let go, as one that sits nowhere gives it up to the panel taking it. */
function withoutNumber(panel: LibraryPanel): LibraryPanel {
  const rest = { ...panel };

  delete rest.number;
  return rest;
}

/**
 * The part with a library panel holding a watch number, ready to go in a slot. A panel that sits somewhere keeps
 * its number. One that sits nowhere keeps the number it was read with while no other panel holds it, so a panel
 * placed again on a reopened page reads the slots it had, and otherwise takes the lowest free one.
 *
 * @param face The part.
 * @param id The library panel's id.
 * @return The part and the panel's number, or null when every number is held by another panel.
 */
export function numbered(face: RuntimeFace, id: string): { face: RuntimeFace; number: number } | null {
  const panel = face.library.find((each) => each.id === id);

  if (!panel) {
    return null;
  }

  const used = numbersInUse(face);

  if (panel.number !== undefined && (used.get(panel.number) === undefined || used.get(panel.number) === id)) {
    return { face, number: panel.number };
  }

  for (let number = 1; number <= PANEL_NUMBERS; number++) {
    if (!used.has(number)) {
      const library = face.library.map((each) => (each.id === id ? { ...each, number } : each.number === number ? withoutNumber(each) : each));

      return { face: { ...face, library }, number };
    }
  }

  return null;
}

/**
 * A setup's slots with every plugin readout put back to Default. A code going to another phone leaves them out,
 * since its numbers would name that phone's panels, and so does a code pasted in from one.
 *
 * @param slots The slots' picks.
 * @return The picks, each plugin readout as Default.
 */
export function withoutPlugins(slots: readonly number[]): number[] {
  return slots.map((pick) => (isPluginPick(pick) ? READOUT_DEFAULT : pick));
}

/**
 * A setup's slots with every plugin readout whose number no library panel holds put back to Default, which is how
 * the page reads a setup after the library was lost, or a pick a Clay page saved past its list. A watch from before
 * plugin readouts stored such a pick as Default, and the save then writes what it holds.
 *
 * @param slots The slots' picks.
 * @param library The library.
 * @return The picks.
 */
export function keptPlugins(slots: readonly number[], library: readonly LibraryPanel[]): number[] {
  return slots.map((pick) => (isPluginPick(pick) && !panelOfPick(library, pick) ? READOUT_DEFAULT : pick));
}

/**
 * The part with a library panel taken off every setup, its slots put on Nothing, so no setup names a number the
 * library is about to lose.
 *
 * @param face The part.
 * @param id The library panel's id.
 * @return The part, every setup the panel is not on kept as the same object.
 */
export function offEverywhere(face: RuntimeFace, id: string): RuntimeFace {
  const setups = face.setups.map((setup) => {
    if (!setup || !setup.look.slots.some((pick) => panelOfPick(face.library, pick)?.id === id)) {
      return setup;
    }

    const slots = setup.look.slots.map((pick) => (panelOfPick(face.library, pick)?.id === id ? READOUT_NOTHING : pick));

    return { name: setup.name, look: { ...setup.look, slots } };
  });

  return { ...face, setups };
}

/**
 * A setup's slots with each plugin readout written under the number a save handed out, so the code and
 * READINGS_PANELS name the same panel. A panel the save handed no number reads as Nothing, which only happens to
 * one the save could not fit.
 *
 * @param slots The slots' picks.
 * @param library The library, with the numbers the page holds.
 * @param numbers The numbers the save handed out, by library id.
 * @return The picks.
 */
export function slotsNumbered(slots: readonly number[], library: readonly LibraryPanel[], numbers: Record<string, number>): number[] {
  return slots.map((pick) => {
    if (!isPluginPick(pick)) {
      return pick;
    }

    const panel = panelOfPick(library, pick);
    const number = panel && panel.id ? numbers[panel.id] : undefined;

    return number === undefined ? READOUT_NOTHING : pickOfNumber(number);
  });
}
