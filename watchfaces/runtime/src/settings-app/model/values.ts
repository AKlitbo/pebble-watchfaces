/**
 * Reads Runtime's keys out of the settings the phone keeps, the way the watch stores them.
 *
 * The Clay page keeps a select as its text, such as "2". An older save can hold it wrapped as `{ value }`, as a
 * number or as text, and Clay's own page opens those blank. A pick past the end of its list never reached the
 * watch as itself, since the watch stores its default for a choice it does not offer. So each reader here
 * takes every one of those forms and answers with what the watch holds, which is what the page shows.
 */

import { unwrap } from '../../../paf/plugins/settings/app/store/values';

/**
 * A choice key as the watch stores it: a whole number from 0 up to the count, or the default.
 *
 * The watch stores the default for a number it does not offer, negative ones included. A switch goes out as
 * 1 or 0, so it reads as that number. The watch reads text as plain digits alone, so text with a sign, a
 * space, or anything else keeps whatever the watch held before. The phone cannot know that, so it reads as
 * the default too.
 *
 * @param values The settings the phone keeps.
 * @param key The key.
 * @param count How many choices the watch takes, so the highest is one less.
 * @param fallback The watch's default for the key.
 * @return The choice.
 */
export function readChoice(values: Record<string, unknown>, key: string, count: number, fallback: number): number {
  const value = unwrap(values[key]);
  let number = NaN;

  if (typeof value === 'boolean') {
    number = value ? 1 : 0;
  } else if (typeof value === 'number') {
    number = value;
  } else if (typeof value === 'string' && /^[0-9]+$/.test(value)) {
    number = parseInt(value, 10);
  }

  return Number.isInteger(number) && number >= 0 && number < count ? number : fallback;
}

/**
 * A text key as the phone keeps it, or the fallback for one it has nothing for.
 *
 * @param values The settings the phone keeps.
 * @param key The key.
 * @param fallback What a key never saved reads as.
 * @return The text.
 */
export function readText(values: Record<string, unknown>, key: string, fallback: string): string {
  const value = unwrap(values[key]);

  return value === undefined ? fallback : String(value);
}
