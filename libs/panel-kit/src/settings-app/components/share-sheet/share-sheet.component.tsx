/** Panel-kit's share sheets: plugin panels, a layout, and the panel colours, each with its own words, and the shell's backup export. */

import { useStore } from '../../services/store/store.context';
import { ShareSheet as ShellShareSheet } from '../../../../paf/plugins/settings/app/components/share-sheet/share-sheet.component.tsx';
import { BackupShareSheet } from '../../../../paf/plugins/settings/app/backup/backup-share.component.tsx';
import { entryShareWords } from '../../../../paf/plugins/settings/app/library/library-words';
import { panelShareWords } from '../../../../paf/plugins/settings/app/plugins/panel-share.component.tsx';
import type { ShareWords } from '../../../../paf/plugins/settings/app/components/share-sheet/share-sheet.component.tsx';
import { LAYOUT_NOUN } from '../../services/library/layout-library';
import { usePanelKitShare } from './share-sheet.ts';

/** The panel colours' words, which only panel-kit shares. */
const COLOUR_WORDS: ShareWords = {
  name: 'Colours',
  out: 'Copy this to keep the panel colours, headers, and borders, or share them.',
  in: 'Paste colours exported from Look. They replace every panel colour, header, and border, and Undo brings the old ones back.',
};

/**
 * The import or export sheet the store has open. The backup only exports here, through the shell's sheet,
 * and its import has its own sheet on the Settings page, which reads it before anything changes.
 *
 * @return The sheet.
 */
export function ShareSheet() {
  const share = usePanelKitShare();
  const { host } = useStore();

  if (share.kind === 'backup') {
    return <BackupShareSheet />;
  }

  const words = share.kind === 'panels' ? panelShareWords() : share.kind === 'layout' ? entryShareWords(LAYOUT_NOUN, Boolean(host.away)) : COLOUR_WORDS;

  return <ShellShareSheet words={words} take={share.take} />;
}
