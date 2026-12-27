/** The bar along the top: the layout pill that opens the Layouts sheet, undo and redo, and whether the last change has saved. */

import { useStatusBar } from './status-bar.ts';
import './status-bar.scss';

/**
 * The top bar under the title.
 *
 * @return The bar.
 */
export function StatusBar() {
  const bar = useStatusBar();

  return (
    <>
      <div class="status-bar">
        <button type="button" class={'status-bar-pill' + (bar.sheetOpen ? ' is-open' : '')} aria-haspopup="dialog" aria-expanded={bar.sheetOpen} onClick={bar.openLayouts}>
          <span class="status-bar-hidden">Layout: </span>
          <span class="status-bar-pill-text">
            <span class="status-bar-pill-name">{bar.pill.name}</span>
            {/* the jobs sit on their own line under the name, so a narrow phone has room for both */}
            {bar.pill.roles && (
              <span class="status-bar-pill-roles">
                <span class="status-bar-hidden">, </span>
                {bar.pill.roles}
              </span>
            )}
          </span>
          <span class="status-bar-pill-caret" aria-hidden="true">
            {bar.sheetOpen ? '▴' : '▾'}
          </span>
        </button>
        <button type="button" class="status-bar-icon" aria-label="Undo" disabled={!bar.canUndo} onClick={bar.undo}>
          ↶
        </button>
        <button type="button" class="status-bar-icon" aria-label="Redo" disabled={!bar.canRedo} onClick={bar.redo}>
          ↷
        </button>
        <span class={'status-bar-save is-' + bar.save.tone} role="status" aria-live="polite">
          {bar.save.text}
          {bar.save.mark && <span aria-hidden="true"> {bar.save.mark}</span>}
        </span>
      </div>
      {/* a refused save leaves the watch on its last layouts, so the reason stays in view until there is room */}
      {bar.refused && (
        <p class="status-bar-alert is-danger" role="alert">
          <span class="status-bar-alert-text">
            <strong>Layouts not saved.</strong> {bar.refused} The watch keeps its last saved layouts until then.
          </span>
        </p>
      )}
      {/* the save chip already says Offline to a screen reader, so the strip only adds the way to try now */}
      {bar.offline && (
        <div class="status-bar-alert">
          <span class="status-bar-alert-text">Can't reach the watch. Keep editing, and the page keeps trying.</span>
          <button type="button" class="status-bar-retry" onClick={bar.retry}>
            Retry
          </button>
        </div>
      )}
    </>
  );
}
