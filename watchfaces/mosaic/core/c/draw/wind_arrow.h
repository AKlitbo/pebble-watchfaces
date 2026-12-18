/**
 * @file wind_arrow.h
 * @brief The ways a panel can show the wind's direction, and which of the sixteen arrows to draw for
 * one. It is sums on a string with no watch behind it, so its spec runs on any computer.
 * @ingroup mosaic_draw
 */
#pragma once
#include <stdbool.h>

/**
 * @addtogroup mosaic_draw
 * @{
 */

/** @brief How a panel shows where the wind is. The numbers are the settings page's choices, so add to the end. */
typedef enum
{
    WIND_SHOW_FROM = 0, ///< an arrow pointing where the wind comes from
    WIND_SHOW_GOING,    ///< an arrow pointing where it is going
    WIND_SHOW_LETTERS,  ///< the compass letters it comes from, such as NW
    WIND_SHOW_COUNT
} WindShow;

/** @brief How many ways the arrow can point, a sixteenth of a turn apart. */
#define WIND_ARROW_POINTS 16

/**
 * @brief The way the wind arrow points for a direction the phone sent.
 *
 * @param dir The compass direction the wind comes from, such as "N" or "WSW".
 * @param going True to point where the wind is going, false to point where it comes from.
 * @return Sixteenths of a turn clockwise from straight up, or -1 when there is no direction.
 */
int wind_arrow_point(const char *dir, bool going);

/** @} */
