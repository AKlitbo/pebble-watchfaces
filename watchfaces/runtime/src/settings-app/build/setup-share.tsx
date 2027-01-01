/** A setup's sharing: its code to copy out, or a box to paste someone's code into, over the open setup. */

import { useShell } from '../../../paf/plugins/settings/app/context.tsx';
import { ShareSheet } from '../../../paf/plugins/settings/app/components/share-sheet/share-sheet.tsx';
import type { RuntimeChange, RuntimeFace } from '../model/doc';
import type { OpenAction, OpenState } from '../model/open';
import { readImport } from './setups';

/** What the sheet says. */
const WORDS = {
  name: 'Setup',
  out: 'Copy this code to keep the setup or share it.',
  in: 'Paste a setup code to put it on the open setup in place of what is there. Undo brings the old one back.',
};

/**
 * The setup's import or export sheet, whichever the store has open.
 *
 * @return The sheet.
 */
export function SetupShare() {
  const { state, doc, change } = useShell<RuntimeFace, RuntimeChange, OpenState, OpenAction>();
  const take = (text: string) => {
    const read = readImport(doc.face, state.open, text);

    if (read.change) {
      change(read.change);
    }

    return { words: read.words, done: read.change !== null };
  };

  return <ShareSheet words={WORDS} take={take} />;
}
