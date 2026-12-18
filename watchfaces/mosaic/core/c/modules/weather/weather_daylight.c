/**
 * @file weather_daylight.c
 * @brief Sunrise and sunset in one 2x2. In a corner of a round watch the day follows the ring.
 * @ingroup mosaic_mod_weather
 */
#include "engine/grid_engine.h"
#include "weather_daylight.h"
#include "clock/solar.h"
#include "mosaic/draw/grid_helpers.h"
#include "io/stores/time_store.h"
#include "io/stores/weather_store.h"
#include "settings_schema.h"
#include "theme/theme.h"

#if defined(PBL_ROUND)
// at the top or bottom of the watch the day follows the ring, with the sun on it while it is up
static void draw_corner(GridCtx *gctx, const char *rise, const char *set)
{
    const struct tm *now = time_store_tm();
    int day = solar_day_progress(weather_store_sunrise(), weather_store_sunset(), now->tm_hour * 60 + now->tm_min);
    GColor under = theme_background(settings_u8(SETTING_THEME));
    grid_rim_track(gctx, day, gh_dimmed(gctx->color_accent), gcolor_legible_over(under));

    // the times go by the wide edge, where there is the most room
    const GhBlock blocks[2] = { { .label = "RISE", .value = rise, .label_under = !gctx->flat_below },
                                { .label = "SET", .value = set, .label_under = !gctx->flat_below } };
    gh_corner_blocks(gctx, blocks);
}
#endif

// TODO: re-tune for the taller body when gctx->headerless
static void weather_daylight_body(GridCtx *gctx)
{
    if (gctx->size != MSIZE_2x2)
    {
        return;
    }

    char rise[8];
    char set[8];
    gh_format_hhmm(rise, sizeof(rise), weather_store_sunrise());
    gh_format_hhmm(set, sizeof(set), weather_store_sunset());

#if defined(PBL_ROUND)
    if (gctx->narrow && !gctx->level)
    {
        draw_corner(gctx, rise, set);
        return;
    }
    if (gctx->narrow)
    {
        const GhPairRow rows[2] = { { rise, NULL, ICON_SUNRISE.res, NULL }, { set, NULL, ICON_SUNSET.res, NULL } };
        gh_quarter_pair(gctx, rows);
        return;
    }
#endif

    int half_h = gctx->body.size.h / 2;
    gh_mini_row(gctx, "SUNRISE", rise, NULL, &ICON_SUNRISE, 0);
    gh_mini_row(gctx, "SUNSET", set, NULL, &ICON_SUNSET, half_h - 3);
}

const ModuleDef mod_weather_daylight_def = {
    .label = "DAYLIGHT",
    .sizes = SZ_2x2,
    .features = FEATURE_WEATHER | FEATURE_TIME,
    .theme_alias = MOD_WEATHER_SOLAR,
    .body = weather_daylight_body,
};
