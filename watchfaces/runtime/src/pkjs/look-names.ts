/**
 * The names Runtime gives its desktops, their themes, and what a slot can show. The phone's list of settings
 * maps these into its options and the settings app draws them, so both read the one table.
 *
 * Every number is the watch's own, so these are never renumbered.
 */

/** A group of readings, one chip on the readout sheet and one group in the slot's options. */
export type ReadoutGroup = 'Weather' | 'Health' | 'Clock';

/** One pick a slot takes. */
export interface Readout {
  /** The watch's `ReadoutId`. */
  id: number;
  name: string;
  /** A short form of the name for a narrow button, such as Temp, which Swap With's three columns fit. */
  short: string;
  /** Its group, or null for Default and Nothing, which put a slot back rather than pick a reading. */
  group: ReadoutGroup | null;
}

/** Every pick a slot takes, in the order the lists show them. */
export const READOUTS: readonly Readout[] = [
  { id: 0, name: 'Default', short: 'Default', group: null },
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
  { id: 21, name: 'Nothing', short: 'Nothing', group: null },
];

/** Each desktop's name, by its number. */
export const DESKTOP_NAMES: readonly string[] = [
  'VSCode IDE',
  'Desktop 95',
  'Desktop 2000',
  'DOS Norton Commander',
  'DOS Turbo C++ IDE',
  'NetBeans IDE',
];

/** Each VS Code theme's name, by its number. */
export const THEME_NAMES: readonly string[] = ['Dark', 'Light', 'Terminal', 'Cyberpunk', "Synthwave '84", 'Mono', 'Amber'];

/** Each Environment Theme's name, by its number. */
export const DESKTOP_THEME_NAMES: readonly string[] = ['Classic', 'Terminal', 'Dark', 'Amber'];

/** The Environment Themes in the order the lists show them, Dark before Terminal, while the numbers stay the watch's. */
export const DESKTOP_THEME_ORDER: readonly number[] = [0, 2, 1, 3];
