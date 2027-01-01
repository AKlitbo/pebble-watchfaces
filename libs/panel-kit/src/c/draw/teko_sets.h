/**
 * @file teko_sets.h
 * @brief Which characters each Teko size carries.
 *
 * The big Teko sizes are cut down to the characters a number needs, to keep the face's resources small, so a
 * word such as OPEN only draws in a size up to 34. The rows in grid_helpers.c that a reading picks its size
 * from name these sets, and they have to match the characterRegex of the Teko font each row names in the
 * face's pebble.appinfo.json. teko-sets.spec.ts checks they do, since the two compile apart and a size missing
 * a character draws a box in its place.
 *
 * @ingroup panel_kit_draw
 */
#pragma once

/**
 * @addtogroup panel_kit_draw
 * @{
 */

#define TEKO_SET_DIGITS "0123456789:"                  ///< Teko 80, 88, and 96: a clock and nothing else
#define TEKO_SET_NUMBERS "0123456789:.,'-@"            ///< Teko 64 and 72: what a number is made of
#define TEKO_SET_SPANS TEKO_SET_NUMBERS "APMHhm "      ///< Teko 42, 46, and 54: a number, and a length of time

/** @} */
