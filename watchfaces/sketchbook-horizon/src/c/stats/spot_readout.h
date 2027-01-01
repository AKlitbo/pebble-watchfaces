/**
 * @file spot_readout.h
 * @brief A stats spot's reading, read from its store and written as text.
 *
 * The Pebble Time 2 writes a spot into its slot on the row, fitted to the slot's fonts, and the
 * Pebble Round 2 letters its one spot on a holder in the scene. Both read the value here, so a pick
 * reads the same on either. The choices that need nothing from the SDK are in stats/spots.h.
 *
 * @ingroup watchface-sketchbook
 */
#pragma once
#include <pebble.h>

#include "stats/spots.h"
#include "ui/zone.h"

/**
 * @addtogroup watchface-sketchbook
 * @{
 */

/// the room a spot's text takes: a reading's 16 byte value, a space, and its 10 byte unit
#define SPOT_TEXT_LEN 28

/**
 * @brief The row the settings ask for now, with the heart rate sensor as it is now.
 *
 * @param[out] out The row.
 */
void spots_row_now(SpotRow *out);

/**
 * @brief Writes what a pick reads, when it has something to show.
 *
 * A temperature, a heart rate, or steps with no reading yet, and a complication that shows a dash,
 * have nothing. A distance has nothing until the steps have a reading, since the distance reads 0
 * rather than nothing on a watch with Health off. The framework's readouts, from Conditions on, have
 * nothing when they write their "--", and otherwise come out in capitals with their unit in the value.
 *
 * @param pick What the spot reads.
 * @param tight True for the short form a narrow spot takes, from spot_tight.
 * @param[out] out Where the value goes.
 * @param n The size of @p out.
 * @param[out] unit Set to the unit to go beside the value, or NULL for none.
 * @return True when there is something to show.
 */
bool spot_value(SpotPick pick, bool tight, char *out, size_t n, const char **unit);

/**
 * @brief The mark a spot draws for what it reads, a complication's read from its slot now.
 *
 * @param pick What the spot reads.
 * @return The mark.
 */
SpotIcon spot_mark(SpotPick pick);

#if !defined(PBL_ROUND)
/**
 * @brief Writes a spot's text for its slot on the row.
 *
 * The row's own readings write as the row always has, with "--" for no reading. Any other value is
 * fitted to the slot at either of its fonts and cut with "..." where it still runs over. A complication
 * with nothing to show writes why, such as WAITING, where the words fit, and "--" where they do not.
 *
 * @param pick What the spot reads.
 * @param tight True for the short form a narrow spot takes, from spot_tight.
 * @param zone The spot's slot.
 * @param[out] out Where the text goes.
 * @param n The size of @p out.
 */
void spot_write(SpotPick pick, bool tight, const Zone *zone, char *out, size_t n);

/**
 * @brief The icon resource for a mark.
 *
 * @param icon The mark.
 * @return Its resource id.
 */
uint32_t spot_mark_resource(SpotIcon icon);
#endif

/** @} */
