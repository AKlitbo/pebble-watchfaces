/**
 * A paste of plugin panels read into Runtime's library. Runtime has the one size, so a panel exported from a face
 * with bigger ones comes in as a Slot keeping its first reading, and the line says how many did.
 */

import { readPanelImport } from '../../../paf/plugins/settings/app/plugins/panel-import';
import { resized } from '../../../paf/plugins/settings/app/plugins/model';
import type { LibraryPanel } from '../../../paf/plugins/settings/app/plugins/plugin-view';
import { PANEL_FIELDS } from '../../../paf/ts/readings/plugin-panels';
import type { PanelDef } from '../../../paf/ts/readings/plugin-panels';
import { NAME } from '../face';
import { SLOT_SIZE } from '../model/plugins';

/**
 * A pasted export with every panel at another size made a Slot, cut to its first reading. Text that is not an
 * export comes back as it is, for the import to refuse.
 *
 * @param text What the wearer pasted.
 * @return The text to import, and how many panels came down to a Slot.
 */
export function asSlots(text: string): { text: string; cut: number } {
  let parsed: { panels?: unknown };

  try {
    parsed = JSON.parse(text);
  } catch {
    return { text, cut: 0 };
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.panels)) {
    return { text, cut: 0 };
  }

  let cut = 0;
  const panels = parsed.panels.map((entry: unknown) => {
    const panel = entry as PanelDef;

    // a size the import does not know is left for it to refuse
    if (!panel || typeof panel !== 'object' || panel.size === SLOT_SIZE || !Object.keys(PANEL_FIELDS).includes(panel.size)) {
      return entry;
    }

    cut++;
    return resized(panel, SLOT_SIZE);
  });

  return cut > 0 ? { text: JSON.stringify({ ...parsed, panels }), cut } : { text, cut };
}

/**
 * What an import of pasted panels does: the library with the panels it took, and the line saying so.
 *
 * A panel keeps the header, border, and colours another face saved it with. Runtime draws every slot in the
 * desktop's own style and ignores them, so they stay for a face that draws them, and the import is handed no
 * look controls to put back.
 *
 * @param ports The face's answers, for its size.
 * @param library The library as it stands.
 * @param text What the wearer pasted.
 * @return The library with the panels taken, or null when it took none, and the line to show.
 */
export function readImport(ports: Pick<Parameters<typeof readPanelImport>[0], 'sizes'>, library: readonly LibraryPanel[], text: string): { library: LibraryPanel[] | null; words: string } {
  const slots = asSlots(text.trim());
  const read = readPanelImport({ sizes: ports.sizes }, NAME, library, slots.text);

  if (!read.library || slots.cut === 0) {
    return read;
  }

  const came = slots.cut === 1 ? '1 came in as a Slot with its first reading.' : slots.cut + ' came in as Slots with their first reading.';

  return { library: read.library, words: read.words + ' ' + came };
}
