/**
 * How both faces fit the words of a reading: the characters their label fonts hold and the mark their numbers
 * group by. The phone fits each reading's name and caption with them, and the settings page draws its panel
 * pictures with the same, so a picture's words match the watch's.
 */

/** The characters the header fonts hold, written like a font's `characterRegex`. */
export const FAMILY_LABEL_CHARS = "[A-Z0-9 /.'+:-]";

/** The mark a number's digits are grouped by, as the family's own panels write them. */
export const FAMILY_DIGIT_GROUP = "'";

/** Both together, as the settings page's panel pictures fit a reading's words. */
export const FAMILY_READING_CHARS = { label: FAMILY_LABEL_CHARS, digitGroup: FAMILY_DIGIT_GROUP };
