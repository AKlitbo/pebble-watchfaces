/** Sharing plugin panels, a layout, or the panel colours: the text an export hands over, and an import that takes what it can. */

import { newPanelId } from '../../../../paf/plugins/settings/app/plugins/model';
import { IMPORT_BYTES_MAX, emptyPluginRecords, importPanels } from '../../../../paf/ts/readings/plugin-panels';
import { byteLength } from '../../../../paf/ts/pkjs/wire';
import { BACKUP_FORMAT } from '../../store/backup';
import { looksLikeAppearance, ownTag, parseAppearance, savedTag } from '../../theme/codec';
import type { AppearanceMaps } from '../../theme/codec';
import { splitGroups } from '../../store/migrate';
import { isPluginModule, placedFrom } from '../../store/doc';
import { fitBlocks, fitNote, sizesLine, takesSize } from '../../layout/fit';
import type { Placed } from '../../store/doc';
import type { FaceSetup } from '../../face';
import type { PanelDef } from '../../../../paf/ts/readings/plugin-panels';
import { useStore } from '../../store/context';
import { LAYOUT_NOUN } from '../../layout/library';
import { libraryNotes } from '../../../../paf/plugins/settings/app/library/library-words';
import type { Taken } from '../../../../paf/plugins/settings/app/components/share-sheet/share-sheet.ts';

/** The words for a settings backup pasted where panels go. */
export const BACKUP_NOT_PANELS = 'This is a settings backup, not plugin panels. Import it with Backup at the foot of the Settings page.';

/**
 * A panels export without the panels at a size this face does not take, each refused with the sizes it does
 * take. The framework's import knows every size a plugin panel can have, and a panel at one the face has no
 * room for would sit in the library with nowhere to go. Text that is not a panels export comes back as it is,
 * for the import to refuse.
 */
function withFaceSizes(face: FaceSetup, text: string): { text: string; refused: Array<{ name: string; reason: string }>; backup: boolean } {
  let parsed: { format?: unknown; panels?: unknown };

  try {
    parsed = JSON.parse(text);
  } catch {
    return { text, refused: [], backup: false };
  }

  if (parsed && typeof parsed === 'object' && parsed.format === BACKUP_FORMAT) {
    return { text, refused: [], backup: true };
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.panels) || byteLength(text) > IMPORT_BYTES_MAX) {
    return { text, refused: [], backup: false };
  }

  const refused: Array<{ name: string; reason: string }> = [];
  const panels = parsed.panels.filter((entry: unknown, index: number) => {
    const raw = (entry && typeof entry === 'object' ? entry : {}) as Partial<PanelDef>;

    if (takesSize(face, raw.size)) {
      return true;
    }

    refused.push({ name: typeof raw.name === 'string' && raw.name !== '' ? raw.name : 'Panel ' + (index + 1), reason: sizesLine(face) });

    return false;
  });

  return { text: refused.length > 0 ? JSON.stringify({ ...parsed, panels }) : text, refused, backup: false };
}

/**
 * What a panel import says once it has run: how many panels it took, and why it refused any. One that took
 * none leads with that, so a full refusal never reads as a count of nothing taken. A panel at a size the face
 * does not take is refused with the sizes it does, and a settings backup is pointed to the Settings page.
 *
 * @param face The face, for the sizes it takes.
 * @param library The library as it stands.
 * @param text What the wearer pasted.
 * @return The library with the panels taken, or null when it took none, and the line to show.
 */
export function readImport(face: FaceSetup, library: PanelDef[], text: string): { library: PanelDef[] | null; words: string } {
  const sized = withFaceSizes(face, text.trim());

  if (sized.backup) {
    return { library: null, words: BACKUP_NOT_PANELS };
  }

  let held = library.slice();
  const result = importPanels(sized.text, library, () => {
    const id = newPanelId(held);

    held = held.concat([{ id } as PanelDef]);

    return id;
  });

  if (result.error) {
    return { library: null, words: result.error };
  }

  const refused = [...sized.refused, ...result.refused].map((each) => each.name + ': ' + each.reason).join(' ');
  const taken = result.taken.length === 0 ? 'Took no panels.' : result.taken.length === 1 ? 'Took 1 panel.' : 'Took ' + result.taken.length + ' panels.';

  return { library: result.taken.length > 0 ? result.library : null, words: (taken + ' ' + refused).trim() };
}

/** What a share sheet is for: plugin panels, a layout, the panel colours, or a full backup's export. */
export type ShareKind = 'panels' | 'layout' | 'colours' | 'backup';

/**
 * A layout someone shared, read onto the face's grid. Its plugin panel records are left out, since their
 * numbers name panels in someone else's library, and so is any block that overlaps one before it, names a
 * panel the face does not have, or names one this watch leaves out. A text that reads as no panels is
 * refused, and one that keeps none says why.
 *
 * @param face The face.
 * @param text What the wearer pasted.
 * @param platform The watch, such as emery or gabbro.
 * @return The blocks to take, or null when there are none, and the line saying what was left out.
 */
export function readLayout(face: FaceSetup, text: string, platform: string): { blocks: Placed[] | null; words: string } {
  const emptied = face.data.pluginFirstId === null ? { layout: text.trim(), emptied: 0 } : emptyPluginRecords(text.trim(), face.data.pluginFirstId);
  const read = face.parse(emptied.layout).filter((block) => !isPluginModule(face, block.module));
  const stayed = emptied.emptied === 0 ? '' : emptied.emptied === 1 ? 'Its plugin panel stayed behind.' : 'Its ' + emptied.emptied + ' plugin panels stayed behind.';

  if (read.length === 0) {
    return { blocks: null, words: stayed ? 'This layout holds only plugin panels, which stay behind, so there was nothing to take.' : 'The text is not a layout exported from this face.' };
  }

  const fitted = fitBlocks(face, read, platform);
  const words = [fitNote(fitted, platform), stayed].filter(Boolean).join(' ');

  return fitted.blocks.length > 0 ? { blocks: placedFrom(fitted.blocks), words } : { blocks: null, words: 'None of the panels in this layout fit this face. ' + words };
}

/**
 * Pasted colours as Look keeps them, by each panel's own id. A string from before ~6 keeps a group's colours on
 * its head, which every panel in the group wore, so each of the face's panels takes its group's. Nothing is left
 * off, since pasting it is the wearer's own choice. A ~6 or ~7 string comes in as it reads, and the save leaves out any
 * id the face does not have.
 *
 * @param face The face, for its panels and their colour groups.
 * @param text The pasted text, already trimmed.
 * @return The colours and switches, or null for text that is not colours.
 */
export function readColourImport(face: FaceSetup, text: string): AppearanceMaps | null {
  if (!looksLikeAppearance(text)) {
    return null;
  }

  const read = parseAppearance(text);
  const colors = ownTag(savedTag(text)) ? read.colors : splitGroups(face.data, read.colors);

  return { ...read, colors };
}

/**
 * What the share sheet the store has open is for, and how mosaic takes a pasted text: a layout onto the open
 * layout, colours onto Look, or plugin panels into the library.
 *
 * @return The kind, and what taking a pasted text does.
 */
export function useMosaicShare() {
  const { state, doc, face, platform, change } = useStore();
  const sheet = state.sheet || '';

  return {
    kind: (sheet.startsWith('layout') ? 'layout' : sheet.startsWith('colours') ? 'colours' : sheet.startsWith('backup') ? 'backup' : 'panels') as ShareKind,
    take: (text: string): Taken => {
      if (sheet.startsWith('layout')) {
        const read = readLayout(face, text, platform);

        if (read.blocks) {
          change({ type: 'importLayout', layout: state.open, blocks: read.blocks, note: read.words ? libraryNotes(LAYOUT_NOUN).took + '. ' + read.words : undefined });
        }

        return { words: read.words, done: Boolean(read.blocks) };
      }

      if (sheet.startsWith('colours')) {
        const read = readColourImport(face, text.trim());

        if (!read) {
          return { words: 'The text is not colours exported from Look.', done: false };
        }

        change({ type: 'appearance', colors: read.colors, headerless: read.headerless, borderless: read.borderless });

        return { words: '', done: true };
      }

      const read = readImport(face, doc.library, text);

      if (read.library) {
        change({ type: 'library', library: read.library, note: read.words });
      }

      return { words: read.words, done: Boolean(read.library) };
    },
  };
}
