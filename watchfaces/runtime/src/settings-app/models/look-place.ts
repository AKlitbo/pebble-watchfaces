/**
 * Finds a look's place in the generated tables, and a desktop's slots, the way the watch picks them.
 *
 * data/desktop-colours.g.ts holds every look's colours, built from the watch's own C, so a colour
 * read by a look's place is always the one the watch draws.
 */

import type { RuntimeLook } from './runtime-look';
import { DESKTOP_THEMES, DESKTOPS, VSCODE_THEMES } from '../data/desktop-colours.g';
import { SLOT_ZONES } from '../data/slots.g';
import type { DesktopSlots } from '../data/slots.g';

/** A look's place in the generated tables: its desktop, and its look on that desktop. */
export interface LookPlace {
  desktop: number;
  look: number;
}

/**
 * Where a look sits in the tables. VS Code's look is its theme and every other desktop's is its Desktop Theme.
 * A number past the last reads as the first, as the watch reads it: desktop_layout gives VS Code, theme.c
 * gives Dark, and layout.c keeps the Classic look.
 *
 * @param look The desktop, the VS Code theme, and the Desktop Theme.
 * @return Its place.
 */
export function lookPlace(look: Pick<RuntimeLook, 'desktop' | 'theme' | 'desktopTheme'>): LookPlace {
  const inRange = (value: number, count: number) => (Number.isInteger(value) && value >= 0 && value < count ? value : 0);
  const desktop = inRange(look.desktop, DESKTOPS.length);
  const vscode = desktop === 0;

  return {
    desktop,
    look: vscode ? inRange(look.theme, VSCODE_THEMES.length) : inRange(look.desktopTheme, DESKTOP_THEMES.length),
  };
}

/**
 * A desktop's four slots.
 *
 * @param desktop The desktop. One past the last reads as VS Code.
 * @return Its slots.
 */
export function desktopSlots(desktop: number): DesktopSlots {
  return SLOT_ZONES[lookPlace({ desktop, theme: 0, desktopTheme: 0 }).desktop];
}
