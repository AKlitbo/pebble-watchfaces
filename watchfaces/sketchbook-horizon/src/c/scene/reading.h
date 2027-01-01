/**
 * @file reading.h
 * @brief The reading a round scene carries on a holder of its own, a sign or a buoy or a sail.
 *
 * The round screen shows the first stats spot, whatever it picks, on the scene rather than under
 * the clock. Every round scene but Shoreline sizes its holder to the reading, up to a width the scene
 * has room for, and letters it with draw/letter.h. Shoreline's pennant keeps its width for a short
 * reading and grows for a long one, and it measures and letters the reading on its own.
 *
 * @ingroup watchface-sketchbook
 */
#pragma once
#include <pebble.h>

#include "stats/spot_readout.h"

/**
 * @addtogroup watchface-sketchbook
 * @{
 */

/// the room a holder's text takes, the same as a stats spot's
#define READING_TEXT_LEN SPOT_TEXT_LEN

/**
 * @brief Write out the first spot's reading for a holder, fitted to its room, and say how wide it
 * letters.
 *
 * The reading keeps its unit while both fit, then drops the unit, then is cut short and ends in
 * "...". With Nothing picked or nothing to show this returns false and leaves width alone, and the
 * scene leaves its holder off rather than lettering it "--".
 *
 * @param out Where the reading's text goes.
 * @param n How big out is.
 * @param max_width The widest the text may letter, in pixels.
 * @param width Where its lettered width goes.
 * @return True when there is a reading to show.
 */
bool reading_spot(char *out, size_t n, int max_width, int *width);

/** @} */
