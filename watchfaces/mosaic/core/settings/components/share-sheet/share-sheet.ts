/** Sharing plugin panels, a layout, or the panel colours: the text an export hands over, and an import that takes what it can. */

import { useRef, useState } from 'preact/hooks';
import { newPanelId } from '../../plugin/model';
import { IMPORT_BYTES_MAX, emptyPluginRecords, importPanels } from '../../../../paf/ts/readings/plugin-panels';
import { byteLength } from '../../../../paf/ts/pkjs/wire';
import { BACKUP_FORMAT } from '../../store/backup';
import { LOOK_TAG, looksLikeAppearance, parseAppearance, savedTag } from '../../theme/codec';
import type { AppearanceMaps } from '../../theme/codec';
import { splitGroups } from '../../store/migrate';
import { isPluginModule, placedFrom } from '../../store/doc';
import { fitBlocks, fitNote, sizesLine, takesSize } from '../../layout/fit';
import type { Placed } from '../../store/doc';
import type { FaceSetup } from '../../face';
import type { PanelDef } from '../../../../paf/ts/readings/plugin-panels';
import { useStore } from '../../store/context';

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
 * off, since pasting it is the wearer's own choice. A ~6 string comes in as it reads, and the save leaves out any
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
  const colors = savedTag(text) === LOOK_TAG ? read.colors : splitGroups(face.data, read.colors);

  return { ...read, colors };
}

/** Where a copy ended: on the clipboard, or left selected for the wearer to copy by hand. */
export type CopyEnd = 'copied' | 'selected';

/** The two ways a copy can go, the clipboard and a select and copy, handed in so a spec can fail either. */
export interface CopyWays {
  /** The page's clipboard, missing where the page is not allowed one. */
  clipboard?: { writeText: (text: string) => Promise<void> };
  /** Selects the text on screen and copies the selection, true when the copy went through. */
  selectAndCopy: () => boolean;
}

/** Runs the select and copy, counting one that throws as a copy that failed. */
function selectedAndCopied(ways: CopyWays): boolean {
  try {
    return ways.selectAndCopy();
  } catch {
    return false;
  }
}

/**
 * Copies a text, trying the selection first and the clipboard after. A settings page opened inside the
 * Pebble app often has no clipboard, or one that refuses. WebKit only lets the select and copy run inside
 * the tap, so it goes first, before anything waits on the clipboard.
 *
 * @param text The text to copy.
 * @param ways The select and copy and the clipboard to try.
 * @return Where the copy ended.
 */
export function copyText(text: string, ways: CopyWays): Promise<CopyEnd> {
  if (selectedAndCopied(ways)) {
    return Promise.resolve('copied');
  }

  if (!ways.clipboard) {
    return Promise.resolve('selected');
  }

  try {
    return ways.clipboard.writeText(text).then(
      () => 'copied' as const,
      () => 'selected' as const
    );
  } catch {
    return Promise.resolve('selected');
  }
}

/**
 * Selects all of a text box and copies it through execCommand. The selection stays up either way, so the
 * wearer can copy it by hand when the copy fails. It gives false before the box is drawn.
 */
function selectAndCopy(field: HTMLTextAreaElement | null): boolean {
  if (!field) {
    return false;
  }

  field.focus({ preventScroll: true });
  field.select();
  // an iPhone ignores select on a read only box but takes a range
  field.setSelectionRange(0, field.value.length);

  return document.execCommand('copy');
}

/**
 * The share sheet on screen, an export's text to copy or an import's field to paste into, and the actions its
 * view calls.
 *
 * @return The sheet's state and actions.
 */
export function useShareSheet() {
  const { state, doc, face, platform, dispatch, change } = useStore();
  const [text, setText] = useState('');
  const [words, setWords] = useState('');
  const [copied, setCopied] = useState<CopyEnd | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  // closing goes back to the sheet that opened this one, if it said to
  const close = () => dispatch({ type: 'sheet', sheet: state.sheetBack });

  return {
    mode: (state.sheet || '').endsWith('export') ? ('export' as const) : ('import' as const),
    kind: ((state.sheet || '').startsWith('layout') ? 'layout' : (state.sheet || '').startsWith('colours') ? 'colours' : (state.sheet || '').startsWith('backup') ? 'backup' : 'panels') as ShareKind,
    exportText: state.exportText,
    text,
    words,
    copied,
    field,
    setText,
    close,
    copy: () => {
      copyText(state.exportText, { clipboard: navigator.clipboard, selectAndCopy: () => selectAndCopy(field.current) }).then(setCopied);
    },
    take: () => {
      if ((state.sheet || '').startsWith('layout')) {
        const read = readLayout(face, text, platform);

        setWords(read.words);

        if (read.blocks) {
          change({ type: 'importLayout', layout: state.open, blocks: read.blocks, note: read.words ? 'Took the layout. ' + read.words : undefined });
          close();
        }

        return;
      }

      if ((state.sheet || '').startsWith('colours')) {
        const read = readColourImport(face, text.trim());

        if (!read) {
          setWords('The text is not colours exported from Look.');
          return;
        }

        change({ type: 'appearance', colors: read.colors, headerless: read.headerless, borderless: read.borderless });
        close();

        return;
      }

      const read = readImport(face, doc.library, text);

      setWords(read.words);

      if (read.library) {
        change({ type: 'library', library: read.library, note: read.words });
        close();
      }
    },
  };
}
