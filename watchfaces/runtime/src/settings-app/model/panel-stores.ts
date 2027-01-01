/**
 * The three plugin readout stores the phone keeps beside the setups: the library, where each reading sits on the
 * watch, and the placed panels the watch keeps for a reinstall. This file reads them into Runtime's part and
 * writes them back from one slot handout, so the stores and the setup codes always name the same panels.
 */

import { PANEL_NUMBERS, SAVE_REFUSED, newPanelId } from '../../../paf/plugins/settings/app/plugins/model';
import type { LibraryPanel } from '../../../paf/plugins/settings/app/plugins/plugin-view';
import { readText } from '../../../paf/plugins/settings/app/store/values';
import type { Settings } from '../../../paf/plugins/settings/app/types';
import { readReadingsPanels } from '../../../paf/ts/pkjs/wire';
import { assignmentFrom, panelSettings, panelsFromKept, readKeptPanels, readLibraryState } from '../../../paf/ts/readings/plugin-panels';
import type { PanelCatalogue, PanelDef, PanelSize, SlotAssignment } from '../../../paf/ts/readings/plugin-panels';
import type { RuntimeFace } from './doc';
import { PLUGIN_PICK_FIRST, SLOT_SIZE, isPluginPick, keptPlugins, layoutIds, slotsNumbered } from './plugins';

/** The library's key, which the watch never reads. */
export const LIBRARY_KEY = 'READINGS_PANEL_LIBRARY';

/** Where each placed reading sits, which the watch reads. */
export const PANELS_KEY = 'READINGS_PANELS';

/** The placed panels the watch keeps for a reinstall. */
export const KEPT_KEY = 'READINGS_PANELS_KEPT';

/** Every key the plugin readout stores take. */
export const PANEL_KEYS: readonly string[] = [LIBRARY_KEY, PANELS_KEY, KEPT_KEY];

/** A library read back with an id for every panel, and each watch number held by one panel at most. */
function cleanLibrary(panels: readonly PanelDef[]): LibraryPanel[] {
  const library: LibraryPanel[] = [];
  const numbers = new Set<number>();

  panels.forEach((panel) => {
    const kept: LibraryPanel = panel.id ? { ...panel } : { ...panel, id: newPanelId(library) };

    // a number past the watch's, or one two panels claim, is let go, and the panel waits for a new one when it is
    // placed. a slot holding a number past the watch's would make the watch refuse the whole setup code
    const usable = Number.isInteger(kept.number) && (kept.number as number) >= 1 && (kept.number as number) <= PANEL_NUMBERS;

    if (kept.number !== undefined && (!usable || numbers.has(kept.number))) {
      delete kept.number;
    }

    if (kept.number !== undefined) {
      numbers.add(kept.number);
    }

    library.push(kept);
  });

  return library;
}

/** Each watch number some setup's slots name, at the one size a plugin readout has. */
function placedSizes(face: RuntimeFace): Record<number, PanelSize> {
  const sizes: Record<number, PanelSize> = {};

  face.setups.forEach((setup) =>
    (setup ? setup.look.slots : []).forEach((pick) => {
      if (isPluginPick(pick)) {
        sizes[pick - PLUGIN_PICK_FIRST + 1] = SLOT_SIZE;
      }
    })
  );

  return sizes;
}

/**
 * Runtime's part with its plugin readout library read in, and every setup's plugin readouts checked against it.
 *
 * An empty library with placed panels the watch kept is a reinstall, or a phone that lost its settings and got
 * the watch's back, so the library is rebuilt from what the watch kept, the way Gridlock's and LCARS's pages do.
 * Without that every placed readout would read as Default and the first save would write it away. A slot whose
 * number no library panel holds then reads as Default, since the watch has no record to draw for it either. A save
 * from before plugin readouts holds no library and no kept panels, so it reads as it always did.
 *
 * @param face The part as the setups read it, with no library.
 * @param values The settings the phone keeps.
 * @param catalogue The phone's plugins, which name a rebuilt panel.
 * @return The part with its library.
 */
export function readPanels(face: RuntimeFace, values: Record<string, unknown>, catalogue: PanelCatalogue | null): RuntimeFace {
  let library = cleanLibrary(readLibraryState(readText(values, LIBRARY_KEY, '')).panels);
  const kept = library.length === 0 ? readKeptPanels(readText(values, KEPT_KEY, '')) : [];

  if (kept.length > 0) {
    const made: PanelDef[] = [];

    // the watch kept each panel's header, border, and colours, which Runtime ignores, and they come back as they
    // were, for a face that draws them
    library = panelsFromKept(kept, readReadingsPanels(readText(values, PANELS_KEY, '')), placedSizes(face), catalogue, () => {
      const id = newPanelId(made);

      made.push({ id } as PanelDef);
      return id;
    });
  }

  const setups = face.setups.map((setup) => (setup ? { name: setup.name, look: { ...setup.look, slots: keptPlugins(setup.look.slots, library) } } : null));

  return { ...face, setups, library };
}

/**
 * Where the watch reads each placed reading from, as the last save left it, which the next save hands out from so
 * a reading keeps its slots and does not blink to dashes while the watch catches up.
 *
 * @param face The part as read.
 * @param values The settings the phone keeps.
 * @return The handout READINGS_PANELS describes.
 */
export function readHandout(face: RuntimeFace, values: Record<string, unknown>): SlotAssignment {
  return assignmentFrom(face.library, readReadingsPanels(readText(values, PANELS_KEY, '')));
}

/** What a save writes for plugin readouts, and the part with each setup written under the numbers it handed out. */
export interface PanelsWritten {
  /** The part with every plugin readout's slots under the number the save handed out. */
  face: RuntimeFace;
  /** The three stores. Empty when the save was refused. */
  values: Settings;
  /** How many readings the placed panels take. */
  readings: number;
  /** Why the setups are left out, or null. */
  refused: string | null;
  /** Where the save put each reading, or null for a refused save. */
  assignment: SlotAssignment | null;
}

/**
 * What one save writes for plugin readouts, from one slot handout.
 *
 * Every setup counts, the ones with no job too, since a setup names a panel only by its number. The numbers the
 * page holds go in first, so a placed panel keeps its number and the codes stay as they are, and the slots start
 * from the last save's, so a reading keeps its place on the watch. The setups are then written under the numbers
 * the handout settled on. With more readings than the watch has, the stores are left out and the save is
 * refused, so the watch keeps the last setups that fit.
 *
 * @param face The part.
 * @param last What the last save handed out, or null for none.
 * @return The stores, the count, and the part as the codes write it.
 */
export function writePanels(face: RuntimeFace, last: SlotAssignment | null): PanelsWritten {
  const ids = layoutIds(face);
  const watchIds = [face.day, face.night, face.quiet].filter((index) => index >= 0).map((index) => ids[index]);
  const before: SlotAssignment = { numbers: {}, slots: { ...(last ? last.slots : {}) }, sizes: { ...(last ? last.sizes : {}) }, used: 0, over: false, repacked: false };

  face.library.forEach((panel) => {
    if (panel.id && panel.number !== undefined) {
      before.numbers[panel.id] = panel.number;
    }
  });

  const settings = panelSettings(ids, watchIds, face.library, before);
  const readings = settings.assignment.used;

  if (settings.assignment.over) {
    return { face, values: {}, readings, refused: SAVE_REFUSED, assignment: null };
  }

  const numbers = settings.assignment.numbers;
  const setups = face.setups.map((setup) => (setup ? { name: setup.name, look: { ...setup.look, slots: slotsNumbered(setup.look.slots, face.library, numbers) } } : null));

  return {
    face: { ...face, setups },
    values: { [PANELS_KEY]: settings.readingsPanels, [KEPT_KEY]: settings.kept, [LIBRARY_KEY]: settings.libraryText },
    readings,
    refused: null,
    assignment: settings.assignment,
  };
}
