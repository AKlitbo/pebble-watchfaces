/**
 * The scenes the baseline holds: each one a phone opening Sketchbook Horizon's Clay page from what it keeps,
 * then saving the edits recorded for it in pages/.
 *
 * recorded-saves.spec.ts hands those saves to the face's phone code and keeps what it sends the watch. The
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
    // a 1.2.1 wearer, as Clay keeps a save, with every select as text
    'clay-1.2.1': { opening: 'clay-1.2.1', phone: null, folded: true },
    // the same save with each value wrapped as the page sends it, some as numbers. Clay's page reads a kept
    // value bare, so it opens with these blank
    'clay-wrapped': { opening: 'clay-wrapped', phone: null, folded: false },
    // a 1.2.1 wearer on OpenWeatherMap with its key, which the face no longer offers
    'clay-owm': { opening: 'clay-owm', phone: null, folded: false },
    // a save holding a scene, a palette, a layout, an animation, and a tracks readout past the ends of their lists
    'past-the-list': { opening: 'past-the-list', phone: null, folded: false },
    // a 1.2.1 wearer with the tracks in the stats row showing miles, and one showing kilometres
    'tracks-miles': { opening: 'tracks-miles', phone: null, folded: false },
    'tracks-kilometres': { opening: 'tracks-kilometres', phone: null, folded: false },
    // a phone with the Pebble app's own weather, which brings the weather source row onto the page
    'weather-plugin': { opening: 'weather-plugin', phone: 'built-in', folded: true },
    // a 1.2.1 wearer on Day / Night / Quiet with a Night Palette and a Quiet Time Palette, each its own
    'night-and-quiet': { opening: 'night-and-quiet', phone: null, folded: false },
    // a 1.2.1 wearer on Day / Night / Quiet with only the Quiet Time Palette on
    'quiet-only': { opening: 'quiet-only', phone: null, folded: false },
  };
}
