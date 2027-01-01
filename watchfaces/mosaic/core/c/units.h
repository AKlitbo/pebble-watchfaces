/**
 * @file units.h
 * @brief How the wearer wants a clock time, a distance, the wind, and a temperature written. Every panel asks
 * here, so no two of them can disagree.
 *
 * The answers come from the framework's own settings, which both faces carry under the same ids.
 *
 * @ingroup family-mosaic
 */
#pragma once
#include <pebble.h>

/**
 * @addtogroup family-mosaic
 * @{
 */

/**
 * @brief Whether the clock reads as 24 hour. System Default follows the watch's own setting.
 *
 * @return True for a 24 hour clock, false for a 12 hour one.
 */
bool mosaic_clock_is_24h(void);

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
const char *mosaic_format_clock(char *out, size_t n, int hour24, int minute);

/**
 * @brief Where a field is in the wearer's date format, so a panel that writes the date its own way can keep the
 * day and the month the same way round.
 *
 * @param field The field's strftime letter, such as 'd' for the day.
 * @return How far into the format it is, or -1 when the format leaves it out.
 */
int mosaic_date_field_at(char field);

/**
 * @brief Whether distances read in miles.
 *
 * @return True for miles, false for kilometres.
 */
bool mosaic_distance_in_miles(void);

/**
 * @brief Turns a km/h wind speed into whatever unit the user picked.
 *
 * @param kmh The wind speed in km/h.
 * @return The same speed in the chosen unit.
 */
int mosaic_wind_value(int kmh);

/**
 * @brief The short label for the user's chosen wind unit.
 *
 * @return One of "KM/H" "MPH" "KTS" or "M/S".
 */
const char *mosaic_wind_unit_label(void);

/**
 * @brief The label that goes after a temperature.
 *
 * @return "°C" or "°F".
 */
const char *mosaic_temp_unit_label(void);

/**
 * @brief The wearer's second time zone, which each face keeps in a field of its own. zone_setting.h reads it.
 *
 * @return The setting as the phone sends it, "offset,name", or an empty string with none picked. Never NULL.
 */
const char *mosaic_time_zone(void);

/** @} */
