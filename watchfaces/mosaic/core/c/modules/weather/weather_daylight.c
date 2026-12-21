/**
 * @file weather_daylight.c
 * @brief Sunrise and sunset in one 2x2. In a corner of a round watch the day or the night follows the ring.
 * @ingroup mosaic_mod_weather
 */
#include "engine/grid_engine.h"
#include "weather_daylight.h"
#include "clock/solar.h"
#include "mosaic/draw/grid_helpers.h"
#include "io/stores/time_store.h"
#include "io/stores/weather_store.h"
#include "settings_schema.h"
#include "mosaic/theme.h"

#if defined(PBL_ROUND)
#define CORNER_MOON 5 ///< the moon's radius, the same as on the Sun panel's dome

// at the top or bottom of the watch the day follows the ring with the sun on it, and the night with the moon
static void draw_corner(GridCtx *gctx, const char *rise, const char *set)
{
    const struct tm *now = time_store_tm();
    int rises = weather_store_sunrise();
    int sets = weather_store_sunset();
    int minute = now->tm_hour * 60 + now->tm_min;
    int day = solar_day_progress(rises, sets, minute);
    int night = solar_night_progress(rises, sets, minute);
    GColor under = theme_background(mosaic_theme());
    bool dark = day < 0 && night >= 0;
    GPoint at = grid_rim_track(gctx, dark ? night : day, gh_dimmed(gctx->color_accent), gcolor_legible_over(under),
                               dark ? CORNER_MOON : 0);
    if (dark)
    {
        // the line stops short of the moon, or its bright half runs into the crescent
        graphics_context_set_fill_color(gctx->ctx, under);
        graphics_fill_circle(gctx->ctx, at, CORNER_MOON + 2);
        gh_moon(gctx, at, CORNER_MOON);
    }

    // the times go by the wide edge, where there is the most room
    const GhBlock blocks[2] = { { .label = "RISE", .value = rise, .label_under = !gctx->flat_below },
                                { .label = "SET", .value = set, .label_under = !gctx->flat_below } };
    gh_corner_blocks(gctx, blocks);
}
#endif

// TODO: re-tune for the taller body when gctx->headerless
static void weather_daylight_body(GridCtx *gctx)
{
    char rise[8];
    char set[8];
    gh_format_hhmm(rise, sizeof(rise), weather_store_sunrise());
    gh_format_hhmm(set, sizeof(set), weather_store_sunset());

#if defined(PBL_ROUND)
    if (!gctx->level)
    {
        draw_corner(gctx, rise, set);
        return;
    }
    const GhPairRow rows[2] = { { rise, NULL, ICON_SUNRISE.res, NULL }, { set, NULL, ICON_SUNSET.res, NULL } };
    gh_quarter_pair(gctx, rows);
#else
    int half_h = gctx->body.size.h / 2;
    gh_mini_row(gctx, "SUNRISE", rise, NULL, &ICON_SUNRISE, 0);
    gh_mini_row(gctx, "SUNSET", set, NULL, &ICON_SUNSET, half_h - 3);
#endif
}

const ModuleDef mod_weather_daylight_def = {
    .label = "DAYLIGHT",
    .sizes = SZ_2x2,
    .features = FEATURE_WEATHER | FEATURE_TIME,
    .theme_alias = MOD_WEATHER_SOLAR,
    .body = weather_daylight_body,
};
