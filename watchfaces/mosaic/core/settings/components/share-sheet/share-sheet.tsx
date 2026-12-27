/** The sheet for sharing plugin panels: the text to copy out, or a box to paste someone's into. */

import { useStore } from '../../store/context';
import { Sheet } from '../sheet/sheet.tsx';
import { useShareSheet } from './share-sheet.ts';
import type { ShareKind } from './share-sheet.ts';
import './share-sheet.scss';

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
  const share = useShareSheet();
  const { host } = useStore();
  const words = { ...WORDS[share.kind], ...(host.away ? BROWSER_WORDS[share.kind] : undefined) };

  if (share.mode === 'export') {
    return (
      <Sheet
        title={'Export ' + words.name}
        onClose={share.close}
        foot={
          <button type="button" class="share-sheet-button is-primary" onClick={share.copy}>
            {share.copied === 'copied' ? 'Copied ✓' : 'Copy'}
          </button>
        }
      >
        <p class="share-sheet-help">{words.out}</p>
        {share.kind === 'backup' && host.away && <p class="share-sheet-help">{BROWSER_PRIVACY}</p>}
        <textarea ref={share.field} class="share-sheet-text" readOnly value={share.exportText} rows={10} onFocus={(event) => (event.target as HTMLTextAreaElement).select()} />
        {/* the phone would not copy, so the text stays selected for the wearer to copy by hand */}
        {share.copied === 'selected' && (
          <p class="share-sheet-help is-after" role="status">
            Select and copy the text above
          </p>
        )}
      </Sheet>
    );
  }

  return (
    <Sheet
      title={'Import ' + words.name}
      onClose={share.close}
      foot={
        <button type="button" class="share-sheet-button is-primary" disabled={share.text.trim() === ''} onClick={share.take}>
          Import
        </button>
      }
    >
      <p class="share-sheet-help">{words.in}</p>
      <textarea class="share-sheet-text" value={share.text} rows={10} placeholder="Paste here" onInput={(event) => share.setText((event.target as HTMLTextAreaElement).value)} />
      {share.words && (
        <p class="share-sheet-words" role="alert">
          {share.words}
        </p>
      )}
    </Sheet>
  );
}
