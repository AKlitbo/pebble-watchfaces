/** Mosaic's share sheets: plugin panels, a layout, and the panel colours, each with its own words, and the shell's backup export. */

import { useStore } from '../../store/context';
import { ShareSheet as ShellShareSheet } from '../../../../paf/plugins/settings/app/components/share-sheet/share-sheet.tsx';
import { BackupShareSheet } from '../../../../paf/plugins/settings/app/backup/backup-share.tsx';
import { useMosaicShare } from './share-sheet.ts';
import type { ShareKind } from './share-sheet.ts';

/** The words for a page on the phone. A page in a browser keeps its words in BROWSER_WORDS where they differ. */
const WORDS: Record<Exclude<ShareKind, 'backup'>, { name: string; out: string; in?: string }> = {
  panels: { name: 'Panels', out: 'Send this text to someone, and they can paste it under Import Panels on their Plugins page.', in: 'Paste panels someone exported. A panel whose plugin you do not have yet is still kept.' },
  layout: { name: 'Layout', out: 'Copy this to keep the layout or share it. Plugin panels stay behind, since they belong to this phone.', in: 'Paste a layout to put it on the open layout in place of what is there. Undo brings the old one back.' },
  colours: { name: 'Colours', out: 'Copy this to keep the panel colours, headers, and borders, or share them.', in: 'Paste colours exported from Look. They replace every panel colour, header, and border, and Undo brings the old ones back.' },
};

/** The words that differ in a browser, which keeps its plugin panels apart from any phone. */
const BROWSER_WORDS: Partial<Record<ShareKind, { out: string }>> = {
  layout: { out: 'Copy this to keep the layout or share it. Plugin panels stay behind, since they belong to this browser.' },
};

/**
 * The import or export sheet the store has open. The backup only exports here, through the shell's sheet,
 * and its import has its own sheet on the Settings page, which reads it before anything changes.
 *
 * @return The sheet.
 */
export function ShareSheet() {
  const share = useMosaicShare();
  const { host } = useStore();

  if (share.kind === 'backup') {
    return <BackupShareSheet />;
  }

  const words = { ...WORDS[share.kind], ...(host.away ? BROWSER_WORDS[share.kind] : undefined) };

  return <ShellShareSheet words={words} take={share.take} />;
}
