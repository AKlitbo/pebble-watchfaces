/**
 * What each stats spot can show, as the number its setting saves. The Clay page's rows, the phone, and the
 * settings app all read these, and src/c/stats/spots.h holds the same numbers for the watch. A saved pick keeps
 * its number across updates, so the list is only ever added to, never renumbered.
 */

/** How many spots the stats row has. The Pebble Round 2 shows only the first. */
export const SPOT_COUNT = 3;

/** Each pick by name, the value the watch's `SpotPick` gives it. */
export const SpotPick = {
  Nothing: 0,
  Temperature: 1,
  // the Pebble Round 2 has no heart rate sensor, so the watch reads this as Temperature there
  HeartRate: 2,
  Steps: 3,
  DistanceMiles: 4,
  DistanceKilometres: 5,
  Complication1: 6,
  Complication2: 7,
  Complication3: 8,
  Complication4: 9,
  Complication5: 10,
  Conditions: 11,
  HighLow: 12,
  FeelsLike: 13,
  Humidity: 14,
  Wind: 15,
  Uv: 16,
  RainChance: 17,
  Pressure: 18,
  DewPoint: 19,
  Sunrise: 20,
  Sunset: 21,
  Sleep: 22,
  Calories: 23,
  ActiveMinutes: 24,
  NextAlarm: 25,
  Week: 26,
  DayOfYear: 27,
} as const;

/** One pick's number. */
export type SpotPickValue = (typeof SpotPick)[keyof typeof SpotPick];

/** Every pick a spot's row offers, in the order the row lists them. */
export const SPOT_OPTIONS: { label: string; value: SpotPickValue }[] = [
  { label: 'Nothing', value: SpotPick.Nothing },
  { label: 'Temperature', value: SpotPick.Temperature },
  { label: 'Heart Rate', value: SpotPick.HeartRate },
  { label: 'Steps', value: SpotPick.Steps },
  { label: 'Distance (Miles)', value: SpotPick.DistanceMiles },
  { label: 'Distance (Kilometres)', value: SpotPick.DistanceKilometres },
  { label: 'Complication 1', value: SpotPick.Complication1 },
  { label: 'Complication 2', value: SpotPick.Complication2 },
  { label: 'Complication 3', value: SpotPick.Complication3 },
  { label: 'Complication 4', value: SpotPick.Complication4 },
  { label: 'Complication 5', value: SpotPick.Complication5 },
  { label: 'Conditions', value: SpotPick.Conditions },
  { label: 'High and Low', value: SpotPick.HighLow },
  { label: 'Feels Like', value: SpotPick.FeelsLike },
  { label: 'Humidity', value: SpotPick.Humidity },
  { label: 'Wind', value: SpotPick.Wind },
  { label: 'UV', value: SpotPick.Uv },
  { label: 'Rain Chance', value: SpotPick.RainChance },
  { label: 'Pressure', value: SpotPick.Pressure },
  { label: 'Dew Point', value: SpotPick.DewPoint },
  { label: 'Sunrise', value: SpotPick.Sunrise },
  { label: 'Sunset', value: SpotPick.Sunset },
  { label: 'Sleep', value: SpotPick.Sleep },
  { label: 'Calories', value: SpotPick.Calories },
  { label: 'Active Minutes', value: SpotPick.ActiveMinutes },
  { label: 'Next Alarm', value: SpotPick.NextAlarm },
  { label: 'Week', value: SpotPick.Week },
  { label: 'Day of Year', value: SpotPick.DayOfYear },
];

/** Each spot's message key, spot 1 first. */
export const SPOT_KEYS = ['STATS_SPOT_1', 'STATS_SPOT_2', 'STATS_SPOT_3'] as const;

/** The Tracks Readout's key. It picked steps or a distance for the third spot before each spot had a pick. */
export const STEPS_MODE_KEY = 'HEALTH_STEPS_MODE';

/** The Tracks Readout's two distances, as the watch numbers them in `STEPS_MODE_MILES` and `STEPS_MODE_KM`. */
const STEPS_MODE_MILES = 1;
const STEPS_MODE_KM = 2;

/**
 * The distance the Tracks Readout put in the third spot, which that spot opens on until the wearer saves a pick of
 * their own.
 *
 * @param mode The Tracks Readout's choice, as the watch numbers it.
 * @return The distance pick, or null when it showed steps.
 */
export function tracksDistance(mode: number): SpotPickValue | null {
  if (mode === STEPS_MODE_MILES) {
    return SpotPick.DistanceMiles;
  }

  return mode === STEPS_MODE_KM ? SpotPick.DistanceKilometres : null;
}

/** Each spot's pick on a fresh watch, spot 1 first, which make a row of temperature, heart rate, and steps. */
export const SPOT_DEFAULTS: readonly SpotPickValue[] = [SpotPick.Temperature, SpotPick.HeartRate, SpotPick.Steps];

