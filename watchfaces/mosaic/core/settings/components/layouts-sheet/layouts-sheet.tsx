/**
 * The Layouts sheet from the top bar's layout pill: the five layouts to pick from, then the open one's
 * name, its jobs with the night schedule under them, a copy of the day layout and the starters that replace
 * it, and Import, Export, and Clear. A starter or a copy overwrites the layout, and its toast offers Undo as a
 * remove's does.
 */

import { Sheet } from '../sheet/sheet.tsx';
import { CommitField } from '../commit-field/commit-field.tsx';
import { SettingsRows } from '../settings-rows/settings-rows.tsx';
import { useLayoutsSheet } from './layouts-sheet.ts';
import './layouts-sheet.scss';

/**
 * The Layouts sheet over the builder.
 *
 * @return The sheet.
 */
export function LayoutsSheet() {
  const sheet = useLayoutsSheet();

  return (
    <Sheet
      title="Layouts"
      onClose={sheet.close}
      foot={
        <>
          <button type="button" class="layouts-sheet-tool" onClick={sheet.importLayout}>
            Import
          </button>
          <button type="button" class="layouts-sheet-tool" disabled={sheet.empty} onClick={sheet.exportLayout}>
            Export
          </button>
          <button type="button" class="layouts-sheet-tool is-danger" disabled={sheet.empty} onClick={sheet.clear}>
            Clear
          </button>
        </>
      }
    >
      <div class="layouts-sheet">
        <div class="layouts-sheet-switcher" role="group" aria-label="Layout being edited">
          {sheet.switcher.map((item) => (
            <button key={item.index} type="button" class="layouts-sheet-layout" aria-pressed={item.open} aria-label={item.label} onClick={() => sheet.openLayout(item.index)}>
              <span class="layouts-sheet-number">{item.index + 1}</span>
              {item.name && <span class="layouts-sheet-name">{item.name}</span>}
              {item.tags.map((tag) => (
                <span key={tag} class="layouts-sheet-tag">
                  {tag}
                </span>
              ))}
            </button>
          ))}
        </div>

        <div class="layouts-sheet-card">
          <label class="layouts-sheet-field">
            <span class="layouts-sheet-title">Name</span>
            {/* keyed by the layout, so a name half typed into one saves to that one and never shows on the next */}
            <CommitField key={sheet.index} type="text" maxLength={sheet.nameMax} placeholder={'Layout ' + (sheet.index + 1)} value={sheet.name} onCommit={sheet.rename} />
          </label>

          <div role="group" aria-label="Use this layout for">
            <span class="layouts-sheet-title">Use For</span>
            <div class="layouts-sheet-jobs">
              {sheet.jobs.map((job) => (
                <button key={job.role} type="button" class="layouts-sheet-chip" aria-pressed={job.on} disabled={job.locked} onClick={() => sheet.toggleJob(job)}>
                  {job.label}
                </button>
              ))}
            </div>
            {sheet.dayLocked && (
              <p class="layouts-sheet-help">
                The watch always has a day layout. Give Day to another layout to move it.
              </p>
            )}
          </div>

          {sheet.rows && <SettingsRows section={sheet.rows} />}
        </div>

        {/* a starter or a copy overwrites the whole layout, so these are buttons that act rather than chips that pick */}
        <div class="layouts-sheet-card" role="group" aria-label="Replace this layout with">
          <span class="layouts-sheet-title">Replace With</span>
          <div class="layouts-sheet-starters">
            {sheet.copyName && (
              <button type="button" class="layouts-sheet-starter is-copy" onClick={sheet.copy}>
                Copy from {sheet.copyName}
              </button>
            )}
            {sheet.starters.map((starter) => (
              <button key={starter.id} type="button" class="layouts-sheet-starter" onClick={() => sheet.start(starter.id)}>
                {starter.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Sheet>
  );
}
