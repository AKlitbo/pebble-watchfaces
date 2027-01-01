/** Mosaic's share sheets: plugin panels, a layout, the panel colours, and the backup's export, each with its own words. */

import { useStore } from '../../store/context';
import { ShareSheet as ShellShareSheet } from '../../../../paf/plugins/settings/app/components/share-sheet/share-sheet.tsx';
import { useMosaicShare } from './share-sheet.ts';
import type { ShareKind } from './share-sheet.ts';

/** The words for a page on the phone. A page in a browser keeps its words in BROWSER_WORDS where they differ. */
const WORDS: Record<ShareKind, { name: string; out: string; in?: string }> = {
  panels: { name: 'Panels', out: 'Send this text to someone, and they can paste it under Import Panels on their Plugins page.', in: 'Paste panels someone exported. A panel whose plugin you do not have yet is still kept.' },
  layout: { name: 'Layout', out: 'Copy this to keep the layout or share it. Plugin panels stay behind, since they belong to this phone.', in: 'Paste a layout to put it on the open layout in place of what is there. Undo brings the old one back.' },
  colours: { name: 'Colours', out: 'Copy this to keep the panel colours, headers, and borders, or share them.', in: 'Paste colours exported from Look. They replace every panel colour, header, and border, and Undo brings the old ones back.' },
  // the backup only exports here. its import has its own sheet on the Settings page, which reads it before anything changes
  backup: {
    name: 'All Settings',
    out: 'Copy this and keep it somewhere safe. It holds your saved places, so share it only with people you trust. Import Settings puts it all back, here or on another phone.',
  },
};

/** The words that differ in a browser, which keeps its plugin panels and backups apart from any phone. */
const BROWSER_WORDS: Partial<Record<ShareKind, { out: string }>> = {
  layout: { out: 'Copy this to keep the layout or share it. Plugin panels stay behind, since they belong to this browser.' },
  backup: { out: 'Copy this and keep it somewhere safe. It holds your saved places, so share it only with people you trust. Import Settings puts it all back, here, on your phone, or in another browser.' },
};

/**
 * What a browser's backup export adds, since the backup holds the wearer's places and this says what the page
 * itself sends anywhere.
 */
const BROWSER_PRIVACY =
  'This page keeps no analytics. It asks GitHub for the page and the plugin list, Open-Meteo for a place search, and the Pebble app store only when you look up a store link.';

/**
 * The import or export sheet the store has open.
 *
 * @return The sheet.
 */
export function ShareSheet() {
  const share = useMosaicShare();
  const { host } = useStore();
  const words = { ...WORDS[share.kind], ...(host.away ? BROWSER_WORDS[share.kind] : undefined) };

  return <ShellShareSheet words={{ ...words, more: share.kind === 'backup' && host.away && <p class="share-sheet-help">{BROWSER_PRIVACY}</p> }} take={share.take} />;
}
