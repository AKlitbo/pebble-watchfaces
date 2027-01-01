/**
 * The names the page asks for its pictures by: the Build watch in each look with every slot empty, and the
 * card for each look on the Look tab.
 *
 * Each name is a file inside one of the folders settingsPage.assets serves, so it works as an address in
 * Chrome and as a name the phone hands over, through the settings plugin's picture source.
 */

import type { RuntimeLook } from './runtime-look';
import { lookPlace } from './look-place';
import data from '../data/settings-data.g';

/** A look's picture file name. */
function stemOf(look: Pick<RuntimeLook, 'desktop' | 'theme' | 'desktopTheme'>): string {
  const place = lookPlace(look);

  return data.looks[place.desktop][place.look];
}

/**
 * The Build watch in a look, with the clock, the date, and the status drawn and every slot empty, for the page
 * to set the slots over.
 *
 * @param look The desktop, the VS Code theme, and the Desktop Theme.
 * @return The picture's name, such as `watch/win95-dark.png`.
 */
export function watchPicture(look: Pick<RuntimeLook, 'desktop' | 'theme' | 'desktopTheme'>): string {
  return `watch/${stemOf(look)}.png`;
}

/**
 * A look's card, the face in that look with its default readouts.
 *
 * @param look The desktop, the VS Code theme, and the Desktop Theme.
 * @return The picture's name, such as `cards/win95-dark.png`.
 */
export function lookCard(look: Pick<RuntimeLook, 'desktop' | 'theme' | 'desktopTheme'>): string {
  return `cards/${stemOf(look)}.png`;
}
