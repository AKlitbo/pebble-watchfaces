/**
 * Specs for the stats row preview's logic.
 *
 * The preview is the one place the wearer sees what a pick does before the watch redraws, so it has to follow the
 * watch: which spots show, the mark each wears, and how a long reading fits. A preview that spreads the row
 * differently, or draws a battery where the watch draws the generic mark, says the wrong thing about the wrist.
 */

import { describe, expect, test } from 'vitest';
import { SPOT_OPTIONS, SpotPick } from '../../models/spots';
import type { Complication } from './spot-row';
import { complicationMark, complicationOf, fitSpot, rowCaption, shownSpots, spotMark, spotOptions, spotReading, spotViews } from './spot-row';

/** A complication as the phone names it, with the pick behind it. */
function complication(number: number, category: string, property: string, value: string, reading?: string): Complication {
  return { number, label: 'Complication ' + number, value, pick: { category, item: category, index: 0, property }, reading };
}

/** A complication with nothing picked in the Pebble app. */
const EMPTY: Complication = { number: 5, label: 'Complication 5', value: '' };

describe('shownSpots', () => {
  /** A spot on Nothing leaves the row, so the two left spread into halves. */
  test('leaves out a spot set to Nothing', () => {
    const result = shownSpots([SpotPick.Temperature, SpotPick.Nothing, SpotPick.Steps], 'emery');

    expect(result).toEqual([0, 2]);
  });

  /** The Pebble Round 2 shows only the first spot, on the scene, however the other two are set. */
  test('shows only the first spot on the Pebble Round 2', () => {
    const result = shownSpots([SpotPick.Temperature, SpotPick.HeartRate, SpotPick.Steps], 'gabbro');

    expect(result).toEqual([0]);
  });

  /** The round watch takes the reading off the scene for a complication with nothing picked, so the preview must too. */
  test('leaves out an empty complication on the Pebble Round 2 only', () => {
    const picks = [SpotPick.Complication5, SpotPick.Nothing, SpotPick.Nothing];

    const result = [shownSpots(picks, 'gabbro', [EMPTY]), shownSpots(picks, 'emery', [EMPTY])];

    expect(result).toEqual([[], [0]]);
  });
});

describe('complicationMark', () => {
  /** The watch draws the battery for anything from the phone, the thermometer for a weather temperature, and its category's mark for the rest. */
  test.each([
    [complication(1, 'phone', 'battery_level', 'Phone: Battery Level'), 'battery'],
    [complication(2, 'weather', 'temperature', 'Weather: Temperature'), 'thermometer'],
    [complication(3, 'weather', 'condition_code', 'Weather: Condition Code'), 'weather'],
    [complication(4, 'calendar', 'starts_at', 'Calendar: Starts At'), 'calendar'],
    [complication(3, 'phone', 'signal', 'Phone: Signal'), 'battery'],
    [complication(1, 'music', 'title', 'Music: Title'), 'music'],
    [complication(5, 'finance', 'price', 'Finance: Price'), 'finance'],
    [complication(2, 'home', 'humidity', 'Home: Humidity'), 'weather'],
    [EMPTY, 'generic'],
    [undefined, 'generic'],
  ])('marks %o with the %s', (entry, mark) => {
    const result = complicationMark(entry);

    expect(result).toBe(mark);
  });
});

describe('spotReading', () => {
  /** A percent joins its number, as the watch draws it, where a letter unit takes a space. */
  test.each([
    ['74 %', { value: '74%', unit: '' }],
    ['21 c', { value: '21', unit: 'C' }],
  ])('reads the live reading %s as the watch writes it', (reading, expected) => {
    const result = spotReading(SpotPick.Complication1, {}, [complication(1, 'phone', 'battery_level', 'Phone: Battery Level', reading)], 3);

    expect(result).toEqual(expected);
  });

  /** A complication with nothing picked says so where the word fits and shows a dash in a row of three. */
  test.each([
    [2, 'UNASSIGNED'],
    [3, '--'],
  ])('shows an empty complication in a row of %s as %s', (count, value) => {
    const result = spotReading(SpotPick.Complication5, {}, [EMPTY], count).value;

    expect(result).toBe(value);
  });

  /** The temperature follows the unit the wearer picked, as the watch's does. */
  test('writes the temperature in the picked unit', () => {
    const result = spotReading(SpotPick.Temperature, { WEATHER_TEMPERATURE_UNIT: '1' }, [], 3);

    expect(result).toEqual({ value: '70F', unit: '' });
  });
});

describe('fitSpot', () => {
  /** A short reading fits whole in the larger hand. */
  test('keeps a short reading whole', () => {
    const result = fitSpot({ value: '74%', unit: '' }, 45);

    expect(result).toEqual({ text: '74%', small: false });
  });

  /** A reading that only fits without its unit drops it, in the smaller hand, as the watch does. */
  test('drops the unit before cutting', () => {
    const result = fitSpot({ value: '1024', unit: 'HPA' }, 45);

    expect(result).toEqual({ text: '1024', small: true });
  });

  /** A reading too long either way is cut with three dots, never the ellipsis character the watch's font lacks. */
  test('cuts a long reading with three dots', () => {
    const result = fitSpot({ value: 'GARAGE DOOR OPEN', unit: '' }, 74);

    expect(result.text.endsWith('...')).toBe(true);
    expect(result.text.length).toBeLessThan('GARAGE DOOR OPEN'.length);
  });
});

describe('spotViews', () => {
  /** The Pebble Round 2's scene carries the value alone, with no mark. */
  test('draws no mark on the Pebble Round 2', () => {
    const result = spotViews([SpotPick.Temperature, SpotPick.Nothing, SpotPick.Nothing], 'gabbro', {}, []);

    expect(result).toEqual([{ spot: 0, mark: null, text: '21C', small: false }]);
  });
});

describe('spotOptions', () => {
  /** Each complication reads as what the Pebble app has in it, so the wearer knows which one to pick. */
  test('names each complication by its pick', () => {
    const result = spotOptions('emery', [complication(2, 'phone', 'battery_level', 'Phone: Battery Level'), EMPTY]).map((option) => option.label);

    expect(result.slice(6, 11)).toEqual(['Complication 1', 'Complication 2 · Phone: Battery Level', 'Complication 3', 'Complication 4', 'Complication 5 · Empty']);
  });

  /** The Pebble Round 2 has no heart rate sensor, so its spot is never offered Heart Rate. */
  test('leaves Heart Rate out on the Pebble Round 2', () => {
    const result = spotOptions('gabbro', []).map((option) => option.value);

    expect(result).not.toContain(SpotPick.HeartRate);
  });
});

describe('rowCaption', () => {
  /** Clock Only leaves the row off the Pebble Time 2 whatever the spots say, so the line says why the row is grey. */
  test('says Clock Only leaves the row off', () => {
    const result = rowCaption(3, 'emery', true);

    expect(result).toBe('Clock Only leaves the row off. Pick another Layout to show it.');
  });
});

/** Every pick but Nothing and the complications, which the preview writes from its own samples. */
const READOUTS = SPOT_OPTIONS.map((option) => option.value).filter((pick) => pick !== SpotPick.Nothing && !complicationOf(pick));

describe('the readout picks', () => {
  /** A pick the preview draws the generic mark for looks like a complication the watch has no icon for. */
  test('give every readout a mark of its own', () => {
    const result = READOUTS.filter((pick) => spotMark(pick, []) === 'generic');

    expect(result).toEqual([]);
  });

  /** Each readout is written to fit a row of three whole, so the preview never shows a readout cut short by default. */
  test.each([
    ['Celsius and km/h', { WEATHER_TEMPERATURE_UNIT: '0', WEATHER_WIND_UNIT: '0' }],
    ['Fahrenheit and m/s', { WEATHER_TEMPERATURE_UNIT: '1', WEATHER_WIND_UNIT: '3' }],
  ])('fit every readout in a row of three in %s', (_units, settings) => {
    const result = READOUTS.filter((pick) => fitSpot(spotReading(pick, settings, [], 3), 45).text.endsWith('...'));

    expect(result).toEqual([]);
  });

  /** The wind follows the unit the wearer picked in Weather, as the watch's does. */
  test('writes the wind in the picked unit', () => {
    const result = spotReading(SpotPick.Wind, { WEATHER_WIND_UNIT: '1' }, [], 3);

    expect(result).toEqual({ value: '7', unit: 'MPH' });
  });
});
