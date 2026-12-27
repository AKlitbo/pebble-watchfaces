/**
 * A text box that saves once the wearer is done typing rather than on every key. The page imports
 * `preact/compat`, which fires an input's `onChange` on every key. A name that trims its ends would drop the
 * space between two words before the next letter comes, and every key would be its own undo step.
 */

import { useEffect, useRef, useState } from 'preact/hooks';

/**
 * A text box's typing, kept apart from the saved value until it lets go.
 *
 * The box saves as it loses the focus, on Enter, as it goes from the page, such as a sheet closing on
 * Escape or the phone's back, which never blur it, and as the page hides. A save that changes nothing is skipped.
 *
 * @param value The saved value.
 * @param commit Saves what was typed.
 * @param draft Hears the text as it is typed, and null once it is saved.
 * @return The text the box shows, and what its input, its blur, and a key press call.
 */
export function useCommitField(value: string, commit: (text: string) => void, draft?: (text: string | null) => void) {
  // null while nothing is typed, so the box follows the saved value, such as after an undo
  const [typed, setTyped] = useState<string | null>(null);
  const live = useRef({ draft: typed, value, commit });

  live.current = { draft: typed, value, commit };

  const flush = () => {
    const now = live.current;

    if (now.draft !== null && now.draft !== now.value) {
      now.commit(now.draft);
    }

    live.current.draft = null;
    setTyped(null);
    draft?.(null);
  };

  // the phone's web view can hide the page without a blur, and the save on the way out only sends what is in
  // the Doc, so the typing goes in as the page hides
  useEffect(() => {
    const hidden = () => {
      if (document.visibilityState === 'hidden') {
        flush();
      }
    };

    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', hidden);

    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', hidden);
    };
  });

  // the latest copy is read as the box goes, so a save still pending lands with its own commit
  useEffect(() => () => {
    const now = live.current;

    if (now.draft !== null && now.draft !== now.value) {
      now.commit(now.draft);
    }
  }, []);

  return {
    text: typed === null ? value : typed,
    onInput: (text: string) => {
      live.current.draft = text;
      setTyped(text);
      draft?.(text);
    },
    onBlur: flush,
    onKeyDown: (key: string) => {
      if (key === 'Enter') {
        flush();
      }
    },
  };
}
