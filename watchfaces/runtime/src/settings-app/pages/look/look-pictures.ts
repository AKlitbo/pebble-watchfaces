/**
 * Where the Look page gets its pictures: the page asks for a desktop in one of its looks by number, and the
 * source answers with the picture's name, which the settings plugin's picture source turns into an address.
 *
 * The cards come from the settings data, each the face in that look with its default readouts, served from the
 * `cards` folder settingsPage.assets names.
 */

import { lookCard } from '../../models/pictures';
import { DESKTOP_COUNT, DESKTOP_THEME_COUNT, DESKTOP_VSCODE, THEME_COUNT } from '../../models/runtime-look';

/** Answers the Look page's pictures by name. */
export interface LookPictures {
  /**
   * A desktop in one of its looks.
   *
   * @param desktop The desktop, 0 to 5.
   * @param theme The VS Code theme for VS Code, and the Desktop Theme for every other desktop.
   * @return The picture's name, or null for a desktop or a look the source has none for.
   */
  look(desktop: number, theme: number): string | null;
}

/** Whether a value is a whole number from 0 up to the count. */
function inRange(value: number, count: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < count;
}

/** The settings data's cards, such as `cards/win95-dark.png`. */
export const DATA_PICTURES: LookPictures = {
  look(desktop, theme) {
    if (!inRange(desktop, DESKTOP_COUNT) || !inRange(theme, desktop === DESKTOP_VSCODE ? THEME_COUNT : DESKTOP_THEME_COUNT)) {
      return null;
    }

    return lookCard({ desktop, theme, desktopTheme: theme });
  },
};
