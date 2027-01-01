/**
 * The Build page's four slots as plain data: what each one shows, the change a tap on a readout or a Swap
 * With button makes, and the words around them.
 *
 * A slot on Default shows the desktop's own readout and says so, so the page names the reading the wrist
 * shows rather than the word Default. Each change lands in the open setup through the model, so each is one
 * undo step, and a tap on what the slot already shows takes none.
 */

import type { LibraryPanel } from '../../../paf/plugins/settings/app/plugins/plugin-view';
import { DESKTOP_NAMES } from '../../pkjs/look-names';
import { READOUT_DEFAULT, SLOT_COUNT } from '../model/look';
import type { RuntimeLook } from '../model/look';
import type { RuntimeChange, RuntimeFace } from '../model/doc';
import { PANELS, isPluginPick } from '../model/plugins';
import { READOUT_NOTHING, readoutOf } from './readouts';
import { desktopSlots } from '../data/looks';

/** The readout a desktop shows in a slot left on Default, from desktop.c. A desktop past the last reads as VS Code, as the watch reads it. */
function defaultReadout(desktop: number, slot: number): number {
  return desktopSlots(desktop).defaults[slot];
}

/** One slot as the page shows it. */
export interface SlotView {
  /** 0 to 3, left to right and then down. */
  slot: number;
  /** The pick the setup holds, Default included. */
  pick: number;
  /** The readout the watch draws there, the desktop's own for a slot on Default. */
  shown: number;
  /** The shown readout's name. */
  name: string;
  /** The shown readout's short name, for a narrow button. */
  short: string;
  /** Whether the slot is on Default. */
  isDefault: boolean;
  /** The library panel the slot shows, for a plugin readout or a complication, or undefined. */
  panel?: LibraryPanel;
}

/** The most letters a plugin readout's name keeps on a narrow button. */
const SHORT_NAME = 8;

/** What a slot whose plugin readout the library lost is called, which only happens after the library was lost. */
const LOST_PANEL = 'Plugin readout';

/**
 * A readout's short name, or its number for an id past the list, which the model never holds.
 *
 * @param id The readout.
 * @return The short name, such as Temp.
 */
export function readoutShort(id: number): string {
  const readout = readoutOf(id);

  return readout ? readout.short : String(id);
}

/**
 * A readout's name, or a plain stand in for an id past the list, which the model never holds.
 *
 * @param id The readout.
 * @return The name.
 */
export function readoutName(id: number): string {
  const readout = readoutOf(id);

  return readout ? readout.name : 'Readout ' + id;
}

/**
 * The open setup's look, or null for an empty setup.
 *
 * @param face Runtime's part.
 * @param open The open setup.
 * @return The look.
 */
export function openLook(face: RuntimeFace, open: number): RuntimeLook | null {
  const setup = face.setups[open];

  return setup ? setup.look : null;
}

/**
 * Each slot of a look as the page shows it. A slot holding a plugin readout or a complication goes by its library
 * panel's name.
 *
 * @param look The look.
 * @param library The plugin readout library.
 * @return The four slots, in order.
 */
export function slotViews(look: RuntimeLook, library: readonly LibraryPanel[]): SlotView[] {
  return look.slots.slice(0, SLOT_COUNT).map((pick, slot) => {
    const isDefault = pick === READOUT_DEFAULT;
    const shown = isDefault ? defaultReadout(look.desktop, slot) : pick;

    if (isPluginPick(shown)) {
      const panel = PANELS.panelOf(library, shown);
      const name = panel ? panel.name : LOST_PANEL;

      return { slot, pick, shown, name, short: name.length > SHORT_NAME ? name.slice(0, SHORT_NAME - 1).trimEnd() + '.' : name, isDefault, panel };
    }

    return { slot, pick, shown, name: readoutName(shown), short: readoutShort(shown), isDefault };
  });
}

/**
 * The change a tap on a readout makes, putting it in the slot. Nothing names the readout it takes out, so the
 * page can say what went and offer it back.
 *
 * @param open The open setup.
 * @param slot The slot the sheet is open on.
 * @param pick The readout tapped, Default and Nothing included.
 * @param shown The readout the slot draws now, the desktop's own for a slot on Default.
 * @param shownName What that readout is called, its library panel's name for a plugin readout. Left out, it is
 *   the readout's own name.
 * @return The change.
 */
export function pickChange(open: number, slot: number, pick: number, shown: number = READOUT_NOTHING, shownName: string = readoutName(shown)): RuntimeChange {
  const change: RuntimeChange = { type: 'slot', setup: open, slot, pick };

  return pick === READOUT_NOTHING && shown !== READOUT_NOTHING ? { ...change, removed: shownName } : change;
}

/**
 * The pick a readout lands as in a slot: Default where every desktop shows that readout there on Default, and
 * the readout itself everywhere else.
 *
 * Default and the readout then draw the same on every desktop, with one difference. A watch saved before the
 * slots, with its steps shown as a distance, still shows that distance in a slot on Default whose own readout is
 * Steps. The page never sees that choice, so writing Steps there would drop it, and a swap there and back would
 * lose it for good.
 *
 * @param readout The readout landing in the slot.
 * @param slot The slot.
 * @return The pick to write.
 */
export function landingPick(readout: number, slot: number): number {
  return DESKTOP_NAMES.every((_name, desktop) => defaultReadout(desktop, slot) === readout) ? READOUT_DEFAULT : readout;
}

/**
 * The change a Swap With button makes, trading the readouts the two slots show. A slot on Default hands over
 * the desktop's own readout there, so the other slot ends up with what the button named rather than its own
 * Default. A readout landing where it is every desktop's Default lands as Default, as landingPick says.
 *
 * @param open The open setup.
 * @param here The slot the sheet is open on.
 * @param other The slot the button names.
 * @return The change.
 */
export function swapChange(open: number, here: SlotView, other: SlotView): RuntimeChange {
  return { type: 'swap', setup: open, from: here.slot, to: other.slot, shown: [landingPick(here.shown, other.slot), landingPick(other.shown, here.slot)] };
}

/**
 * What a slot's button and the sheet's heading call it, such as Slot 2.
 *
 * @param slot The slot, 0 to 3.
 * @return The name.
 */
export function slotTitle(slot: number): string {
  return 'Slot ' + (slot + 1);
}

/**
 * The line under Put Back, saying what Default brings back in this slot on this desktop.
 *
 * @param look The open setup's look.
 * @param slot The slot.
 * @return The line, such as "Default shows Steps here, as Desktop 95 does."
 */
export function defaultLine(look: RuntimeLook, slot: number): string {
  return 'Default shows ' + readoutName(defaultReadout(look.desktop, slot)) + ' here, as ' + DESKTOP_NAMES[look.desktop] + ' does.';
}

/** The picks Put Back offers, in order. */
export const PUT_BACK: readonly { pick: number; name: string }[] = [
  { pick: READOUT_DEFAULT, name: 'Default' },
  { pick: READOUT_NOTHING, name: 'Nothing' },
];
