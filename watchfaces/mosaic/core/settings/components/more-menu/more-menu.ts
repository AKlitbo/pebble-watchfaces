/**
 * The ⋯ menu's logic: an open menu closes on a press or a click outside it, or on Escape. Opening another menu
 * is a press or a click outside this one, so only one is ever open.
 */

import { useEffect, useRef, useState } from 'preact/hooks';

/**
 * A ⋯ menu's state: whether it is open, and the refs its view puts on the whole menu and on its button.
 * While it is open a tap outside it closes it, and Escape or a picked item closes it with the focus back on
 * the button, so a keyboard or a screen reader carries on from the ⋯ rather than the top of the page.
 *
 * @return Whether it is open, what a tap on the button does, what closes it, and the two refs.
 */
export function useMoreMenu() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const close = () => setOpen(false);
    // a press or a click anywhere outside closes it, caught before it reaches what it lands on. a press closes
    // it as a scroll starts, and a click covers a screen reader's double tap and a keyboard, which send no press
    const onPress = (event: Event) => {
      if (root.current && !root.current.contains(event.target as Node)) {
        close();
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        // marked as handled, so the plugin editor under the menu stays open
        event.preventDefault();
        close();
        button.current?.focus({ preventScroll: true });
      }
    };

    document.addEventListener('pointerdown', onPress, true);
    document.addEventListener('click', onPress, true);
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('pointerdown', onPress, true);
      document.removeEventListener('click', onPress, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const closeToButton = () => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  };

  return { open, toggle: () => setOpen(!open), close: closeToButton, root, button };
}
