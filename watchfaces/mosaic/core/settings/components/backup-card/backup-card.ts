/**
 * The Backup card's logic: the export, which opens the share sheet with the backup's text, and the import's
 * paste, its summary, and the groups the wearer ticks. The reading and the planning live in store/backup.ts.
 */

import { useState } from 'preact/hooks';
import { useStore } from '../../store/context';
import { applyImport, exportBackup, importedNote, planImport, readBackup, startTicked } from '../../store/backup';
import type { GroupName, ImportPlan } from '../../store/backup';

/**
 * The line saying why Export waits, or empty when it can go.
 *
 * A refused save leaves the layouts, the panels, and the Look string out of what it writes, so a backup made
 * then would carry none of them.
 *
 * @param refused Why the save was refused, or null when it went in.
 * @return The line.
 */
export function exportWaits(refused: string | null): string {
  return refused ? 'Export waits until your layouts can save. ' + refused : '';
}

/** The line for an Apply that would change nothing. */
export const NOTHING_TO_CHANGE = 'The parts you ticked already match what you have, so nothing changed.';

/**
 * The card on screen and the actions its view calls.
 *
 * @return The card's state and actions.
 */
export function useBackupCard() {
  const store = useStore();
  const { face, page, platform, doc, written, catalogue, assignment, dispatch } = store;
  const [importing, setImporting] = useState(false);
  const [pasted, setPasted] = useState('');
  const [words, setWords] = useState('');
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [picked, setPicked] = useState<GroupName[]>([]);
  const waits = exportWaits(written.refused);

  const closeImport = () => {
    setImporting(false);
    setPasted('');
    setWords('');
    setPlan(null);
  };

  return {
    name: face.name,
    /** Whether the page is in a browser rather than on the phone, which changes where a backup can go. */
    away: Boolean(store.host.away),
    waits,
    openExport: () => {
      // the button only looks disabled, so a tap while it waits says why rather than doing nothing
      if (waits) {
        dispatch({ type: 'toast', text: waits });
        return;
      }

      dispatch({ type: 'sheet', sheet: 'backup-export', exportText: exportBackup({ face, page, platform, values: written.values, from: store.host.away ? 'browser' : 'phone' }) });
    },
    importing,
    openImport: () => setImporting(true),
    closeImport,
    pasted,
    setPasted: (text: string) => {
      setPasted(text);
      setWords('');
    },
    words,
    plan,
    picked,
    read: () => {
      const result = readBackup(pasted, face);

      if (result.error !== undefined) {
        setWords(result.error);
        return;
      }

      const planned = planImport({ face, page, platform, doc, values: written.values, catalogue }, result.file);

      setWords('');
      setPlan(planned);
      setPicked(startTicked(planned));
    },
    pasteAgain: () => {
      setPlan(null);
      setWords('');
    },
    toggle: (group: GroupName) => {
      setWords('');
      setPicked(picked.includes(group) ? picked.filter((each) => each !== group) : picked.concat([group]));
    },
    apply: () => {
      if (!plan || picked.length === 0) {
        return;
      }

      const next = applyImport(face, page, doc, plan, picked, assignment);

      // a backup that matches pushes no undo step and sends no save, so the summary stays up and says so
      if (next === doc) {
        setWords(NOTHING_TO_CHANGE);
        return;
      }

      dispatch({ type: 'importBackup', doc: next, note: importedNote(picked), layouts: picked.includes('layouts') });
      closeImport();
    },
  };
}
