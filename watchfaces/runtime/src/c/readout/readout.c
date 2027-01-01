/**
 * @file readout.c
 * @brief The readouts' names and glyphs in one table, and how each one's value is written.
 *
 * @ingroup watchface-vscode
 */
#include "readout/readout.h"

#include "clock/date.h"
#include "clock/duration.h"
#include "io/stores/health_store.h"
#include "io/stores/system_store.h"
#include "io/stores/time_store.h"
#include "io/stores/weather_store.h"
#include "system/settings/settings.h"
#include "system/units/units.h"
#include "ui/readouts.h"
#include "ui/weather/icons.h"
#include "units/wind.h"

/**
 * @addtogroup watchface-vscode
 * @{
 */

/** @brief One readout's names, glyph, and kind. */
typedef struct
{
    const char *code;
    const char *title;
    const char *word;
    const char *variable;
    uint32_t    glyph;  ///< 0 for the conditions, whose glyph follows the weather, and for an empty slot
    ReadoutKind kind;
} ReadoutInfo;

// Default is swapped for the desktop's own pick before it gets here, so its row is as empty as Empty's
static const ReadoutInfo s_info[READOUT_COUNT] = {
    [READOUT_DEFAULT]     = {"", "", "", "", 0, READOUT_KIND_OTHER},
    [READOUT_CONDITIONS]  = {"SKY", "Weather", "sky", "sky:", 0, READOUT_KIND_WEATHER},
    [READOUT_TEMPERATURE] = {"TMP", "Temperature", "temp", "temp:", RESOURCE_ID_ICON_READOUT_TEMP, READOUT_KIND_WEATHER},
    [READOUT_HEART]       = {"HR", "Heart Rate", "heart", "hr:", RESOURCE_ID_ICON_READOUT_HEART, READOUT_KIND_HEART},
    [READOUT_STEPS]       = {"STP", "Steps", "steps", "step:", RESOURCE_ID_ICON_READOUT_STEPS, READOUT_KIND_OTHER},
    [READOUT_HIGH_LOW]    = {"H/L", "High / Low", "hi/lo", "h/l:", RESOURCE_ID_ICON_READOUT_HIGH_LOW, READOUT_KIND_WEATHER},
    [READOUT_FEELS_LIKE]  = {"FLS", "Feels Like", "feels", "feel:", RESOURCE_ID_ICON_READOUT_TEMP, READOUT_KIND_WEATHER},
    [READOUT_HUMIDITY]    = {"HUM", "Humidity", "humid", "hum:", RESOURCE_ID_ICON_READOUT_HUMIDITY, READOUT_KIND_WEATHER},
    [READOUT_WIND]        = {"WND", "Wind", "wind", "wind:", RESOURCE_ID_ICON_READOUT_WIND, READOUT_KIND_WEATHER},
    [READOUT_UV]          = {"UV", "UV Index", "uv", "uv:", RESOURCE_ID_ICON_READOUT_UV, READOUT_KIND_WEATHER},
    [READOUT_RAIN_CHANCE] = {"RN", "Rain Chance", "rain", "rain:", RESOURCE_ID_ICON_READOUT_RAIN, READOUT_KIND_WEATHER},
    [READOUT_PRESSURE]    = {"PRS", "Pressure", "press", "hpa:", RESOURCE_ID_ICON_READOUT_PRESSURE, READOUT_KIND_WEATHER},
    [READOUT_DEW_POINT]   = {"DEW", "Dew Point", "dew", "dew:", RESOURCE_ID_ICON_READOUT_HUMIDITY, READOUT_KIND_WEATHER},
    [READOUT_SUNRISE]     = {"RIS", "Sunrise", "sunrise", "rise:", RESOURCE_ID_ICON_READOUT_SUNRISE, READOUT_KIND_WEATHER},
    [READOUT_SUNSET]      = {"SET", "Sunset", "sunset", "set:", RESOURCE_ID_ICON_READOUT_SUNSET, READOUT_KIND_WEATHER},
    [READOUT_SLEEP]       = {"SLP", "Sleep", "sleep", "slp:", RESOURCE_ID_ICON_READOUT_SLEEP, READOUT_KIND_OTHER},
    [READOUT_CALORIES]    = {"CAL", "Calories", "cals", "kcal:", RESOURCE_ID_ICON_READOUT_CALORIES, READOUT_KIND_OTHER},
    [READOUT_ACTIVE]      = {"ACT", "Active Time", "active", "act:", RESOURCE_ID_ICON_READOUT_ACTIVE, READOUT_KIND_OTHER},
    [READOUT_ALARM]       = {"ALM", "Next Alarm", "alarm", "alrm:", RESOURCE_ID_ICON_READOUT_ALARM, READOUT_KIND_OTHER},
    [READOUT_WEEK]        = {"WK", "Week", "week", "week:", RESOURCE_ID_ICON_READOUT_CALENDAR, READOUT_KIND_OTHER},
    [READOUT_DAY_OF_YEAR] = {"DAY", "Day of Year", "day", "day:", RESOURCE_ID_ICON_READOUT_CALENDAR, READOUT_KIND_OTHER},
    [READOUT_EMPTY]       = {"", "", "", "", 0, READOUT_KIND_OTHER},
    [READOUT_DISTANCE_KM] = {"DST", "Distance", "dist", "dist:", RESOURCE_ID_ICON_READOUT_DISTANCE, READOUT_KIND_OTHER},
    [READOUT_DISTANCE_MI] = {"DST", "Distance", "dist", "dist:", RESOURCE_ID_ICON_READOUT_DISTANCE, READOUT_KIND_OTHER},
};

/** @brief A readout's row, with anything out of range reading as an empty slot. */
static const ReadoutInfo *info_for(uint8_t readout)
{
    return &s_info[readout < READOUT_COUNT ? readout : READOUT_EMPTY];
}

ReadoutKind readout_kind(uint8_t readout)
{
    return plugin_pick_is(readout) ? READOUT_KIND_PLUGIN : info_for(readout)->kind;
}

const char *readout_name(uint8_t readout, ReadoutForm form)
{
    const ReadoutInfo *info = info_for(readout);

    switch (form)
    {
        case READOUT_FORM_CODE:
            return info->code;
        case READOUT_FORM_TITLE:
            return info->title;
        case READOUT_FORM_WORD:
            return info->word;
        case READOUT_FORM_VARIABLE:
            return info->variable;
        case READOUT_FORM_GLYPH:
        default:
            return "";
    }
}

uint32_t readout_glyph(uint8_t readout)
{
    if (readout == READOUT_CONDITIONS)
    {
        return wx_resource_for(weather_store_cond());
    }

    return info_for(readout)->glyph;
}

/**
 * @brief Write a number with a suffix, or "--" when the number is negative, which is how the stores
 * say there is no reading.
 */
static void write_count(char *out, size_t n, int value, const char *suffix)
{
    if (value < 0)
    {
        snprintf(out, n, "--");
        return;
    }

    snprintf(out, n, "%d%s", value, suffix);
}

/** @brief Write a temperature with its unit letter, or "--" for no reading. */
static void write_temp(char *out, size_t n, int temp)
{
    if (temp == WEATHER_NO_TEMP)
    {
        snprintf(out, n, "--");
        return;
    }

    snprintf(out, n, "%d%c", temp, settings_u8(SETTING_TEMPERATURE_UNIT) ? 'F' : 'C');
}

/** @brief Write the day's high and low, with no unit so a pair below zero still fits. */
static void write_high_low(char *out, size_t n)
{
    int high = weather_store_temp_max();
    int low = weather_store_temp_min();
    if (high == WEATHER_NO_TEMP || low == WEATHER_NO_TEMP)
    {
        snprintf(out, n, "--");
        return;
    }

    snprintf(out, n, "%d/%d", high, low);
}

/**
 * @brief Write the wind speed in the wearer's unit.
 *
 * @param tight Leave out the slash and the space, so 108 km/h fits as 108kmh.
 */
static void write_wind(char *out, size_t n, bool tight)
{
    static const char *const s_units[WIND_UNIT_COUNT] = {" km/h", " mph", " kts", " m/s"};
    static const char *const s_tight[WIND_UNIT_COUNT] = {"kmh", "mph", "kts", "m/s"};

    uint8_t unit = settings_u8(SETTING_WIND_UNIT);
    if (unit >= WIND_UNIT_COUNT)
    {
        unit = WIND_UNIT_KMH;
    }

    int kmh = weather_store_wind_kmh();
    write_count(out, n, kmh < 0 ? -1 : wind_from_kmh(kmh, (WindUnit)unit), tight ? s_tight[unit] : s_units[unit]);
}

/** @brief Write minutes past midnight as a 24 hour time, which fits every slot where AM or PM would not. */
static void write_clock(char *out, size_t n, int minutes)
{
    if (minutes < 0)
    {
        snprintf(out, n, "--");
        return;
    }

    snprintf(out, n, "%02d:%02d", minutes / 60, minutes % 60);
}

/** @brief Write a length of time such as 7h 11m, or "--" for no reading. */
static void write_duration(char *out, size_t n, int minutes)
{
    if (minutes < 0)
    {
        snprintf(out, n, "--");
        return;
    }

    duration_hm_compact(out, n, minutes);
}

/** @brief Write when the next alarm goes off, or "--" with none set. */
static void write_alarm(char *out, size_t n)
{
    time_t alarm = 0;
    int minutes = -1;
    if (system_store_next_alarm(&alarm))
    {
        struct tm *at = localtime(&alarm);
        minutes = at->tm_hour * 60 + at->tm_min;
    }

    write_clock(out, n, minutes);
}

/** @brief Write the distance walked, or "--" with no reading, which only the step count can tell from none walked. */
static void write_distance(char *out, size_t n, bool miles)
{
    if (health_store_steps() < 0)
    {
        snprintf(out, n, "--");
        return;
    }

    units_format_distance(out, n, health_store_distance_m(), miles);
}

/** @brief Take the spaces out of a value in place, so 12.4 KM fits a narrow column as 12.4KM. */
static void squeeze(char *text)
{
    char *to = text;
    for (const char *from = text; *from; from++)
    {
        if (*from != ' ')
        {
            *to++ = *from;
        }
    }

    *to = '\0';
}

void readout_write(uint8_t readout, ReadoutForm form, char *out, size_t n)
{
    bool tight = form == READOUT_FORM_CODE || form == READOUT_FORM_WORD || form == READOUT_FORM_VARIABLE;
    const struct tm *now = time_store_tm();

    switch (readout)
    {
        case READOUT_CONDITIONS:
            readout_weather_cond(out, n);
            break;
        case READOUT_TEMPERATURE:
            readout_weather_temp(out, n);
            break;
        case READOUT_HEART:
            // a full name or a word leaves the number bare, so those two forms say what it counts
            // returns before the squeeze, since 72 bpm fits with its space
            if (form == READOUT_FORM_TITLE || form == READOUT_FORM_WORD)
            {
                int hr = health_store_hr();
                write_count(out, n, hr > 0 ? hr : -1, " bpm");
                return;
            }

            readout_hr(out, n);
            break;
        case READOUT_STEPS:
            readout_steps(out, n);
            break;
        case READOUT_HIGH_LOW:
            write_high_low(out, n);
            break;
        case READOUT_FEELS_LIKE:
            write_temp(out, n, weather_store_feels_like());
            break;
        case READOUT_HUMIDITY:
            write_count(out, n, weather_store_humidity(), "%");
            break;
        case READOUT_WIND:
            write_wind(out, n, tight);
            break;
        case READOUT_UV:
            write_count(out, n, weather_store_uv(), "");
            break;
        case READOUT_RAIN_CHANCE:
            write_count(out, n, weather_store_precip_chance(), "%");
            break;
        case READOUT_PRESSURE:
            write_count(out, n, weather_store_pressure(), tight ? "" : " hPa");
            break;
        case READOUT_DEW_POINT:
            write_temp(out, n, weather_store_dew_point());
            break;
        case READOUT_SUNRISE:
            write_clock(out, n, weather_store_sunrise());
            break;
        case READOUT_SUNSET:
            write_clock(out, n, weather_store_sunset());
            break;
        case READOUT_SLEEP:
            write_duration(out, n, health_store_sleep_min());
            break;
        case READOUT_CALORIES:
            write_count(out, n, health_store_calories(), "");
            break;
        case READOUT_ACTIVE:
            write_duration(out, n, health_store_active_min());
            break;
        case READOUT_ALARM:
            write_alarm(out, n);
            break;
        case READOUT_WEEK:
            write_count(out, n, date_iso_week(now->tm_year + 1900, now->tm_yday, now->tm_wday), "");
            break;
        case READOUT_DAY_OF_YEAR:
            write_count(out, n, date_day_of_year(now->tm_yday), "");
            break;
        case READOUT_DISTANCE_KM:
            write_distance(out, n, false);
            break;
        case READOUT_DISTANCE_MI:
            write_distance(out, n, true);
            break;
        case READOUT_DEFAULT:
        case READOUT_EMPTY:
        default:
            out[0] = '\0';
            break;
    }

    if (tight)
    {
        squeeze(out);
    }
}

/** @} */
