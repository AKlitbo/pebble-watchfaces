/**
 * @file chrome.h
 * @brief The face's own colours, outside the panels.
 *
 * The panels take theirs from panel-kit/look/theme.h. Everything sidereel draws itself (the reel, the
 * pointer, the day track) uses Chrome, which is picked per theme rather than per setting: a theme
 * names the whole look, so a red pointer and a colourful panel row belong to the same choice. The
 * reel and pointer colours are the exception: four settings of their own can paint over whichever
 * theme is running.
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
    GColor panel;        ///< the reel panel and the perforated strip
    GColor reel_ink;     ///< the minute digits, on the panel
    GColor highlight;    ///< the band behind the centred minute
    GColor pointer;      ///< the pennant fill
    GColor pointer_ink;  ///< the hour digits, on the pennant
    GColor band_day;     ///< the stretch of the day track the sun is up for
    GColor band_night;   ///< the rest of it
    GColor band_now;     ///< the marker riding it at the current time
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
 * @return The chrome for the current theme, never NULL.
 */
const Chrome *theme_chrome(void);

/** @} */
