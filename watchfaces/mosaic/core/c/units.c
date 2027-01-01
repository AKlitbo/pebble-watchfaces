/**
 * @file units.c
 * @brief Reads the clock format and unit settings. See units.h.
 *
 * @ingroup family-mosaic
 */
#include "mosaic/units.h"

#include "system/settings/setting_values.h"
#include "system/settings/settings.h"
#include "units/wind.h"

#include <stdio.h>

bool mosaic_clock_is_24h(void)
{
    switch (settings_u8(SETTING_TIME_FORMAT))
    {
        case TIME_FORMAT_24H:
            return true;

        case TIME_FORMAT_12H:
        case TIME_FORMAT_12H_NO_LEAD:
            return false;

        default:
            return clock_is_24h_style();
    }
}

const char *mosaic_format_clock(char *out, size_t n, int hour24, int minute)
{
    // keep the numbers in range so the formatted string can never overrun
    if (hour24 < 0 || hour24 > 23)
    {
        hour24 = 0;
    }
    if (minute < 0 || minute > 59)
    {
        minute = 0;
    }

    if (mosaic_clock_is_24h())
    {
        snprintf(out, n, "%02d:%02d", hour24, minute);
        return NULL;
    }

    // 0 and 12 both read as 12
    int h12 = hour24 % 12 == 0 ? 12 : hour24 % 12;
    bool lead = settings_u8(SETTING_TIME_FORMAT) != TIME_FORMAT_12H_NO_LEAD;
    snprintf(out, n, lead ? "%02d:%02d" : "%d:%02d", h12, minute);
    return hour24 < 12 ? "AM" : "PM";
}

int mosaic_date_field_at(char field)
{
    // looked for by hand, since the firmware does not export strstr and linking it costs over 1 KB
    const char *format = settings_str(SETTING_DATE_FORMAT);
    for (int at = 0; format[at]; at++)
    {
        if (format[at] == '%' && format[at + 1] == field)
        {
            return at;
        }
    }
    return -1;
}

bool mosaic_distance_in_miles(void)
{
    return settings_u8(SETTING_DISTANCE_UNIT) == DISTANCE_UNIT_MILES;
}

int mosaic_wind_value(int kmh)
{
    // the stored setting byte lines up with WindUnit (0 km/h, 1 mph, 2 kts, 3 m/s)
    return wind_from_kmh(kmh, (WindUnit)settings_u8(SETTING_WIND_UNIT));
}

const char *mosaic_wind_unit_label(void)
{
    return wind_unit_label((WindUnit)settings_u8(SETTING_WIND_UNIT));
}

const char *mosaic_temp_unit_label(void)
{
    return settings_u8(SETTING_TEMPERATURE_UNIT) ? "°F" : "°C";
}
