/**
 * @file weather_conditions.c
 * @brief Humidity and wind in one 2x2. In a corner of a round watch the humidity is a gauge along
 * the ring.
 * @ingroup panel_kit_mod_weather
 */
#include "engine/grid_engine.h"
#include "weather_conditions.h"
#include "weather_forecast_common.h"
#include "panel-kit/draw/grid_helpers.h"
#include "text/number_format.h"
#include "io/stores/weather_store.h"
#include "settings_schema.h"
#include <stdio.h>

#if defined(PBL_ROUND)
// at the top or bottom of the watch the humidity rides the ring as a gauge and the wind has the wide edge. compass
// letters go in the wind's label, and an arrow goes beside its speed
static void draw_corner(GridCtx *gctx, const char *hum, const char *speed, const IconSpec *wind)
{
    char label[12];
    snprintf(label, sizeof(label), wind->letters ? "WIND %s" : "WIND", wind->letters);

    int level = weather_store_humidity();
    grid_rim_bar(gctx, level > 0 ? level : 0, 10);

    const GhBlock hum_block = { .label = "HUM", .value = hum, .label_under = !gctx->flat_below };
    const GhBlock wind_block = { .label = label, .value = speed, .unit = panel_kit_wind_unit_label(),
                                 .icon = wind->letters ? 0 : wind->res };
    const GhBlock blocks[2] = { gctx->flat_below ? hum_block : wind_block, gctx->flat_below ? wind_block : hum_block };
    gh_corner_blocks(gctx, blocks);
}
#endif

// TODO: re-tune for the taller body when gctx->headerless
static void weather_conditions_body(GridCtx *gctx)
{
    char hum_val[16];
    fmt_int_or_dash(hum_val, sizeof(hum_val), weather_store_humidity(), "%d%%");

    char wind_val[16];
    weather_wind_value_str(wind_val, sizeof(wind_val));

    IconSpec wind = icon_wind_spec(weather_store_wind_dir(), panel_kit_wind_show());

#if defined(PBL_ROUND)
    if (!gctx->level)
    {
        draw_corner(gctx, hum_val, wind_val, &wind);
        return;
    }
    const GhPairRow rows[2] = { { hum_val, NULL, ICON_HUMIDITY.res, NULL },
                                { wind_val, panel_kit_wind_unit_label(), wind.res, wind.letters } };
    gh_quarter_pair(gctx, rows);
#else
    int half_h = gctx->body.size.h / 2;
    gh_mini_row(gctx, "HUMIDITY", hum_val, NULL, &ICON_HUMIDITY, 0);
    gh_mini_row(gctx, "WIND SPEED", wind_val, panel_kit_wind_unit_label(), &wind, half_h - 3);
#endif
}

const ModuleDef mod_weather_conditions_def = {
    .label = "CONDITIONS",
    .sizes = SZ_2x2,
    .features = FEATURE_WEATHER,
    .body = weather_conditions_body,
};
