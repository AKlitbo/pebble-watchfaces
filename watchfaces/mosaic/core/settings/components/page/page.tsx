/**
 * A page of its own over the builder, one for each tab on the bottom bar past Build, and one for the plugin
 * editor. A tab's page starts straight with its first card, since the bottom bar says where the wearer is
 * and takes them back. A page pushed over another, such as the editor, has a header bar with the back arrow
 * in its label before the title, a slot at its right end for the page's own control, such as the plugin
 * editor's ⋯.
 *
 * A page stays on the page once opened and only hides while another is on top, so it keeps its own scroll.
 * Hidden, it goes inert, so nothing on it takes a tap or the focus. The app moves the focus as pages come
 * and go.
 */

import type { ComponentChildren } from 'preact';
import './page.scss';

interface Props {
  id: string;
  /** The page's name, shown in the header bar of a pushed page and read out for a tab's page. */
  title: string;
  /** Whether this page is the one on top. */
  current: boolean;
  /** The back arrow's action, given only for a page pushed over another. A tab's page has no header bar. */
  onBack?: () => void;
  children: ComponentChildren;
}

/**
 * A page over Build, with its own header bar and its own scroll.
 *
 * @param props Its id, title, whether it is on top, what back does, and what it holds.
 * @return The page.
 */
export function Page({ id, title, current, onBack, children }: Props) {
  const pushed = Boolean(onBack);

  return (
    <section
      class={'page' + (current ? '' : ' is-away')}
      id={'page-' + id}
      aria-labelledby={pushed ? 'page-title-' + id : undefined}
      aria-label={pushed ? undefined : title}
      // with no title to take it, the page itself takes the focus when it opens
      tabIndex={pushed ? undefined : -1}
      inert={!current}
    >
      {/* the same column as Build, so its edges and side lines stay put when the tabs change */}
      <div class="page-column">
        {pushed && (
          <div class="page-bars">
            <div class="page-bar">
              <div class="page-label">
                <button type="button" class="page-back" aria-label="Back" onClick={onBack}>
                  <span aria-hidden="true">‹</span>
                </button>
                <h2 class="page-title" id={'page-title-' + id} tabIndex={-1}>
                  {title}
                </h2>
              </div>
              {/* the page's own control at the bar's right end, which the page's content puts here itself */}
              <div class="page-action" />
            </div>
          </div>
        )}
        <div class={'page-body' + (pushed ? '' : ' is-tab')}>{children}</div>
      </div>
    </section>
  );
}
