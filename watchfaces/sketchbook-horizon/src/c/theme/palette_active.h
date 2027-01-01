/**
 * @file palette_active.h
 * @brief Which palette the face should paint with right now.
 *
 * Each look holds a palette and whether it shuffles. A look that shuffles rotates through every
 * palette on the Shuffle Every cadence, and one that does not keeps its own. Which look is on show by
 * day, at night, and in Quiet Time is the role switch's answer, in look/look.h.
 *
 * This works out the theme index. The face still pairs that index with the daylight when it puts the
 * palette together, so whichever theme is up still shows its own day or night colours.
 *
 * @ingroup watchface-sketchbook
 */
#pragma once
#include <stdbool.h>
#include <stdint.h>

/**
 * @addtogroup watchface-sketchbook
 * @{
 */

/// The Palette Mode setting, in the picker's option order. The settings page writes Fixed or Shuffle for the day
/// look, and Day and Night is a Clay page's save that look.c makes into a Night and a Quiet Time look.
typedef enum
{
    PALETTE_MODE_FIXED = 0,  ///< The one chosen palette, always
    PALETTE_MODE_SHUFFLE,    ///< Rotate through them all on the interval
    PALETTE_MODE_DAYNIGHT,   ///< The day one, with a night and a Quiet Time swap
    PALETTE_MODE_COUNT
} PaletteMode;

/// How often Shuffle moves on, in the picker's option order.
typedef enum
{
    SHUFFLE_EVERY_15M = 0,
    SHUFFLE_EVERY_30M,
    SHUFFLE_HOURLY,
    SHUFFLE_EVERY_3H,
    SHUFFLE_EVERY_6H,
    SHUFFLE_DAILY,
    SHUFFLE_INTERVAL_COUNT
} ShuffleInterval;

/// Everything the pick needs, from the look on show.
typedef struct
{
    uint8_t theme;             ///< The look's palette
    bool shuffle;              ///< True to rotate through every palette instead
    uint8_t shuffle_interval;  ///< A ShuffleInterval
} PalettePick;

/**
 * @brief The theme index to paint with now, from the look on show.
 *
 * The time comes in as the fields a struct tm carries, which Shuffle needs and a fixed palette
 * ignores, so the caller hands them straight from its broken-apart clock.
 *
 * @param pick The palette, whether it shuffles, and how often.
 * @param year Years since 1900, as tm_year.
 * @param yday Days into the year, 0 to 365, as tm_yday.
 * @param hour The hour, 0 to 23, as tm_hour.
 * @param minute The minute, 0 to 59, as tm_min.
 * @return The theme index, which the face still pairs with the daylight in sketchbook_palette_assemble.
 */
uint8_t sketchbook_active_theme(const PalettePick *pick, int year, int yday, int hour, int minute);

/** @} */
