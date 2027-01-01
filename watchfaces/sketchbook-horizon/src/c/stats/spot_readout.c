/**
 * @file spot_readout.c
 * @brief A stats spot's reading, read from its store and written as text.
 *
 * @ingroup watchface-sketchbook
 */
#include "stats/spot_readout.h"

#include "io/stores/health_store.h"
#include "io/stores/readings_store.h"
#include "io/stores/weather_store.h"
#include "settings_schema.h"
#include "system/units/units.h"
#include "text/cstring_fit.h"
#include "text/text_case.h"
#include "ui/fonts.h"
#include "ui/readouts.h"
#include "widgets/widgets.h"

#include <string.h>

/**
 * @addtogroup watchface-sketchbook
 * @{
 */

void spots_row_now(SpotRow *out)
{
    SpotPick picks[SPOT_COUNT];
    for (uint8_t spot = 0; spot < SPOT_COUNT; spot++)
    {
        picks[spot] = sketchbook_spot_pick(spot);
    }

#if defined(PBL_ROUND)
    spots_row(picks, true, true, false, out);
#else
    // the sensor is only asked when a spot picks Heart Rate, since it is a call into the health service
    bool wants_hr = picks[0] == SPOT_HEART_RATE || picks[1] == SPOT_HEART_RATE || picks[2] == SPOT_HEART_RATE;
    spots_row(picks, sketchbook_layout() != LAYOUT_BIG_CLOCK, false, wants_hr && sketchbook_has_hr(), out);
#endif
}

/**
 * @brief Writes a reading from the framework's readouts, and says whether it has one.
 *
 * Each readout writes "--" when it has no reading, including a UV or rain chance whose day is over,
 * so the dash is the one test. The text comes out in capitals, since the readouts write units such
 * as km/h and 7h 11m and the hand fonts hold no lowercase.
 */
static bool readout_value(SpotPick pick, bool tight, char *out, size_t n)
{
    switch (pick)
    {
        case SPOT_CONDITIONS:     readout_weather_cond(out, n); break;
        case SPOT_HIGH_LOW:       readout_weather_high_low(out, n); break;
        case SPOT_FEELS_LIKE:     readout_weather_feels_like(out, n); break;
        case SPOT_HUMIDITY:       readout_weather_humidity(out, n); break;
        case SPOT_WIND:           readout_weather_wind(out, n, tight); break;
        case SPOT_UV:             readout_weather_uv(out, n); break;
        case SPOT_RAIN_CHANCE:    readout_weather_rain_chance(out, n); break;
        case SPOT_PRESSURE:       readout_weather_pressure(out, n, tight); break;
        case SPOT_DEW_POINT:      readout_weather_dew_point(out, n); break;
        case SPOT_SUNRISE:        readout_weather_sunrise(out, n); break;
        case SPOT_SUNSET:         readout_weather_sunset(out, n); break;
        case SPOT_SLEEP:          readout_sleep(out, n, tight); break;
        case SPOT_CALORIES:       readout_calories(out, n); break;
        case SPOT_ACTIVE_MINUTES: readout_active(out, n, tight); break;
        case SPOT_NEXT_ALARM:     readout_next_alarm(out, n); break;
        case SPOT_WEEK:           readout_week(out, n); break;
        case SPOT_DAY_OF_YEAR:    readout_day_of_year(out, n); break;
        default:                  return false;
    }

    if (strcmp(out, "--") == 0)
    {
        return false;
    }

    text_to_upper(out);
    return true;
}

bool spot_value(SpotPick pick, bool tight, char *out, size_t n, const char **unit)
{
    *unit = NULL;

    switch (pick)
    {
        case SPOT_TEMPERATURE:
            if (weather_store_temp() == WEATHER_NO_TEMP)
            {
                return false;
            }
            readout_weather_temp(out, n);
            return true;

        case SPOT_HEART_RATE:
            if (health_store_hr() <= 0)
            {
                return false;
            }
            readout_hr(out, n);
            return true;

        case SPOT_STEPS:
            if (health_store_steps() < 0)
            {
                return false;
            }
            snprintf(out, n, "%d", health_store_steps());
            return true;

        case SPOT_DISTANCE_MILES:
        case SPOT_DISTANCE_KILOMETRES:
        {
            // the distance reads 0 rather than nothing with Health off, so the steps tell a quiet day
            // from no data, as the row's steps readout always has
            if (health_store_steps() < 0)
            {
                return false;
            }
            bool miles = pick == SPOT_DISTANCE_MILES;
            units_format_distance_value(out, n, health_store_distance_m(), miles);
            *unit = units_distance_unit(miles);
            return true;
        }

        default:
            break;
    }

    if (!spot_pick_is_complication(pick))
    {
        return readout_value(pick, tight, out, n);
    }

    uint8_t slot = spot_pick_slot(pick);
    if (readings_slot_shows(readings_store_slot(slot), NULL) == READING_SHOWS_DASH)
    {
        return false;
    }

    *unit = readout_reading(out, n, slot);
    return true;
}

SpotIcon spot_mark(SpotPick pick)
{
    const ReadingSlot *slot = spot_pick_is_complication(pick) ? readings_store_slot(spot_pick_slot(pick)) : NULL;

    return spot_pick_icon(pick, slot);
}

#if !defined(PBL_ROUND)
/** @brief How wide a text draws in a font on one line. */
static int text_width(const char *text, GFont font, GTextAlignment align)
{
    GSize size = graphics_text_layout_get_content_size(text, font, GRect(0, 0, 1000, 100),
        GTextOverflowModeTrailingEllipsis, align);

    return size.w;
}

/**
 * @brief Whether a text fits a slot at either of its fonts, by the rule the engine picks a font with,
 * so a text that fits here is never cut short with an ellipsis the fonts cannot draw.
 */
static bool zone_fits(const char *text, const void *context)
{
    const Zone *zone = context;

    // the engine keeps the same 2px spare against each tier's width
    if (text_width(text, fonts_get(zone->font_id), zone->align) <= zone->rect.size.w - 2)
    {
        return true;
    }

    return text_width(text, fonts_get(zone->font_id_fallback), zone->align) <= zone->rect_fallback.size.w - 2;
}

void spot_write(SpotPick pick, bool tight, const Zone *zone, char *out, size_t n)
{
    char value[SPOT_TEXT_LEN];
    const char *unit;
    bool shows = spot_value(pick, tight, value, sizeof(value), &unit);

    if (spot_pick_keeps_box(pick))
    {
        // the row's own readings are short enough for their boxes, so they write as they are
        if (!shows)
        {
            snprintf(out, n, "--");
        }
        else if (unit)
        {
            snprintf(out, n, "%s %s", value, unit);
        }
        else
        {
            cstring_fit_whole(out, value, n);
        }
        return;
    }

    if (shows)
    {
        spot_fit_value(value, unit, zone_fits, zone, out, n);
        return;
    }

    if (!spot_pick_is_complication(pick))
    {
        snprintf(out, n, "--");
        return;
    }

    // a row of one has room to say why, and a row of three only has room for the dash
    const char *reason = spot_reason(readings_store_slot(spot_pick_slot(pick)));
    if (reason && zone_fits(reason, zone))
    {
        cstring_fit_whole(out, reason, n);
        return;
    }

    snprintf(out, n, "--");
}

uint32_t spot_mark_resource(SpotIcon icon)
{
    switch (icon)
    {
        case SPOT_ICON_THERMOMETER: return RESOURCE_ID_ICON_THERMOMETER;
        case SPOT_ICON_HEART:       return RESOURCE_ID_ICON_HEART;
        case SPOT_ICON_FEET:        return RESOURCE_ID_ICON_FEET;
        case SPOT_ICON_BATTERY:     return RESOURCE_ID_ICON_BATTERY;
        case SPOT_ICON_WEATHER:     return RESOURCE_ID_ICON_WEATHER;
        case SPOT_ICON_CALENDAR:    return RESOURCE_ID_ICON_CALENDAR;
        case SPOT_ICON_MUSIC:       return RESOURCE_ID_ICON_MUSIC;
        case SPOT_ICON_FINANCE:     return RESOURCE_ID_ICON_FINANCE;
        case SPOT_ICON_HUMIDITY:    return RESOURCE_ID_ICON_HUMIDITY;
        case SPOT_ICON_WIND:        return RESOURCE_ID_ICON_WIND;
        case SPOT_ICON_UV:          return RESOURCE_ID_ICON_UV;
        case SPOT_ICON_RAIN:        return RESOURCE_ID_ICON_RAIN;
        case SPOT_ICON_PRESSURE:    return RESOURCE_ID_ICON_PRESSURE;
        case SPOT_ICON_DEW:         return RESOURCE_ID_ICON_DEW;
        case SPOT_ICON_SUNRISE:     return RESOURCE_ID_ICON_SUNRISE;
        case SPOT_ICON_SUNSET:      return RESOURCE_ID_ICON_SUNSET;
        case SPOT_ICON_SLEEP:       return RESOURCE_ID_ICON_SLEEP;
        case SPOT_ICON_CALORIES:    return RESOURCE_ID_ICON_CALORIES;
        case SPOT_ICON_ACTIVE:      return RESOURCE_ID_ICON_ACTIVE;
        case SPOT_ICON_ALARM:       return RESOURCE_ID_ICON_ALARM;
        case SPOT_ICON_PLUGIN:
        default:                    return RESOURCE_ID_ICON_PLUGIN;
    }
}
#endif

/** @} */
