/**
 * @file palette_active.c
 * @brief Picking the live palette from the look on show.
 *
 * The rotation is the framework's `rotate_index`, host-tested there. Which look is on show is the
 * role switch's, so this is the thin bit that joins the rotation to the look's palette.
 *
 * @ingroup watchface-sketchbook
 */
#include "theme/palette_active.h"

#include "theme/palette.h"
#include "clock/rotate.h"

/** How many minutes a Shuffle choice holds a palette for. */
static int interval_minutes(uint8_t choice)
{
    switch (choice)
    {
        case SHUFFLE_EVERY_15M: return 15;
        case SHUFFLE_EVERY_30M: return 30;
        case SHUFFLE_HOURLY:    return 60;
        case SHUFFLE_EVERY_3H:  return 180;
        case SHUFFLE_EVERY_6H:  return 360;
        case SHUFFLE_DAILY:     return 1440;
        default:                return 60;
    }
}

uint8_t sketchbook_active_theme(const PalettePick *pick, int year, int yday, int hour, int minute)
{
    if (pick->shuffle)
    {
        return (uint8_t)rotate_index(year, yday, hour, minute, interval_minutes(pick->shuffle_interval), THEME_COUNT);
    }

    return pick->theme;
}
