/**
 * A ⋯ button with a short menu dropping from it. Picking an item closes the menu, then does the item. The
 * button wears the shared secondary button's edge at a target square, so every ⋯ on the page looks the same.
 * A tap outside, Escape, or another ⋯ opening closes it.
 */

import { useMoreMenu } from './more-menu.ts';
import './more-menu.scss';

/** One item in the menu. */
export interface MoreItem {
  label: string;
  onPick: () => void;
  disabled?: boolean;
  /** Whether it wipes something out, which draws it in the danger ink. */
  danger?: boolean;
}

interface Props {
  /** What a screen reader says for the ⋯ button. */
  label: string;
  items: MoreItem[];
}

/**
 * A ⋯ button that opens a short menu of actions under it.
 *
 * @param props What a screen reader calls the button, and the menu's items.
 * @return The button and its menu.
 */
export function MoreMenu({ label, items }: Props) {
  const menu = useMoreMenu();

  return (
    <span class="more-menu" ref={menu.root}>
      <button type="button" class="more-menu-button" ref={menu.button} aria-label={label} aria-expanded={menu.open} onClick={menu.toggle}>
        ⋯
      </button>
      {menu.open && (
        <span class="more-menu-list" role="menu">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              class={item.danger ? 'is-danger' : undefined}
              disabled={item.disabled}
              onClick={() => {
                menu.close();
                item.onPick();
              }}
            >
              {item.label}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}
