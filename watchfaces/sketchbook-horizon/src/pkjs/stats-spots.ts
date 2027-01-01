/**
 * Opens the third stats spot on the distance the Tracks Readout shows, until the wearer saves a pick of their own.
 *
 * The Tracks Readout picked steps or a distance for the third spot before each spot had a pick. A wearer updating
 * with the tracks on miles or kilometres has that choice saved and no third spot pick, so while the phone holds no
 * pick for it, the page opens the third spot on that distance and the watch is sent it. Once the wearer saves the
 * page, their own pick rules and this does nothing.
 */

import type { Feature, FeatureContext, FeatureHooks } from '../../paf/ts/pkjs/feature';
import type { ClayConfigItem } from '../../paf/ts/clay/types';
import { getConfig, readChoice, readValue } from '../../paf/ts/pkjs/settings-store';
import { SPOT_KEYS, STEPS_MODE_KEY, tracksDistance } from '../settings-app/models/spots';
import type { SpotPickValue } from '../settings-app/models/spots';

/** The third spot's message key. */
const THIRD_SPOT = SPOT_KEYS[2];

/**
 * The third spot's pick for a wearer who never saved one.
 *
 * @param saved The settings the phone keeps, by name.
 * @param defaults The page's defaults, by name.
 * @return The distance the Tracks Readout shows, or null when it shows steps or a third spot pick is saved.
 */
export function unsavedThirdSpot(saved: Record<string, unknown>, defaults: Record<string, unknown>): SpotPickValue | null {
  if (readValue(saved[THIRD_SPOT], undefined) !== undefined) {
    return null;
  }

  return tracksDistance(readChoice(saved[STEPS_MODE_KEY], readChoice(defaults[STEPS_MODE_KEY], 0)));
}

/**
 * Sets the third spot row's opening value, wherever on the page it sits.
 *
 * @param items The page's rows, changed in place.
 * @param pick The pick it opens on.
 */
export function openOn(items: ClayConfigItem[], pick: SpotPickValue): void {
  items.forEach((item) => {
    if (item.messageKey === THIRD_SPOT) {
      item.defaultValue = pick;
    }

    if (item.items) {
      openOn(item.items, pick);
    }
  });
}

/**
 * The page hook and the send hook that keep an unsaved third spot on the Tracks Readout's distance.
 *
 * @param context What the app shares with every feature.
 * @return The hooks.
 */
const statsSpots: Feature = (context: FeatureContext): FeatureHooks => ({
  page(config: ClayConfigItem[]): ClayConfigItem[] {
    const pick = unsavedThirdSpot(getConfig(), context.defaults);

    if (pick !== null) {
      openOn(config, pick);
    }

    return config;
  },

  // a restore sends only what the phone has saved, so a wearer updating with the tracks on a distance has
  // no third spot pick to send. a save from the page always carries the row
  settingsOut(dict: AppMessageDict): void {
    const key = context.messageKeys[THIRD_SPOT];
    const pick = unsavedThirdSpot(getConfig(), context.defaults);

    if (key === undefined || pick === null || key in dict) {
      return;
    }

    dict[key] = pick;
  },
});

export default statsSpots;
