/**
 * The stats row preview's logic: which spots show, the mark each wears, the text it draws, and how that text fits
 * the room the watch gives it. The view in spot-row.component.tsx draws it.
 *
 * It follows the watch. A spot set to Nothing leaves the row, and the ones left spread out: three across, two in
 * halves, or one across the whole row. A complication wears a mark for its category, as the watch draws it, with
 * a generic mark for a kind it has no icon for. The page only knows a complication's reading while the watch
 * shows it, so the rest draw a sample value.
 */

import type { PanelCatalogue } from '../../../../paf/ts/readings/plugin-panels';
import type { Settings } from '../../../../paf/plugins/settings/app/app.models';
import { readChoice } from '../../../../paf/plugins/settings/app/store/values';
import { SPOT_OPTIONS, SpotPick } from '../../models/spots';
import type { SpotPickValue } from '../../models/spots';

/** One complication as the phone names it. */
export type Complication = PanelCatalogue['complications'][number];

/** The marks a spot can wear, the ones the watch has. */
export type MarkKind =
  | 'thermometer'
  | 'heart'
  | 'feet'
  | 'battery'
  | 'weather'
  | 'calendar'
  | 'music'
  | 'finance'
  | 'generic'
  | 'humidity'
  | 'wind'
  | 'uv'
  | 'rain'
  | 'pressure'
  | 'dew'
  | 'sunrise'
  | 'sunset'
  | 'sleep'
  | 'calories'
  | 'active'
  | 'alarm';

/** One spot as the preview draws it. */
export interface SpotView {
  /** Which spot, 0 to 2. */
  spot: number;
  /** The mark before the text, or null on the Pebble Round 2, whose scene carries the value alone. */
  mark: MarkKind | null;
  text: string;
  /** True when the text only fits in the smaller hand, as the watch steps down to it. */
  small: boolean;
}

/** The room for a spot's text on the Pebble Time 2, in the watch's pixels, by how many spots share the row. */
const ROOM: Record<number, number> = { 1: 165, 2: 74, 3: 45 };

/** The Pebble Round 2's holder grows to the reading, up to what each scene allows, so it gets the one spot's room. */
const ROUND_ROOM = ROOM[1];

/** How much narrower the smaller hand draws each character than the larger one. */
const SMALL_SCALE = 6.7 / 7.7;

/** Each character's width in the larger hand, in the watch's pixels, where it differs from a capital's. */
const WIDTHS: Record<string, number> = { ' ': 4, '.': 3, ',': 3, ':': 3, "'": 3, '-': 5, '/': 5, '+': 7, '%': 11, '°': 5 };

/** A capital's width in the larger hand, on average. */
const CAPITAL = 8.9;

/** A digit's width in the larger hand. */
const DIGIT = 7.7;

/** The words the watch has icons for, in a complication's property, when its category has none of its own. */
const WORD_MARKS: { words: string[]; mark: MarkKind }[] = [
  { words: ['BATTERY'], mark: 'battery' },
  { words: ['TEMP'], mark: 'thermometer' },
  { words: ['STEP'], mark: 'feet' },
  { words: ['HEART'], mark: 'heart' },
  { words: ['CONDITION', 'HUMIDITY', 'WIND', 'RAIN', 'UV', 'PRESSURE'], mark: 'weather' },
  { words: ['START', 'END', 'EVENT'], mark: 'calendar' },
];

/** The Pebble app's own categories that wear one mark whatever the property, as the watch draws them. */
const CATEGORY_MARKS = new Map<string, MarkKind>([
  ['phone', 'battery'],
  ['calendar', 'calendar'],
  ['music', 'music'],
  ['finance', 'finance'],
]);

/** A sample reading for each of the Pebble app's own categories, for a complication the page has no reading of. */
const SAMPLES: Record<string, string> = { phone: '74%', weather: '21C', calendar: '9:30', music: 'PLAYING', finance: '182.50' };

/** The sample for a complication of any other category. */
const SAMPLE = '42';

/** Each pick's mark, the same one the watch draws, for every pick but the complications, which wear their category's. */
const PICK_MARKS: Partial<Record<SpotPickValue, MarkKind>> = {
  [SpotPick.Temperature]: 'thermometer',
  [SpotPick.HeartRate]: 'heart',
  [SpotPick.Steps]: 'feet',
  [SpotPick.DistanceMiles]: 'feet',
  [SpotPick.DistanceKilometres]: 'feet',
  [SpotPick.Conditions]: 'weather',
  [SpotPick.HighLow]: 'thermometer',
  [SpotPick.FeelsLike]: 'thermometer',
  [SpotPick.Humidity]: 'humidity',
  [SpotPick.Wind]: 'wind',
  [SpotPick.Uv]: 'uv',
  [SpotPick.RainChance]: 'rain',
  [SpotPick.Pressure]: 'pressure',
  [SpotPick.DewPoint]: 'dew',
  [SpotPick.Sunrise]: 'sunrise',
  [SpotPick.Sunset]: 'sunset',
  [SpotPick.Sleep]: 'sleep',
  [SpotPick.Calories]: 'calories',
  [SpotPick.ActiveMinutes]: 'active',
  [SpotPick.NextAlarm]: 'alarm',
  [SpotPick.Week]: 'calendar',
  [SpotPick.DayOfYear]: 'calendar',
};

/** Whether the wearer reads temperatures in Fahrenheit. */
function fahrenheit(settings: Settings): boolean {
  return readChoice(settings, 'WEATHER_TEMPERATURE_UNIT', 2, 0) === 1;
}

/** A temperature as the watch writes it, its unit letter straight after the number, as 21C. */
function temperature(settings: Settings, celsius: number): { value: string; unit: string } {
  return { value: fahrenheit(settings) ? Math.round(celsius * 1.8 + 32) + 'F' : celsius + 'C', unit: '' };
}

/** The wind speed units, in the Wind Speed Unit row's order, with a sample speed in each. */
const WIND_SAMPLES: { value: string; unit: string }[] = [
  { value: '12', unit: 'KMH' },
  { value: '7', unit: 'MPH' },
  { value: '6', unit: 'KTS' },
  { value: '3', unit: 'M/S' },
];

/** A plain sample with no unit. */
function bare(value: string): () => { value: string; unit: string } {
  return () => ({ value, unit: '' });
}

/**
 * A sample value for each pick but the complications, written as the watch writes it in capitals. Times are 24
 * hour and lengths of time compact, as Runtime writes them, so each fits a row of three.
 */
const PICK_SAMPLES: Partial<Record<SpotPickValue, (settings: Settings) => { value: string; unit: string }>> = {
  [SpotPick.Temperature]: (settings) => temperature(settings, 21),
  [SpotPick.HeartRate]: bare('72'),
  [SpotPick.Steps]: bare('8431'),
  [SpotPick.DistanceMiles]: () => ({ value: '3.1', unit: 'MI' }),
  [SpotPick.DistanceKilometres]: () => ({ value: '5.0', unit: 'KM' }),
  [SpotPick.Conditions]: bare('RAIN'),
  // the day's high and low go out with no unit, so a pair below zero still fits
  [SpotPick.HighLow]: (settings) => ({ value: fahrenheit(settings) ? '75/54' : '24/12', unit: '' }),
  [SpotPick.FeelsLike]: (settings) => temperature(settings, 19),
  [SpotPick.Humidity]: bare('64%'),
  [SpotPick.Wind]: (settings) => WIND_SAMPLES[readChoice(settings, 'WEATHER_WIND_UNIT', WIND_SAMPLES.length, 0)],
  [SpotPick.Uv]: bare('5'),
  [SpotPick.RainChance]: bare('30%'),
  [SpotPick.Pressure]: bare('1016'),
  [SpotPick.DewPoint]: (settings) => temperature(settings, 9),
  [SpotPick.Sunrise]: bare('07:12'),
  [SpotPick.Sunset]: bare('17:48'),
  [SpotPick.Sleep]: bare('7H11M'),
  [SpotPick.Calories]: bare('1840'),
  [SpotPick.ActiveMinutes]: bare('45M'),
  [SpotPick.NextAlarm]: bare('06:30'),
  [SpotPick.Week]: bare('14'),
  [SpotPick.DayOfYear]: bare('96'),
};

/**
 * Which spots show, by their number: every spot not set to Nothing on the Pebble Time 2, and only the first on the
 * Pebble Round 2, where it rides on the scene. The round watch takes the reading off the scene when a complication
 * has nothing picked in the Pebble app, so that spot does not show there.
 *
 * @param spots Each spot's pick.
 * @param platform The watch.
 * @param complications The phone's complications.
 * @return The spots that show, in order.
 */
export function shownSpots(spots: readonly SpotPickValue[], platform: string, complications: readonly Complication[] = []): number[] {
  const round = platform === 'gabbro';
  const empty = (pick: SpotPickValue) => {
    const complication = findComplication(complications, complicationOf(pick));

    return Boolean(complication && !complication.pick);
  };

  return spots
    .slice(0, round ? 1 : spots.length)
    .map((pick, spot) => (pick === SpotPick.Nothing || (round && empty(pick)) ? -1 : spot))
    .filter((spot) => spot >= 0);
}

/**
 * The complication a pick shows.
 *
 * @param pick The pick.
 * @return Its number, 1 to 5, or 0 for a pick that is not a complication.
 */
export function complicationOf(pick: SpotPickValue): number {
  return pick >= SpotPick.Complication1 && pick <= SpotPick.Complication5 ? pick - SpotPick.Complication1 + 1 : 0;
}

/**
 * A complication as the phone names it, from the picks it read as the page opened.
 *
 * @param complications The phone's complications.
 * @param number The complication, 1 to 5.
 * @return It, or undefined when the phone sent nothing for it.
 */
export function findComplication(complications: readonly Complication[], number: number): Complication | undefined {
  return complications.find((entry) => entry.number === number);
}

/** The words a complication's pick holds, in capitals, for the word match. */
function wordsOf(complication: Complication): string {
  const pick = complication.pick;

  return [pick ? pick.item : '', pick ? pick.property : '', complication.value].join(' ').toUpperCase();
}

/**
 * The mark a complication wears: its category's, as the watch draws it, or one for a word its property holds, or
 * the generic mark.
 *
 * @param complication The complication, or undefined when the phone sent nothing for it.
 * @return The mark.
 */
export function complicationMark(complication: Complication | undefined): MarkKind {
  if (!complication || !complication.pick) {
    return 'generic';
  }

  const words = wordsOf(complication);
  const category = complication.pick.category;

  if (category === 'weather') {
    return words.includes('TEMP') ? 'thermometer' : 'weather';
  }

  const own = CATEGORY_MARKS.get(category);

  if (own) {
    return own;
  }

  const found = WORD_MARKS.find((entry) => entry.words.some((word) => words.includes(word)));

  return found ? found.mark : 'generic';
}

/**
 * The mark a pick wears.
 *
 * @param pick The pick.
 * @param complications The phone's complications.
 * @return The mark, or null for Nothing.
 */
export function spotMark(pick: SpotPickValue, complications: readonly Complication[]): MarkKind | null {
  if (pick === SpotPick.Nothing) {
    return null;
  }

  return complicationOf(pick) ? complicationMark(findComplication(complications, complicationOf(pick))) : PICK_MARKS[pick] || 'generic';
}

/** A reading split into its value and its unit, the way the phone joins the two with a space. */
function splitReading(reading: string): { value: string; unit: string } {
  const at = reading.lastIndexOf(' ');

  return at > 0 ? { value: reading.slice(0, at), unit: reading.slice(at + 1) } : { value: reading, unit: '' };
}

/**
 * The value a spot reads before it is fitted, as the watch writes it: in capitals, with its unit after it. A
 * percent or a degree sign joins the number, and any other unit takes a space.
 *
 * @param pick The pick.
 * @param settings The settings as they stand, for the temperature unit.
 * @param complications The phone's complications.
 * @param count How many spots share the row, which decides the word a complication with nothing picked shows.
 * @return The value and its unit.
 */
export function spotReading(pick: SpotPickValue, settings: Settings, complications: readonly Complication[], count: number): { value: string; unit: string } {
  if (!complicationOf(pick)) {
    const sample = PICK_SAMPLES[pick];

    return sample ? sample(settings) : { value: SAMPLE, unit: '' };
  }

  const complication = findComplication(complications, complicationOf(pick));

  // a complication with nothing picked in the Pebble app says so where the word fits, and shows a dash where it
  // does not, as the watch does
  if (complication && !complication.pick) {
    return { value: count < 3 ? 'UNASSIGNED' : '--', unit: '' };
  }

  if (complication && complication.reading) {
    const reading = splitReading(complication.reading.toUpperCase());

    return reading.unit === '%' || reading.unit === '°' ? { value: reading.value + reading.unit, unit: '' } : reading;
  }

  return { value: complication ? SAMPLES[complication.pick ? complication.pick.category : ''] || SAMPLE : SAMPLE, unit: '' };
}

/**
 * How wide a text draws in the larger hand, in the watch's pixels.
 *
 * @param text The text.
 * @return The width.
 */
export function textWidth(text: string): number {
  return [...text].reduce((width, char) => width + (char in WIDTHS ? WIDTHS[char] : /[0-9]/.test(char) ? DIGIT : CAPITAL), 0);
}

/**
 * Fits a spot's text to its room the way the watch does: the larger hand with the unit, the smaller hand with the
 * unit, the smaller hand without it, then cut short with three dots.
 *
 * @param reading The value and its unit.
 * @param room The room for the text, in the watch's pixels.
 * @return The text, and whether it takes the smaller hand.
 */
export function fitSpot(reading: { value: string; unit: string }, room: number): { text: string; small: boolean } {
  const whole = reading.unit ? reading.value + ' ' + reading.unit : reading.value;

  if (textWidth(whole) <= room) {
    return { text: whole, small: false };
  }

  if (textWidth(whole) * SMALL_SCALE <= room) {
    return { text: whole, small: true };
  }

  if (textWidth(reading.value) * SMALL_SCALE <= room) {
    return { text: reading.value, small: true };
  }

  let cut = reading.value;

  while (cut.length > 0 && textWidth(cut + '...') * SMALL_SCALE > room) {
    cut = cut.slice(0, -1);
  }

  return { text: cut.trimEnd() + '...', small: true };
}

/**
 * The row as the watch would draw it.
 *
 * @param spots Each spot's pick.
 * @param platform The watch.
 * @param settings The settings as they stand.
 * @param complications The phone's complications.
 * @return Each spot that shows, with its mark and its fitted text.
 */
export function spotViews(spots: readonly SpotPickValue[], platform: string, settings: Settings, complications: readonly Complication[]): SpotView[] {
  const shown = shownSpots(spots, platform, complications);
  const round = platform === 'gabbro';
  const room = round ? ROUND_ROOM : ROOM[shown.length];

  return shown.map((spot) => {
    const fitted = fitSpot(spotReading(spots[spot], settings, complications, shown.length), room);

    return { spot, mark: round ? null : spotMark(spots[spot], complications), text: fitted.text, small: fitted.small };
  });
}

/**
 * The picks a spot's select offers, each complication named by what the Pebble app has in it, such as
 * "Complication 2 · Phone: Battery Level". The Pebble Round 2 has no heart rate sensor, so its one spot leaves
 * Heart Rate out.
 *
 * @param platform The watch.
 * @param complications The phone's complications, empty when it sent none.
 * @return The choices, in the order the page lists them.
 */
export function spotOptions(platform: string, complications: readonly Complication[]): { label: string; value: SpotPickValue }[] {
  return SPOT_OPTIONS.filter((option) => platform !== 'gabbro' || option.value !== SpotPick.HeartRate).map((option) => {
    const number = complicationOf(option.value);
    const complication = number ? findComplication(complications, number) : undefined;

    return complication ? { ...option, label: option.label + ' · ' + (complication.value || 'Empty') } : option;
  });
}

/**
 * The line under the preview, saying how the watch lays the row out.
 *
 * @param count How many spots show.
 * @param platform The watch.
 * @param clockOnly Whether the Layout is Clock Only, which leaves the row off the Pebble Time 2.
 * @return The line.
 */
export function rowCaption(count: number, platform: string, clockOnly: boolean): string {
  if (platform === 'gabbro') {
    return count > 0 ? 'Carried on the scene, such as the trail sign on Ridgeline.' : 'Nothing to show, so the scene carries no reading.';
  }

  if (clockOnly) {
    return 'Clock Only leaves the row off. Pick another Layout to show it.';
  }

  return ['No row, so the clock keeps its place.', 'One spot, across the row.', 'Two spots, left and right.', 'Three spots.'][count];
}
