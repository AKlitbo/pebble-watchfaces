/** Sharing plugin panels, a layout, or the panel colours: the text an export hands over, and an import that takes what it can. */

import { emptyPluginRecords } from '../../../../paf/ts/readings/plugin-panels';
import { readPanelImport } from '../../../../paf/plugins/settings/app/plugins/panel-import';
import { looksLikeAppearance, ownTag, parseAppearance, savedTag } from '../../services/codec/look-codec';
import type { AppearanceMaps } from '../../services/codec/look-codec';
import { splitGroups } from '../../services/codec/look-migrate';
import { isPluginModule, placedFrom } from '../../services/store/doc';
import { fitBlocks, fitNote } from '../../services/library/layout-fit';
import type { Placed } from '../../services/store/doc';
import type { FaceSetup } from '../../models/face.models';
import { useStore } from '../../services/store/store.context';
import { LAYOUT_NOUN } from '../../services/library/layout-library';
import { libraryNotes } from '../../../../paf/plugins/settings/app/library/library-words';
import type { Taken } from '../../../../paf/plugins/settings/app/components/share-sheet/share-sheet.ts';

/** What a share sheet is for: plugin panels, a layout, the panel colours, or a full backup's export. */
export type ShareKind = 'panels' | 'layout' | 'colours' | 'backup';

/**
 * A layout code as panel-kit writes it: blocks of five whole numbers joined with semicolons. A trailing semicolon is
 * taken too, since the framework's emptyPluginRecords ends every block with one.
 */
const LAYOUT_CODE = /^[0-9]+(,[0-9]+){4}(;[0-9]+(,[0-9]+){4})*;?$/;

/**
 * A layout someone shared, read onto the face's grid. Its plugin panel records are left out, since their
 * numbers name panels in someone else's library, and so is any block that overlaps one before it, names a
 * panel the face does not have, or names one this watch leaves out. A text of another shape, such as another
 * face's setup code, or one that reads as no panels is refused, and one that keeps none says why.
 *
 * @param face The face.
 * @param text What the wearer pasted.
 * @param platform The watch, such as emery or gabbro.
 * @return The blocks to take, or null when there are none, and the line saying what was left out.
 */
export function readLayout(face: FaceSetup, text: string, platform: string): { blocks: Placed[] | null; words: string } {
  // a chat or a notes app can hand a code back with spaces or line breaks in it
  const code = text.replace(/\s+/g, '');
  const refused = 'The text is not a layout exported from ' + face.name + '.';

  if (!LAYOUT_CODE.test(code)) {
    return { blocks: null, words: refused };
  }

  const emptied = emptyPluginRecords(code, face.data.pluginFirstId);
  const read = face.parse(emptied.layout).filter((block) => !isPluginModule(face, block.module));
  const stayed = emptied.emptied === 0 ? '' : emptied.emptied === 1 ? 'Its plugin panel stayed behind.' : 'Its ' + emptied.emptied + ' plugin panels stayed behind.';

  if (read.length === 0) {
    return { blocks: null, words: stayed ? 'This layout holds only plugin panels, which stay behind, so there was nothing to take.' : refused };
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
 * What the share sheet the store has open is for, and how panel-kit takes a pasted text: a layout onto the open
 * layout, colours onto Look, or plugin panels into the library.
 *
 * @return The kind, and what taking a pasted text does.
 */
export function usePanelKitShare() {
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

      const read = readPanelImport({ sizes: face.sizes }, face.name, doc.library, text);

      if (read.library) {
        change({ type: 'library', library: read.library, note: read.words });
      }

      return { words: read.words, done: Boolean(read.library) };
    },
  };
}
