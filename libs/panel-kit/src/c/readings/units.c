/**
 * @file units.c
 * @brief Reads the clock format and unit settings. See units.h.
 *
 * @ingroup lib-panel-kit
 */
#include "panel-kit/readings/units.h"

#include "system/settings/setting_values.h"
#include "system/settings/settings.h"
#include "ui/readouts.h"
#include "units/wind.h"

bool panel_kit_clock_is_24h(void)
{
    return readout_clock_style() == CLOCK_STYLE_24H;
}

const char *panel_kit_format_clock(char *out, size_t n, int hour24, int minute)
{
    return clock_format_hm(out, n, hour24, minute, readout_clock_style());
}

// where a field is in the wearer's date format, or -1 when the format leaves it out
static int date_field_at(char field)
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

bool panel_kit_date_day_first(void)
{
    int day = date_field_at('d');
    int month = date_field_at('b');
    month = month >= 0 ? month : date_field_at('m');
    return day >= 0 && day < month;
}

bool panel_kit_distance_in_miles(void)
{
    return settings_u8(SETTING_DISTANCE_UNIT) == DISTANCE_UNIT_MILES;
}

int panel_kit_wind_value(int kmh)
{
    // the stored setting byte lines up with WindUnit (0 km/h, 1 mph, 2 kts, 3 m/s)
    return wind_from_kmh(kmh, (WindUnit)settings_u8(SETTING_WIND_UNIT));
}

const char *panel_kit_wind_unit_label(void)
{
    return wind_unit_label((WindUnit)settings_u8(SETTING_WIND_UNIT));
}

const char *panel_kit_temp_unit_label(void)
{
    return settings_u8(SETTING_TEMPERATURE_UNIT) ? "°F" : "°C";
}
