/**
 * The sheets open right now, newest last. Every sheet joins while it is up, the store's sheets and the
 * colour pickers a component opens on its own alike, so the phone's back closes the top one first and a
 * page hidden under Build never leaves a picker standing over it.
 */

import { useEffect, useState } from 'preact/hooks';

const stack: { close: () => void }[] = [];
const listeners = new Set<() => void>();

function tell(): void {
  listeners.forEach((listener) => listener());
}

/**
 * Escape closes the newest sheet wherever the focus is. A button that greys itself out, such as a step arrow
 * at its end or Clear, drops the focus to the body, outside the sheet, so a key handler on the sheet itself
 * would never hear the Escape after it. One listener serves the whole stack, so one Escape closes one sheet.
 */
function onKey(event: KeyboardEvent): void {
  if (event.key === 'Escape' && !event.defaultPrevented) {
    closeTopSheet();
  }
}

/**
 * Puts a sheet on the stack while it is up.
 *
 * @param close Closes the sheet, as its ✕ does.
 * @return Takes the sheet off again.
 */
export function joinSheets(close: () => void): () => void {
  const entry = { close };

  if (stack.length === 0 && typeof document !== 'undefined') {
    document.addEventListener('keydown', onKey);
  }

  stack.push(entry);
  tell();

  return () => {
    const at = stack.indexOf(entry);

    if (at >= 0) {
      stack.splice(at, 1);

      if (stack.length === 0 && typeof document !== 'undefined') {
        document.removeEventListener('keydown', onKey);
      }

      tell();
    }
  };
}

/**
 * Closes the newest sheet.
 *
 * @return True when there was one to close.
 */
export function closeTopSheet(): boolean {
  const top = stack[stack.length - 1];

  if (!top) {
    return false;
  }

  top.close();

  return true;
}

/**
 * How many sheets are up at the moment it is asked, which can be fewer than the last draw counted when a
 * sheet closed since.
 *
 * @return The count.
 */
export function openSheets(): number {
  return stack.length;
}

/**
 * How many sheets are up, kept current as they open and close. Every join and every leave draws the caller
 * again, even one that leaves the count where it was, such as a sheet closing into another, so the page's
 * history catches the entry a back took.
 *
 * @return The count.
 */
export function useSheetCount(): number {
  const [, redraw] = useState(0);

  useEffect(() => {
    const listener = () => redraw((times) => times + 1);

    listeners.add(listener);
    listener();

    return () => {
      listeners.delete(listener);
    };
  }, []);

  return stack.length;
}

/**
 * The button now drawn over a spot in a positioned box, such as the open slot or the panel that took a removed
 * panel's place on the watch.
 *
 * @param parent The box the old button was drawn in.
 * @param x The spot across the box, in px.
 * @param y The spot down the box, in px.
 * @return The button, or null when nothing covers the spot or the box has left the page.
 */
export function inPlaceOf(parent: HTMLElement, x: number, y: number): HTMLElement | null {
  if (!parent.isConnected) {
    return null;
  }

  const buttons = Array.from(parent.children).filter((child): child is HTMLElement => child instanceof HTMLElement && child.tagName === 'BUTTON');

  return buttons.find((button) => x >= button.offsetLeft && x < button.offsetLeft + button.offsetWidth && y >= button.offsetTop && y < button.offsetTop + button.offsetHeight) || null;
}
