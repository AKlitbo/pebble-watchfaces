/** The bottom sheet every popup uses: a title, what it holds, and a way out that never loses an edit. */

import type { ComponentChildren } from 'preact';
import { createPortal } from 'preact/compat';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { inPlaceOf, joinSheets, openSheets } from './sheet-stack';
import './sheet.scss';

/** Where a sheet's opener sat: the positioned box it was drawn in, and its middle in that box. */
interface OpenerSpot {
  parent: HTMLElement;
  x: number;
  y: number;
}

interface Props {
  title: string;
  onClose: () => void;
  children: ComponentChildren;
  /** The buttons along the foot, or none for a sheet whose rows close it. */
  foot?: ComponentChildren;
  /** A short sheet that leaves the page above it undimmed, so the watch shows each change as it lands. */
  light?: boolean;
  /** Set while the sheet holds an edit a tap outside would lose, so only its own buttons and the phone's back close it. */
  holdOnTapOutside?: boolean;
}

/**
 * A sheet that rises from the foot over the page, with its title and a close button.
 *
 * @param props Its title, what closing does, what it holds, its foot, whether it leaves the page undimmed, and
 *   whether a tap outside leaves it up.
 * @return The sheet.
 */
export function Sheet({ title, onClose, children, foot, light = false, holdOnTapOutside = false }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const live = useRef(onClose);
  // whether the press behind a click on the backdrop started there. a finger tap that opens a sheet sends
  // its click after the sheet is up, and that click lands on the backdrop, which would close it at once
  const pressedOutside = useRef(false);

  live.current = onClose;

  // the sheet joins the stack while it is up, so the phone's back and Escape close it before the page under
  // it. it joins in the same draw it opens in, so a sheet opening in another's place never leaves the count a
  // moment short
  useLayoutEffect(() => joinSheets(() => live.current()), []);

  // whatever had the focus as the sheet opened, and where its middle last sat in its positioned parent
  const opener = useRef<{ element: HTMLElement | null; spot: OpenerSpot | null }>({ element: null, spot: null });

  // the opener can move while the sheet is up, as a placed panel does under its nudges, so its spot is
  // read again after every draw while it is still on the page
  const markOpener = () => {
    const element = opener.current.element;

    if (element && element.isConnected && element.offsetParent) {
      opener.current.spot = { parent: element.offsetParent as HTMLElement, x: element.offsetLeft + element.offsetWidth / 2, y: element.offsetTop + element.offsetHeight / 2 };
    }
  };

  useLayoutEffect(markOpener);

  // the sheet takes the focus as it opens, so a screen reader starts at its title. the page behind goes
  // inert while any sheet is up, and the focus goes back to whatever opened it when it closes
  useEffect(() => {
    const page = document.getElementById('app');

    opener.current.element = document.activeElement as HTMLElement | null;
    markOpener();
    page?.setAttribute('inert', '');
    heading.current?.focus({ preventScroll: true });

    // focus goes back without scrolling the page, so closing lands exactly where the wearer was
    return () => {
      const { element, spot } = opener.current;

      // a sheet closing over another leaves the page inert for the one still up. preact runs the cleanups
      // in hook order, so this sheet has already left the stack
      if (openSheets() === 0) {
        page?.removeAttribute('inert');
      }

      element?.focus?.({ preventScroll: true });

      // a Remove or a swap takes the panel that opened the sheet off the page in the same draw, which can land
      // after this, so the focus would drop to the body. once that draw is in it goes to what took the panel's
      // place, the open slot or the panel swapped in, unless something else took the focus first, such as a
      // sheet opening
      if (element && spot) {
        setTimeout(() => {
          const lost = !element.isConnected && (!document.activeElement || document.activeElement === document.body);
          const next = lost ? inPlaceOf(spot.parent, spot.x, spot.y) : null;

          next?.focus({ preventScroll: true });
        }, 0);
      }
    };
  }, []);

  // drawn into the body, so a sheet opened from the sticky bars still sits over everything on the page
  return createPortal(
    <div
      class={'sheet-backdrop' + (light ? ' is-light' : '')}
      onPointerDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget;
      }}
      onClick={() => {
        if (pressedOutside.current && !holdOnTapOutside) {
          onClose();
        }

        pressedOutside.current = false;
      }}
    >
      <div
        class="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 class="sheet-title" tabIndex={-1} ref={heading}>
          <span class="sheet-title-label">{title}</span>
          <button type="button" class="sheet-close" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </h2>
        <div class={'sheet-body' + (foot ? ' has-foot' : '')}>{children}</div>
        {foot && <div class="sheet-foot">{foot}</div>}
      </div>
    </div>,
    document.body,
  );
}
