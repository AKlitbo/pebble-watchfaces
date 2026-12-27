/**
 * The wide layout's switch. A window at least 900 by 600, such as a computer or a tablet on its side, keeps
 * the watch in a column on the left with the page beside it. A phone, even on its side, keeps the phone
 * layout.
 *
 * The query lives only here. The stylesheets key off the `is-desk` class `followWide` puts on `<html>`, so
 * nothing has to be kept in step with it.
 */

import { useEffect, useState } from 'preact/hooks';

/** The window size the wide layout starts at. 900 fits the watch column beside three palette tiles across. */
export const WIDE_QUERY = '(min-width: 900px) and (min-height: 600px)';

/**
 * Whether the window is wide enough for the wide layout now.
 *
 * @return True for the wide layout.
 */
export function isWide(): boolean {
  return window.matchMedia(WIDE_QUERY).matches;
}

/**
 * Marks `<html>` with `is-desk` while the window is wide, and keeps it marked as the window changes size.
 * The class goes on the root since the sheets and the toast are drawn outside the app.
 */
export function followWide(): void {
  const mark = () => document.documentElement.classList.toggle('is-desk', isWide());

  mark();
  window.addEventListener('resize', mark);
}

/**
 * Whether the window is wide, drawn again as the window changes size.
 *
 * @return True for the wide layout.
 */
export function useWide(): boolean {
  const [wide, setWide] = useState(isWide);

  useEffect(() => {
    const check = () => setWide(isWide());

    window.addEventListener('resize', check);
    check();

    return () => window.removeEventListener('resize', check);
  }, []);

  return wide;
}
