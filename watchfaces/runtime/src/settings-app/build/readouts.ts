/**
 * What a slot can show, as the Build page names and groups it.
 *
 * Each id is the watch's `ReadoutId`, so these are never renumbered. The groups are the Clay dropdown's, and
 * they give the readout sheet its chips. Default and Nothing belong to no group, since they put a slot back
 * rather than pick a reading.
 */

import { READOUT_COUNT, READOUT_DEFAULT } from '../model/look';

/** The slot pick that leaves the slot blank. */
export const READOUT_NOTHING = 21;

/** A group of readings, one chip on the readout sheet. */
export type ReadoutGroup = 'Weather' | 'Health' | 'Clock';

/** The groups in the order their chips show. */
export const READOUT_GROUPS: readonly ReadoutGroup[] = ['Weather', 'Health', 'Clock'];

/** One readout the sheet offers. */
export interface Readout {
  /** The watch's `ReadoutId`. */
  id: number;
  name: string;
  /** A short form of the name for a narrow button, such as Temp, which Swap With's three columns fit. */
  short: string;
  /** Its chip, or null for Default and Nothing. */
  group: ReadoutGroup | null;
}

/** Every pick a slot takes, in the order the Clay dropdown lists them, with the one table of short names. */
export const READOUTS: readonly Readout[] = [
  { id: READOUT_DEFAULT, name: 'Default', short: 'Default', group: null },
  { id: 1, name: 'Weather', short: 'Weather', group: 'Weather' },
  { id: 2, name: 'Temperature', short: 'Temp', group: 'Weather' },
  { id: 5, name: 'High and Low', short: 'Hi/Lo', group: 'Weather' },
  { id: 6, name: 'Feels Like', short: 'Feels', group: 'Weather' },
  { id: 7, name: 'Humidity', short: 'Humid', group: 'Weather' },
  { id: 8, name: 'Wind', short: 'Wind', group: 'Weather' },
  { id: 9, name: 'UV Index', short: 'UV', group: 'Weather' },
  { id: 10, name: 'Rain Chance', short: 'Rain', group: 'Weather' },
  { id: 11, name: 'Pressure', short: 'Press', group: 'Weather' },
  { id: 12, name: 'Dew Point', short: 'Dew', group: 'Weather' },
  { id: 13, name: 'Sunrise', short: 'Sunrise', group: 'Weather' },
  { id: 14, name: 'Sunset', short: 'Sunset', group: 'Weather' },
  { id: 3, name: 'Heart Rate', short: 'Heart', group: 'Health' },
  { id: 4, name: 'Steps', short: 'Steps', group: 'Health' },
  { id: 22, name: 'Distance (Kilometres)', short: 'Dist km', group: 'Health' },
  { id: 23, name: 'Distance (Miles)', short: 'Dist mi', group: 'Health' },
  { id: 15, name: 'Sleep', short: 'Sleep', group: 'Health' },
  { id: 16, name: 'Calories', short: 'Cal', group: 'Health' },
  { id: 17, name: 'Active Time', short: 'Active', group: 'Health' },
  { id: 18, name: 'Next Alarm', short: 'Alarm', group: 'Clock' },
  { id: 19, name: 'Week Number', short: 'Week', group: 'Clock' },
  { id: 20, name: 'Day of Year', short: 'Day', group: 'Clock' },
  { id: READOUT_NOTHING, name: 'Nothing', short: 'Nothing', group: null },
];

/**
 * One readout by its id.
 *
 * @param id The watch's `ReadoutId`.
 * @return The readout, or undefined for an id past the list.
 */
export function readoutOf(id: number): Readout | undefined {
  return id >= 0 && id < READOUT_COUNT ? READOUTS.find((readout) => readout.id === id) : undefined;
}

/**
 * The readouts one group holds, in their list order.
 *
 * @param group The group.
 * @return The readouts.
 */
export function readoutsIn(group: ReadoutGroup): Readout[] {
  return READOUTS.filter((readout) => readout.group === group);
}

/**
 * Every reading a slot can show, Default and Nothing left out, in their list order.
 *
 * @return The readouts.
 */
export function everyReading(): Readout[] {
  return READOUTS.filter((readout) => readout.group !== null);
}
