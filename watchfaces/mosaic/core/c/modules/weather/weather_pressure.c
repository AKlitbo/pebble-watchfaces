/**
 * @file weather_pressure.c
 * @brief The air pressure in hPa, as a stat panel.
 * @ingroup mosaic_mod_weather
 */
#include "weather_pressure.h"
#include "mosaic/draw/stat_panel.h"
#include "text/number_format.h"
#include "io/stores/weather_store.h"

static void pressure_value(char *out, size_t n, const char **unit_out)
{
    fmt_int_or_dash(out, n, weather_store_pressure(), "%d");
    *unit_out = "HPA";
}

static const StatPanel1x2 pressure_desc = {
    .value_1x2 = pressure_value,
    .icon = NULL,
    .font = FONT_TEKO_26,
};

static void weather_pressure_body(GridCtx *gctx)
{
#if defined(PBL_ROUND)
    gctx->unit_at = UNIT_PAST; // a corner gives HPA its own line, which leaves the number the whole width
#endif
    stat_panel_draw_1x2(gctx, &pressure_desc);
}

const ModuleDef mod_weather_pressure_def = {
    .label = "PRESSURE",
    .sizes = SZ_1x2,
    .features = FEATURE_WEATHER,
    .body = weather_pressure_body
};
