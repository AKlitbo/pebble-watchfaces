/**
 * @file units.h
 * @brief How the wearer wants a clock time, a distance, the wind, and a temperature written. Every panel asks
 * here, so no two of them can disagree.
 *
 * The answers come from the framework's own settings, which both faces carry under the same ids.
 *
 * @ingroup lib-panel-kit
 */
#pragma once
#include <pebble.h>

/**
 * @addtogroup lib-panel-kit
 * @{
 */

/**
 * @brief Whether the clock reads as 24 hour. System Default follows the watch's own setting.
 *
 * @return True for a 24 hour clock, false for a 12 hour one.
 */
bool panel_kit_clock_is_24h(void);

/**
 * @brief Writes a clock time in whatever 12 or 24 hour style the user picked.
 *
 * 12 hour comes with or without a leading zero, and 24 hour is always two digits.
 *
 * @param out The buffer to write into.
 * @param n The size of the buffer.
 * @param hour24 The hour from 0 to 23.
 * @param minute The minute from 0 to 59.
 * @return "AM" or "PM" to go after a 12 hour time, or NULL for a 24 hour one.
 */
const char *panel_kit_format_clock(char *out, size_t n, int hour24, int minute);

/**
 * @brief Whether the wearer's date format puts the day ahead of the month, as a name or a number, so a panel that
 * writes the date its own way can keep them the same way round.
 *
 * @return True when the day comes first, false when it does not or the format leaves either out.
 */
bool panel_kit_date_day_first(void);

/**
 * @brief Whether distances read in miles.
 *
 * @return True for miles, false for kilometres.
 */
bool panel_kit_distance_in_miles(void);

/**
 * @brief Turns a km/h wind speed into whatever unit the user picked.
 *
 * @param kmh The wind speed in km/h.
 * @return The same speed in the chosen unit.
 */
int panel_kit_wind_value(int kmh);

/**
 * @brief The short label for the user's chosen wind unit.
 *
 * @return One of "KM/H" "MPH" "KTS" or "M/S".
 */
const char *panel_kit_wind_unit_label(void);

/**
 * @brief The label that goes after a temperature.
 *
 * @return "°C" or "°F".
 */
const char *panel_kit_temp_unit_label(void);

/**
 * @brief The wearer's second time zone, which each face keeps in a field of its own. zone_setting.h reads it.
 *
 * @return The setting as the phone sends it, "offset,name", or an empty string with none picked. Never NULL.
 */
const char *panel_kit_time_zone(void);

/** @} */
