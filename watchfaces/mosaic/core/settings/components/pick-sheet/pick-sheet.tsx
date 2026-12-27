/**
 * The picker an open spot on the watch opens, holding only what fits there, one size at a time. Opened from
 * a placed panel's Swap, it holds what fits in that panel's place, and a tap swaps it in.
 */

import { sizeText, spanOf } from '../../model/grid';
import { fitBox } from '../../model/shape';
import { useStore } from '../../store/context';
import { PanelPicture } from '../panel-picture/panel-picture.tsx';
import { Sheet } from '../sheet/sheet.tsx';
import { PLUGINS_SECTION, isOnLayoutRow, usePickSheet } from './pick-sheet.ts';
import type { PickRow } from './pick-sheet.ts';
import './pick-sheet.scss';

// the box each row's picture fits in, in the page's pixels, and the most it is scaled up. every row of a
// size shares one spot, so the rows line up and each keeps the watch's proportions
const PICTURE_ROOM = { width: 180, height: 64 };
const PICTURE_MOST = 1.25;

/**
 * The picker sheet for the open spot or the panel being swapped.
 *
 * @return The sheet.
 */
export function PickSheet() {
  const sheet = usePickSheet();
  const { shape } = useStore();

  const picture = (row: PickRow) => {
    const span = spanOf(row.size);
    const shown = fitBox(shape.rect(row.row, row.col, span.w, span.h), PICTURE_ROOM, PICTURE_MOST, Math.round);

    return <PanelPicture picture={row.draw()} width={shown.width} height={shown.height} />;
  };

  return (
    <Sheet title={sheet.swap ? 'Swap Panel' : 'Add a Panel'} onClose={sheet.back}>
      {sheet.sizes.length === 0 && <p class="pick-sheet-empty">Nothing fits in this slot. Remove or move a panel beside it to make room.</p>}
      {sheet.sizes.length > 1 && (
        <div class="pick-sheet-sizes" role="group" aria-label="Panel size">
          {sheet.sizes.map((each) => (
            <button key={each.key} type="button" class="pick-sheet-size" aria-pressed={each.key === sheet.size} onClick={() => sheet.pickSize(each.key)}>
              {each.label}
            </button>
          ))}
        </div>
      )}
      <div class={sheet.sizes.length > 1 ? 'pick-sheet-box' : undefined}>
        {sheet.sections.map((section) => (
          <section key={section.name} class="pick-sheet-group" aria-label={section.name}>
            <h3 class="pick-sheet-title">{section.name}</h3>
            <ul class="pick-sheet-list">
              {section.rows.map((row) => {
                const on = isOnLayoutRow(row);
                const line = [row.line, on ? '' : row.reason].filter(Boolean).join(' · ');

                return (
                  <li key={row.key}>
                    <button type="button" class={'pick-sheet-row' + (on ? ' is-on' : '')} disabled={!row.tile} onClick={() => sheet.pick(row)}>
                      <span class="pick-sheet-picture" aria-hidden="true">
                        {picture(row)}
                        {on && <span class="pick-sheet-on">✓ On</span>}
                      </span>
                      <span class="pick-sheet-text">
                        <span class="pick-sheet-name">{sizeText(row.title)}</span>
                        {line && <span class="pick-sheet-line">{line}</span>}
                        {/* the badge says it to the eye, and these words say it to a screen reader */}
                        {on && <span class="pick-sheet-hidden">, {row.reason}</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {section.name === PLUGINS_SECTION && sheet.newHere && (
              <>
                <button type="button" class="pick-sheet-new" disabled={Boolean(sheet.newHere.reason)} aria-describedby={sheet.newHere.reason ? 'pick-sheet-new-reason' : undefined} onClick={sheet.startNew}>
                  + New Plugin Panel Here
                </button>
                {sheet.newHere.reason && (
                  <p class="pick-sheet-line" id="pick-sheet-new-reason">
                    {sheet.newHere.reason}
                  </p>
                )}
              </>
            )}
          </section>
        ))}
      </div>
    </Sheet>
  );
}
