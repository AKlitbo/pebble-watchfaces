/**
 * The Backup card at the foot of the Settings page: Export All Settings, which opens the share sheet with the
 * backup's text, and Import Settings, in a sheet of its own with the import's summary and a tick box per group.
 */

import { Section } from '../section/section.tsx';
import { Sheet } from '../sheet/sheet.tsx';
import { useBackupCard } from './backup-card.ts';
import './backup-card.scss';

type Card = ReturnType<typeof useBackupCard>;

/**
 * The card, and its import sheet while it is open.
 *
 * @return The card.
 */
export function BackupCard() {
  const card = useBackupCard();

  return (
    <Section id="backup" title="Backup">
      <p class="backup-card-help">
        Copy every layout, colour, and setting as one piece of text. Keep it somewhere safe, or paste it into {card.name} {card.away ? 'on your phone or in another browser' : 'on another phone'}.
      </p>
      {card.waits && (
        <p class="backup-card-waits" role="status">
          {card.waits}
        </p>
      )}
      <div class="backup-card-buttons">
        <button type="button" class="backup-card-button is-primary" aria-disabled={card.waits ? 'true' : undefined} onClick={card.openExport}>
          Export All Settings
        </button>
        <button type="button" class="backup-card-button" onClick={card.openImport}>
          Import Settings
        </button>
      </div>
      {card.importing && <ImportSheet card={card} />}
    </Section>
  );
}

/** The import: a box to paste into, then what the backup changes with a tick box per group. */
function ImportSheet({ card }: { card: Card }) {
  const plan = card.plan;
  const words = card.words && (
    <p class="backup-card-words" role="alert">
      {card.words}
    </p>
  );

  if (!plan) {
    return (
      <Sheet
        title="Import Settings"
        onClose={card.closeImport}
        foot={
          <button type="button" class="backup-card-button is-primary" disabled={card.pasted.trim() === ''} onClick={card.read}>
            Read Backup
          </button>
        }
      >
        <p class="backup-card-help is-sheet">Paste a backup exported from {card.name}. You see what it changes before anything does.</p>
        <textarea class="backup-card-text" value={card.pasted} rows={8} placeholder="Paste here" aria-label="Backup" onInput={(event) => card.setPasted((event.target as HTMLTextAreaElement).value)} />
        {words}
      </Sheet>
    );
  }

  return (
    <Sheet
      title="Import Settings"
      onClose={card.closeImport}
      foot={
        <>
          <button type="button" class="backup-card-button" onClick={card.pasteAgain}>
            Paste Again
          </button>
          <button type="button" class="backup-card-button is-primary" disabled={card.picked.length === 0} onClick={card.apply}>
            Apply
          </button>
        </>
      }
    >
      <p class="backup-card-help is-sheet">Tick what to take from the backup. Each part you tick replaces what you have now, and Undo brings it back while this page is open.</p>
      <ul class="backup-card-groups">
        {plan.groups.map((group) => {
          const on = card.picked.includes(group.group);

          return (
            <li key={group.group} class="backup-card-group">
              <button type="button" class="backup-card-tick" role="checkbox" aria-checked={on} aria-describedby={'backup-group-' + group.group} onClick={() => card.toggle(group.group)}>
                <span class="backup-card-box" aria-hidden="true">
                  {on ? '✓' : ''}
                </span>
                <span class="backup-card-name">{group.label}</span>
              </button>
              <p class="backup-card-summary" id={'backup-group-' + group.group}>
                {group.line}
              </p>
            </li>
          );
        })}
      </ul>
      {plan.notes.map((note) => (
        <p key={note} class="backup-card-note">
          {note}
        </p>
      ))}
      {card.words && (
        <p class="backup-card-note" role="status">
          {card.words}
        </p>
      )}
      <div class="backup-card-first">
        <p class="backup-card-help">Undo does not outlive this page, so keep a copy of what you have now first.</p>
        <button type="button" class="backup-card-button" aria-disabled={card.waits ? 'true' : undefined} onClick={card.openExport}>
          Export Current Settings First
        </button>
        {card.waits && <p class="backup-card-help">{card.waits}</p>}
      </div>
    </Sheet>
  );
}
