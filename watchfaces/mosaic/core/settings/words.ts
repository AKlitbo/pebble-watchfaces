/**
 * Wording the settings app's messages share.
 */

/**
 * Names as they read in a sentence, such as "Heart Rate, HRV, and Night HRV".
 *
 * @param names The names, in the order they are said.
 * @return The names joined up, or empty text for none.
 */
export function joinNames(names: string[]): string {
  return names.length <= 2 ? names.join(' and ') : names.slice(0, -1).join(', ') + ', and ' + names[names.length - 1];
}
