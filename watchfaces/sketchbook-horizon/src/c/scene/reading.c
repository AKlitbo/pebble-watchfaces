/**
 * @file reading.c
 * @brief Writes out the reading a round scene's holder carries, fitted to the holder's room, and
 * measures it.
 *
 * @ingroup watchface-sketchbook
 */
#include "scene/reading.h"

#include "draw/letter.h"
#include "settings_schema.h"
#include "stats/spot_readout.h"

/**
 * @addtogroup watchface-sketchbook
 * @{
 */

/** @brief Whether a text letters within the room a holder has, which the context carries in pixels. */
static bool letter_fits(const char *text, const void *context)
{
    return letter_width(text) <= *(const int *)context;
}

bool reading_spot(char *out, size_t n, int max_width, int *width)
{
    char value[SPOT_TEXT_LEN];
    const char *unit;
    // the holder shows the one spot, in the short form a narrow spot takes
    if (!spot_value(sketchbook_spot_pick(0), spot_tight(1, true), value, sizeof(value), &unit))
    {
        return false;
    }

    spot_fit_value(value, unit, letter_fits, &max_width, out, n);
    *width = letter_width(out);
    return true;
}

/** @} */
