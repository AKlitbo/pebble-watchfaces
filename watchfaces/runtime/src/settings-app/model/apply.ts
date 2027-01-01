/**
 * Each change to Runtime's part, as a plain function of the part.
 *
 * A change that is refused, or that would leave the part as it was, hands the same part back, so it takes no
 * undo step. A change keeps every setup it does not touch as the same object, which is how an undo finds the
 * setup it changed and opens it. The Setups sheet's changes go to the settings plugin's setups over Runtime's
 * rules, the plugin readout changes to the settings plugin's library edits, and the look changes are Runtime's
 * own.
 */

import { libraryNotes } from '../../../paf/plugins/settings/app/library/library-words';
import { SETUP_NOUN, SETUP_TAKES_AWAY, applySetupChange, fullSetupName, isSetupChange } from '../../../paf/plugins/settings/app/library/setups';
import { deletePanel, duplicatePanel, savePanel, savePlace, secondCopy, tilePanel, tileSize } from '../../../paf/plugins/settings/app/plugins/library-edits';
import { NUMBERS_FULL, placedLine } from '../../../paf/plugins/settings/app/plugins/model';
import type { LibraryPanel, PanelTile } from '../../../paf/plugins/settings/app/plugins/plugin-view';
import type { FaceOutcome } from '../../../paf/plugins/settings/app/types';
import { READOUT_NOTHING } from '../build/readouts';
import { slotTitle } from '../build/slots';
import { SETUP_COUNT } from './codec';
import type { RuntimeChange, RuntimeFace, RuntimeSetup } from './doc';
import { DESKTOP_COUNT, DESKTOP_THEME_COUNT, PICK_COUNT, READOUT_COUNT, SLOT_COUNT, THEME_COUNT, copyLook, sameLook } from './look';
import type { RuntimeLook } from './look';
import { PANELS, pickOfNumber } from './plugins';
import { SETUP_RULES } from './setups';

/** The changes to the plugin readout library or a plugin readout in a slot. */
type PanelChange = Extract<RuntimeChange, { type: 'placePanel' | 'addPanel' | 'takeOff' | 'savePanel' | 'savePlace' | 'deletePanel' | 'duplicatePanel' | 'library' }>;

/** The panel changes by type, for telling one apart from the look changes. */
const PANEL_CHANGES: readonly string[] = ['placePanel', 'addPanel', 'takeOff', 'savePanel', 'savePlace', 'deletePanel', 'duplicatePanel', 'library'];

/** Whether a change is one of the plugin readout changes. */
function isPanelChange(change: RuntimeChange): change is PanelChange {
  return PANEL_CHANGES.includes(change.type);
}

/**
 * The changes that take something away, whose line carries Undo. A slot change only has one when Nothing takes a
 * readout out or a reading takes another's place, and a swap only when a tile on the readout sheet moves a
 * readout over from another slot. Placing a plugin readout takes whatever the slot showed before.
 */
export const TAKES_AWAY: readonly RuntimeChange['type'][] = [...SETUP_TAKES_AWAY, 'slot', 'swap', 'placePanel', 'addPanel', 'takeOff', 'savePlace', 'deletePanel', 'library'];

/** Why a setup turns away a second copy of a plugin readout, which would only show the same reading twice. */
export const ALREADY_ON = 'Already on this setup.';

/** Why a plugin readout finds no slot to go in. */
export const NO_FREE_SLOT = 'All ' + SLOT_COUNT + ' slots are full. Tap a slot on Build to replace it.';

/** Why a placed plugin readout keeps its size, which is the only one Runtime has. */
export const KEEPS_SIZE = 'A plugin readout always fills one slot.';

const NOTES = libraryNotes(SETUP_NOUN);

/** The toast's line for a plugin readout placed in a slot, naming the slot, such as "Placed Energy in Slot 4 on VSCode Dark". */
function placedInSlot(face: RuntimeFace, index: number, name: string, slot: number): string {
  return placedLine(name, fullSetupName(SETUP_RULES, face, index), slotTitle(slot));
}

/** Whether a value is a whole number from 0 up to the count. */
function inRange(value: number, count: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < count;
}

/** The part with one setup's look replaced, keeping its name and every other setup as the same object. */
function withLook(face: RuntimeFace, index: number, setup: RuntimeSetup, look: RuntimeLook): RuntimeFace {
  const setups = face.setups.slice();

  setups[index] = { name: setup.name, look };
  return { ...face, setups };
}

/** A change to the look of the setup it names, or null when it is refused or changes nothing. */
function lookChange(look: RuntimeLook, change: RuntimeChange): RuntimeLook | null {
  const next = copyLook(look);

  switch (change.type) {
    // the picks are shared by every desktop and a setup keeps both themes, so a desktop change moves nothing else
    case 'desktop':
      if (!inRange(change.desktop, DESKTOP_COUNT) || change.desktop === look.desktop) {
        return null;
      }

      next.desktop = change.desktop;
      return next;

    case 'theme':
      if (!inRange(change.theme, THEME_COUNT) || change.theme === look.theme) {
        return null;
      }

      next.theme = change.theme;
      return next;

    case 'desktopTheme':
      if (!inRange(change.desktopTheme, DESKTOP_THEME_COUNT) || change.desktopTheme === look.desktopTheme) {
        return null;
      }

      next.desktopTheme = change.desktopTheme;
      return next;

    // a slot change only picks Runtime's own readouts, so a plugin readout always comes in numbered
    case 'slot':
      if (!inRange(change.slot, SLOT_COUNT) || !inRange(change.pick, READOUT_COUNT) || look.slots[change.slot] === change.pick) {
        return null;
      }

      next.slots[change.slot] = change.pick;
      return next;

    // two slots showing the same readout swap to the same look, so that takes no step either
    case 'swap': {
      if (!inRange(change.from, SLOT_COUNT) || !inRange(change.to, SLOT_COUNT)) {
        return null;
      }

      const [from, to] = change.shown || [look.slots[change.from], look.slots[change.to]];

      if (!inRange(from, PICK_COUNT) || !inRange(to, PICK_COUNT) || from === to) {
        return null;
      }

      next.slots[change.from] = to;
      next.slots[change.to] = from;
      return sameLook(next, look) ? null : next;
    }

    default:
      return null;
  }
}

/** The setup a change names, or null for one out of range or empty. */
function setupAt(face: RuntimeFace, index: number): RuntimeSetup | null {
  return inRange(index, SETUP_COUNT) ? face.setups[index] : null;
}

/**
 * The first slot of a setup on Nothing, where a plugin readout placed from the Plugins page goes.
 *
 * @param look The setup's look.
 * @return The slot, or -1 for none.
 */
export function firstFreeSlot(look: RuntimeLook): number {
  return look.slots.indexOf(READOUT_NOTHING);
}

/**
 * Whether a setup already shows a tile's panel, or another panel following the same complication.
 *
 * @param face The part.
 * @param index The setup.
 * @param tile The tile.
 * @param slot A slot whose panel is about to go, which does not count, or -1.
 * @return True when the setup already has it.
 */
export function alreadyOn(face: RuntimeFace, index: number, tile: PanelTile, slot: number = -1): boolean {
  const setup = setupAt(face, index);

  if (!setup) {
    return false;
  }

  const others = setup.look.slots.filter((_pick, each) => each !== slot);

  return secondCopy(face.library, PANELS.placedIn(face.library, others), tile) !== null;
}

/**
 * Puts a tile's panel in a slot of a setup, over whatever the slot shows. A plugin tile places its library panel,
 * and a complication tile its panel, made when the library has none. The panel takes a watch number if it has
 * none.
 */
function placeTile(face: RuntimeFace, index: number, tile: PanelTile, slot: number): FaceOutcome<RuntimeFace> {
  const setup = setupAt(face, index);

  if (!setup || !inRange(slot, SLOT_COUNT) || !tileSize(face.library, tile)) {
    return { face };
  }

  if (alreadyOn(face, index, tile, slot)) {
    return { face, note: ALREADY_ON };
  }

  const made = tilePanel(face.library, tile);

  if (!('panel' in made)) {
    return { face, note: made.note };
  }

  const held = PANELS.numbered({ ...face, library: made.library }, made.panel);

  if (!held) {
    return { face, note: NUMBERS_FULL };
  }

  const pick = pickOfNumber(held.number);

  // a tap on the panel the slot already shows changes nothing, so it takes no undo step
  if (setup.look.slots[slot] === pick && held.face.library === face.library) {
    return { face };
  }

  const look = copyLook(setup.look);

  look.slots[slot] = pick;
  return { face: withLook(held.face, index, setup, look), placed: made.panel };
}

/** A panel with the number the library holds for its id, or none for a panel the library does not hold yet. */
function withPageNumber(library: readonly LibraryPanel[], panel: LibraryPanel): LibraryPanel {
  const held = library.find((each) => each.id === panel.id);
  const kept: LibraryPanel = { ...panel };

  delete kept.number;
  return held && held.number !== undefined ? { ...kept, number: held.number } : kept;
}

/** Makes one change to the plugin readout library or a plugin readout in a slot. */
function applyPanel(face: RuntimeFace, change: PanelChange): FaceOutcome<RuntimeFace> {
  switch (change.type) {
    // a slot on Default always shows a reading, so only a slot on Nothing takes the panel quietly
    case 'placePanel': {
      const setup = setupAt(face, change.setup);
      const placed = placeTile(face, change.setup, change.tile, change.slot);
      const panel = placed.face.library.find((each) => each.id === placed.placed);
      const filled = setup !== null && setup.look.slots[change.slot] !== READOUT_NOTHING;

      return placed.face !== face && panel && filled ? { ...placed, note: NOTES.swapped(panel.name) } : placed;
    }

    case 'addPanel': {
      const setup = setupAt(face, change.setup);
      const slot = setup ? firstFreeSlot(setup.look) : -1;

      if (slot < 0) {
        return { face, note: setup ? NO_FREE_SLOT : undefined };
      }

      const placed = placeTile(face, change.setup, change.tile, slot);

      const panel = placed.face.library.find((each) => each.id === placed.placed);

      // the line names the slot the readout landed in, since the wearer never picked it
      return placed.face !== face && panel ? { ...placed, note: placedInSlot(face, change.setup, panel.name, slot) } : placed;
    }

    case 'takeOff': {
      const setup = setupAt(face, change.setup);
      const panel = face.library.find((each) => each.id === change.panel);

      if (!setup || !panel || !setup.look.slots.some((pick) => PANELS.panelOf(face.library, pick) === panel)) {
        return { face };
      }

      const look = copyLook(setup.look);

      look.slots = look.slots.map((pick) => (PANELS.panelOf(face.library, pick) === panel ? READOUT_NOTHING : pick));
      return { face: withLook(face, change.setup, setup, look), note: NOTES.removed(panel.name) };
    }

    // the slots find their panel by the number the page holds, so a saved panel keeps the library's number
    // whatever the editor's copy carries
    case 'savePanel': {
      const saved = savePanel(face.library, PANELS.layoutIds(face), withPageNumber(face.library, change.panel), () => KEEPS_SIZE);

      return saved.library ? { face: { ...face, library: saved.library } } : { face, note: saved.note };
    }

    case 'savePlace': {
      const save = (part: RuntimeFace) => applyPanel(part, { type: 'savePanel', panel: change.panel });
      const place = (saved: RuntimeFace) => placeTile(saved, change.setup, { kind: 'plugin', panel: change.panel.id as string }, change.slot);

      return savePlace(face, save, place, placedInSlot(face, change.setup, change.panel.name, change.slot));
    }

    // the panel comes out of every slot while the library still holds its number, so its slots can be found
    case 'deletePanel': {
      const deleted = deletePanel(face.library, change.id);

      return deleted.library ? { face: { ...PANELS.offEverywhere(face, change.id), library: deleted.library }, note: deleted.note } : { face };
    }

    case 'duplicatePanel': {
      const copied = duplicatePanel(face.library, change.id);

      return copied.library ? { face: { ...face, library: copied.library }, note: copied.note } : { face, note: copied.note };
    }

    // a panel the new library leaves out comes out of every slot first, while its number still finds its slots.
    // a panel the page already has keeps its number, and one new to it comes in with none
    case 'library': {
      const gone = face.library.filter((panel) => panel.id && !change.library.some((each) => each.id === panel.id));
      const off = gone.reduce((part, panel) => PANELS.offEverywhere(part, panel.id as string), face);

      return { face: { ...off, library: change.library.map((panel) => withPageNumber(face.library, panel)) }, note: change.note };
    }

    default:
      return { face };
  }
}

/**
 * Makes one change to Runtime's part.
 *
 * @param face The part as it stands.
 * @param change The change.
 * @return The new part, or the same one for a change that was refused or changed nothing, with its line.
 */
export function applyChange(face: RuntimeFace, change: RuntimeChange): FaceOutcome<RuntimeFace> {
  if (isSetupChange(change)) {
    return applySetupChange(SETUP_RULES, face, change);
  }

  if (isPanelChange(change)) {
    return applyPanel(face, change);
  }

  const setup = setupAt(face, change.setup);
  const look = setup ? lookChange(setup.look, change) : null;

  if (!setup || !look) {
    return { face };
  }

  const next = withLook(face, change.setup, setup, look);

  // only Nothing taking a readout out of a slot, a reading taking another's place, and a swap made from a tile,
  // say so with Undo
  if (change.type === 'swap' && change.note) {
    return { face: next, note: change.note };
  }

  if (change.type === 'slot' && change.removed) {
    return { face: next, note: NOTES.removed(change.removed) };
  }

  return change.type === 'slot' && change.swapped ? { face: next, note: NOTES.swapped(change.swapped) } : { face: next };
}
