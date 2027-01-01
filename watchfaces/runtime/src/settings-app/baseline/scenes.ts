/**
 * The scenes the baseline holds: each one a phone opening Runtime's Clay page from what it keeps, then saving
 * the edits recorded for it in pages/.
 *
 * recorded-saves.spec.ts hands those saves to Runtime's phone code and keeps what it sends the watch. The
 * openings are literal files, so a change to how a save is read shows in what gets sent rather than in where a
 * scene starts.
 */

/** A phone opening the page. */
export interface Scene {
  /** The file in openings/ holding what the phone keeps as the page opens, or null for a fresh install. */
  opening: string | null;
  /** The file in phones/ listing the Pebble app plugins the phone has, or null for a phone with none. */
  phone: string | null;
  /** Whether the record keeps the page the phone opens, for a scene whose page could differ from the others. */
  folded: boolean;
}

/**
 * Every scene, by name. The name is the file each one is recorded under in pages/ and saves/.
 *
 * @return The scenes.
 */
export function scenes(): Record<string, Scene> {
  return {
    'fresh': { opening: null, phone: null, folded: true },
    // a 3.0.0 wearer, as Clay keeps a save, with every select as text
    'clay-3.0.0': { opening: 'clay-3.0.0', phone: null, folded: true },
    // the same save with each value wrapped as the page sends it, some as numbers. Clay's page reads a kept
    // value bare, so it opens with these blank
    'clay-wrapped': { opening: 'clay-wrapped', phone: null, folded: false },
    // a 2.0.1 wearer, before the slots and the wind unit, with steps shown as kilometres, the buzzes Runtime
    // dropped, and OpenWeatherMap with its key
    'clay-2.0.1': { opening: 'clay-2.0.1', phone: null, folded: false },
    // a save holding a desktop, a look, a battery, and slot picks past the ends of their lists
    'past-the-list': { opening: 'past-the-list', phone: null, folded: false },
    // a phone with the Pebble app's own weather, which brings the weather source row onto the page
    'weather-plugin': { opening: 'weather-plugin', phone: 'built-in', folded: true },
  };
}
