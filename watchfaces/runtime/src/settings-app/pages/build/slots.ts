/**
 * The Build page's four slots as plain data: what each one shows, the change a tap on a readout or a Swap
 * With button makes, and the words around them.
 *
 * A slot on Default shows the desktop's own readout and says so, so the page names the reading the wrist
 * shows rather than the word Default. Each change lands in the open setup through the model, so each is one
 * undo step, and a tap on what the slot already shows takes none.
 */

import { complicationIs, isAssigned } from '../../../../paf/plugins/settings/app/plugins/plugin-view';
import type { LibraryPanel } from '../../../../paf/plugins/settings/app/plugins/plugin-view';
import type { PanelCatalogue, PanelDef } from '../../../../paf/ts/readings/plugin-panels';
import { DESKTOP_NAMES } from '../../../pkjs/look-names';
import { READOUT_DEFAULT, SLOT_COUNT, slotTitle } from '../../models/runtime-look';
import type { RuntimeLook } from '../../models/runtime-look';
import type { RuntimeChange, RuntimeFace } from '../../models/doc.models';
import { PANELS, isPluginPick } from '../../services/plugins';
import { READOUT_NOTHING, readoutOf } from '../../models/readouts';
import { desktopSlots } from '../../models/look-place';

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
  /**
   * The shown readout's short name, for a narrow button. A complication goes by its number, as Comp 1, and a plugin
   * readout keeps its whole name for the button to cut short.
   */
  short: string;
  /** Whether the slot is on Default. */
  isDefault: boolean;
  /** The library panel the slot shows, for a plugin readout or a complication, or undefined. */
  panel?: LibraryPanel;
}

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
      // every complication's name starts the same, so only its number tells them apart on a narrow button
      const short = panel && panel.complication !== undefined ? 'Comp ' + panel.complication : name;

      return { slot, pick, shown, name, short, isDefault, panel };
    }

    return { slot, pick, shown, name: readoutName(shown), short: readoutShort(shown), isDefault };
  });
}

/**
 * What a slot's button under Add Readouts says: the readout's name, and a quieter line under it. A slot on Default
 * says so there. A complication goes by its number, since every complication's name starts the same and a cut
 * name leaves them all reading alike. Its quieter line is its reading now, such as 74%, or Unassigned for one the
 * Pebble app has nothing assigned to. What the app assigned runs as long as Weather: Temperature, which a 360 px
 * card cuts partway, and its second half alone can be as vague as Level.
 *
 * @param view The slot.
 * @param catalogue The phone's complication picks.
 * @return The name, and the line under it or null for none.
 */
export function slotCard(view: SlotView, catalogue: PanelCatalogue): { name: string; line: string | null } {
  if (view.panel && view.panel.complication !== undefined) {
    const number = view.panel.complication;
    const entry = catalogue.complications.find((each) => each.number === number);

    return { name: view.short, line: isAssigned(catalogue, number) ? (entry && entry.reading) || null : complicationIs(catalogue, number) };
  }

  return { name: view.name, line: view.isDefault ? 'Default' : null };
}

/**
 * The change a tap on a readout makes, putting it in the slot. Nothing names the readout it takes out, and a
 * reading that takes another's place names itself, so the page can say what changed and offer the old one back.
 * Default puts the desktop's own readout back and stays quiet, as Swap With does.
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

  if (shown === READOUT_NOTHING) {
    return change;
  }

  if (pick === READOUT_NOTHING) {
    return { ...change, removed: shownName };
  }

  // a reading the slot already shows from Default draws the same, so only a different one says so
  return pick !== READOUT_DEFAULT && pick !== shown ? { ...change, swapped: readoutName(pick) } : change;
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
 * @param note The toast's line, for a swap that says so with Undo. Left out, the swap shows no toast.
 * @return The change.
 */
export function swapChange(open: number, here: SlotView, other: SlotView, note?: string): RuntimeChange {
  const change: RuntimeChange = { type: 'swap', setup: open, from: here.slot, to: other.slot, shown: [landingPick(here.shown, other.slot), landingPick(other.shown, here.slot)] };

  return note ? { ...change, note } : change;
}

/**
 * The other slot showing a complication or a plugin readout, which the sheet's tile for it swaps into this slot.
 * A complication is found by its number, so a slot showing it in another style counts too.
 *
 * @param views The four slots.
 * @param panel The tile's panel.
 * @param here The slot the sheet is open on, which does not count.
 * @return The slot, or -1 for none.
 */
export function slotShowing(views: readonly SlotView[], panel: PanelDef, here: number): number {
  const found = views.find((view) => {
    if (view.slot === here || !view.panel) {
      return false;
    }

    return panel.complication !== undefined ? view.panel.complication === panel.complication : view.panel.id === panel.id;
  });

  return found ? found.slot : -1;
}

/**
 * The toast's line for a swap made from a tile, naming both slots, such as "Moved Energy from Slot 3 to Slot 4,
 * and Steps to Slot 3". A slot on Nothing hands over nothing worth naming.
 *
 * @param here The slot the sheet is open on.
 * @param other The slot the tile's panel comes from.
 * @return The line.
 */
export function swapLine(here: SlotView, other: SlotView): string {
  const moved = 'Moved ' + other.name + ' from ' + slotTitle(other.slot) + ' to ' + slotTitle(here.slot);

  return here.shown === READOUT_NOTHING ? moved : moved + ', and ' + here.name + ' to ' + slotTitle(other.slot);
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
