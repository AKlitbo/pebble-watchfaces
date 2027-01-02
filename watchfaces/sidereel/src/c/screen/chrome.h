/**
 * @file chrome.h
 * @brief The face's own colours, outside the panels.
 *
 * The panels take theirs from panel-kit/look/theme.h. Everything sidereel draws itself (the reel, the
 * pointer, the day track) uses Chrome, which comes from the reel style and the theme together. Under
 * Signature the style names every colour, and the panels take theirs from here as well. Four settings of
 * their own can paint the reel and the pointer over whichever theme is running.
 *
 * @ingroup watchface-sidereel
 */
#pragma once
#include <pebble.h>

#include "panel-kit/look/theme.h"

/**
 * @addtogroup watchface-sidereel
 * @{
 */

/** @brief The colours the face itself paints with, outside the panels. */
typedef struct
{
    GColor background;   ///< the left field, and the dark end of the day track
    GColor panel;        ///< the reel panel and the strip beside it
    GColor reel_ink;     ///< the minute digits, on the panel
    GColor dim;          ///< a faint mark on the panel, such as a grid
    GColor highlight;    ///< the band behind the centred minute
    GColor highlight_ink; ///< the centred minute, on that band
    GColor pointer;      ///< the pennant fill
    GColor pointer_ink;  ///< the hour digits, on the pennant
    GColor trim;         ///< the detail on the pennant, such as its rivets or its outline
    GColor accent;       ///< the one mark that stands out, such as a needle
    GColor accent2;      ///< a second one behind it, such as a shadow
    GColor line;         ///< the strip's own marks, such as its ticks
    GColor band_day;     ///< the stretch of the day track the sun is up for
    GColor band_night;   ///< the rest of it
    GColor band_now;     ///< the marker riding it at the current time
    GColor status_ink;   ///< the health and battery panels, under Signature alone
    GColor time_ink;     ///< the clock and date panels, under Signature alone
    GColor weather_ink;  ///< the weather and sun panels, under Signature alone
} Chrome;

/**
 * @brief Re-pull the live theme from settings.
 *
 * Call at setup and again whenever a settings message lands, before the rebuild.
 */
void theme_refresh(void);

/**
 * @brief The live face colours.
 *
 * @return The chrome for the running style and theme, never NULL.
 */
const Chrome *theme_chrome(void);

/** @} */
