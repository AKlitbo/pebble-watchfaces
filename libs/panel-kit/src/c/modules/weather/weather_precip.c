/**
 * @file weather_precip.c
 * @brief The chance of rain, as a stat panel.
 * @ingroup panel_kit_mod_weather
 */
#include "weather_precip.h"
#include "panel-kit/draw/stat_panel.h"
#include "text/number_format.h"
#include "io/stores/weather_store.h"

static void precip_value(char *out, size_t n, const char **unit_out)
{
    fmt_int_or_dash(out, n, weather_store_precip_chance(), "%d%%");
}

static const StatPanel1x2 precip_desc = {
    .value_1x2 = precip_value,
    .icon = &ICON_RAIN,
};

STAT_PANEL_1X2(weather_precip, "PRECIPITATION", SZ_1x2, FEATURE_WEATHER, 0, &precip_desc);
