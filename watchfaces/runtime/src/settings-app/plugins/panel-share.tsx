/**
 * The Plugins tab's sharing: plugin readouts to copy out, or a box to paste someone's into the library. The
 * panels come in unplaced, as Slots, at the look controls Runtime leaves out.
 */

import { useShell } from '../../../paf/plugins/settings/app/context.tsx';
import { ShareSheet } from '../../../paf/plugins/settings/app/components/share-sheet/share-sheet.tsx';
import { usePlugins } from '../../../paf/plugins/settings/app/plugins/ports';
import type { RuntimeAction, RuntimeState } from '../face';
import type { RuntimeChange, RuntimeFace } from '../model/doc';
import { readImport } from './panel-import';

/** What the sheet says. */
const WORDS = {
  name: 'Plugin Readouts',
  out: 'Copy this to keep these readouts or share them. Import Panels on the Plugins tab brings them in, here or on another phone.',
  in: 'Paste plugin panels someone exported. They join your readouts unplaced, and Undo takes them back out.',
};

/**
 * The panels' import or export sheet, whichever the store has open.
 *
 * @return The sheet.
 */
export function PanelShare() {
  const { doc, change } = useShell<RuntimeFace, RuntimeChange, RuntimeState, RuntimeAction>();
  const { ports } = usePlugins();
  const take = (text: string) => {
    const read = readImport(ports, doc.face.library, text);

    if (read.library) {
      change({ type: 'library', library: read.library, note: read.words });
    }

    return { words: read.words, done: Boolean(read.library) };
  };

  return <ShareSheet words={WORDS} take={take} />;
}
