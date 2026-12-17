/**
 * @file icons.c
 * @brief The Gridlock icon draw helpers: GridCtx-aware placement and the tinted blit, built
 * on top of the shared icon cache (ui/icon_cache.h owns the load-once store, the tint, and
 * the auto-trim margins). Plus the named specs and the wind-direction lookup.
 * @ingroup mosaic_draw
 */
#include "mosaic/draw/icons.h"
#include "mosaic/draw/wind_arrow.h"

// --- named specs ---
// dx/dy is each icon's fix for its own empty space off the standard 5px and text
// bottom placement. hand-tuned where known and 0 where not so tune those in the emulator.
// dy is the icon's own bottom padding and dx its sides.
const IconSpec ICON_HEART           = { RESOURCE_ID_ICON_HEALTH_HEART, -1, 0, NULL };
const IconSpec ICON_UV              = { RESOURCE_ID_ICON_WEATHER_UV, 0, 0, NULL };
const IconSpec ICON_RAIN            = { RESOURCE_ID_ICON_WEATHER_NOW_RAIN, 0, 0, NULL };
const IconSpec ICON_FEET            = { RESOURCE_ID_ICON_HEALTH_STEPS, 0, -1, NULL };
const IconSpec ICON_DISTANCE        = { RESOURCE_ID_ICON_HEALTH_DISTANCE, 0, 0, NULL };
const IconSpec ICON_FIRE            = { RESOURCE_ID_ICON_HEALTH_CALORIES, 0, -1, NULL };
const IconSpec ICON_SNOOZE          = { RESOURCE_ID_ICON_SYSTEM_SNOOZE, -1, 0, NULL };
const IconSpec ICON_ALARM           = { RESOURCE_ID_ICON_SYSTEM_ALARM, 0, 0, NULL };
const IconSpec ICON_TIME_LATE       = { RESOURCE_ID_ICON_TIME_LATE, -1, 0, NULL };
const IconSpec ICON_THERMOMETER     = { RESOURCE_ID_ICON_WEATHER_THERMOMETER, 1, 0, NULL };
const IconSpec ICON_CLOCK           = { RESOURCE_ID_ICON_TIME_CLOCK, -1, -1, NULL };
const IconSpec ICON_DATE_TIME       = { RESOURCE_ID_ICON_DATE_TIME, 0, 0, NULL };
const IconSpec ICON_GLOBE           = { RESOURCE_ID_ICON_SYSTEM_GLOBE, -1, -1, NULL };
const IconSpec ICON_HUMIDITY        = { RESOURCE_ID_ICON_WEATHER_HUMIDITY, 4, 0, NULL };   // about 4px of empty space on the side
const IconSpec ICON_SUNRISE         = { RESOURCE_ID_ICON_WEATHER_SUNRISE, 1, 4, NULL };
const IconSpec ICON_SUNSET          = { RESOURCE_ID_ICON_WEATHER_SUNSET, 1, 0, NULL };
const IconSpec ICON_WIND            = { RESOURCE_ID_ICON_WEATHER_WIND, 6, 0, NULL };       // lots of empty space built in
const IconSpec ICON_BLUETOOTH       = { RESOURCE_ID_ICON_CONNECTION_BLUETOOTH_ON, 0, 0, NULL };
const IconSpec ICON_BLUETOOTH_SLASH = { RESOURCE_ID_ICON_CONNECTION_BLUETOOTH_OFF, 0, 0, NULL };

#if defined(PBL_ROUND)
uint32_t icon_corner_res(uint32_t res)
{
    // the tall icons and the smaller cut of each. the rest are short enough as they are. the zz goes the
    // other way, since its thin strokes smear at its own size and a corner has the room for the bigger cut
    static const uint32_t small[][2] = {
        { RESOURCE_ID_ICON_SYSTEM_SNOOZE, RESOURCE_ID_ICON_SYSTEM_SNOOZE_LG },
        { RESOURCE_ID_ICON_SYSTEM_ALARM, RESOURCE_ID_ICON_SYSTEM_ALARM_SM },
        { RESOURCE_ID_ICON_WEATHER_SUNRISE, RESOURCE_ID_ICON_WEATHER_SUNRISE_SM },
        { RESOURCE_ID_ICON_WEATHER_SUNSET, RESOURCE_ID_ICON_WEATHER_SUNSET_SM },
        { RESOURCE_ID_ICON_WEATHER_HUMIDITY, RESOURCE_ID_ICON_WEATHER_HUMIDITY_SM },
        { RESOURCE_ID_ICON_WEATHER_THERMOMETER, RESOURCE_ID_ICON_WEATHER_THERMOMETER_SM },
        { RESOURCE_ID_ICON_WEATHER_NOW_RAIN, RESOURCE_ID_ICON_WEATHER_FC_RAIN },
        { RESOURCE_ID_ICON_HEALTH_CALORIES, RESOURCE_ID_ICON_HEALTH_CALORIES_SM },
        { RESOURCE_ID_ICON_DATE_TIME, RESOURCE_ID_ICON_DATE_TIME_SM },
        { RESOURCE_ID_ICON_TIME_LATE, RESOURCE_ID_ICON_TIME_LATE_SM },
    };

    // the moon's phases are listed in the same order at both sizes
    if (res >= RESOURCE_ID_ICON_TIME_MOON_0 && res <= RESOURCE_ID_ICON_TIME_MOON_27)
    {
        return ICON_IN_PACK(RESOURCE_ID_ICONS_MOONS_SM, res - RESOURCE_ID_ICON_TIME_MOON_0);
    }

    // so are the wind arrows, clockwise from straight up
    if (res >= RESOURCE_ID_ICON_WEATHER_WIND_N && res <= RESOURCE_ID_ICON_WEATHER_WIND_NNW)
    {
        return ICON_IN_PACK(RESOURCE_ID_ICONS_WIND_SM, res - RESOURCE_ID_ICON_WEATHER_WIND_N);
    }

    for (size_t i = 0; i < ARRAY_LENGTH(small); i++)
    {
        if (small[i][0] == res)
        {
            return small[i][1];
        }
    }
    return res;
}

uint32_t icon_quarter_res(uint32_t res)
{
    static const uint32_t large[][2] = {
        { RESOURCE_ID_ICON_HEALTH_STEPS, RESOURCE_ID_ICON_HEALTH_STEPS_LG },
        { RESOURCE_ID_ICON_HEALTH_DISTANCE, RESOURCE_ID_ICON_HEALTH_DISTANCE_LG },
        { RESOURCE_ID_ICON_HEALTH_CALORIES, RESOURCE_ID_ICON_HEALTH_CALORIES_LG },
        { RESOURCE_ID_ICON_TIME_LATE, RESOURCE_ID_ICON_TIME_LATE_LG },
        { RESOURCE_ID_ICON_SYSTEM_SNOOZE, RESOURCE_ID_ICON_SYSTEM_SNOOZE_LG },
        { RESOURCE_ID_ICON_SYSTEM_ALARM, RESOURCE_ID_ICON_SYSTEM_ALARM_LG },
        { RESOURCE_ID_ICON_TIME_CLOCK, RESOURCE_ID_ICON_TIME_CLOCK_LG },
        { RESOURCE_ID_ICON_DATE_TIME, RESOURCE_ID_ICON_DATE_TIME_LG },
        { RESOURCE_ID_ICON_SYSTEM_GLOBE, RESOURCE_ID_ICON_SYSTEM_GLOBE_LG },
        { RESOURCE_ID_ICON_WEATHER_UV, RESOURCE_ID_ICON_WEATHER_UV_LG },
        { RESOURCE_ID_ICON_SYSTEM_WATCH_CHARGE, RESOURCE_ID_ICON_SYSTEM_WATCH_CHARGE_LG },
        { RESOURCE_ID_ICON_SYSTEM_PHONE_CHARGE, RESOURCE_ID_ICON_SYSTEM_PHONE_CHARGE_LG },
        { RESOURCE_ID_ICON_CONNECTION_BLUETOOTH_ON, RESOURCE_ID_ICON_CONNECTION_BLUETOOTH_ON_LG },
        { RESOURCE_ID_ICON_CONNECTION_BLUETOOTH_OFF, RESOURCE_ID_ICON_CONNECTION_BLUETOOTH_OFF_LG },
    };

    for (size_t i = 0; i < ARRAY_LENGTH(large); i++)
    {
        if (large[i][0] == res)
        {
            return large[i][1];
        }
    }
    return res;
}
#endif

void blit_tinted(GridCtx *gctx, GBitmap *bmp, GRect dst)
{
    if (!bmp)
    {
        return;
    }

    icon_tint(bmp, gctx->color_icon);
    graphics_context_set_compositing_mode(gctx->ctx, GCompOpSet);
    graphics_draw_bitmap_in_rect(gctx->ctx, bmp, dst);
}

void icon_draw_res(GridCtx *gctx, uint32_t res, GAlign align, int dx, int dy)
{
    GBitmap *bmp = icon_get(res);
    if (!bmp)
    {
        return;
    }

    int trim_dx = 0, trim_dy = 0;
    icon_align_trim(align, icon_margins(res), &trim_dx, &trim_dy);

    blit_tinted(gctx, bmp, grid_anchor(gctx, gbitmap_get_bounds(bmp).size,
                                       align, dx + trim_dx, dy + trim_dy));
}

void icon_draw(GridCtx *gctx, const IconSpec *spec, GAlign align, int dx, int dy)
{
    icon_draw_res(gctx, spec->res, align, dx + ICON_DX(spec), dy + ICON_DY(spec));
}

void icon_draw_rect(GridCtx *gctx, uint32_t res, GRect dst)
{
    blit_tinted(gctx, icon_get(res), dst);
}

int icon_visible_width(uint32_t res)
{
    IconMargins m = icon_margins(res);
    return icon_size(res).w - m.e - m.w;
}

static uint32_t wind_arrow_res(int point)
{
    // in the order wind_arrow_point counts, clockwise from straight up
    static const uint32_t arrows[] = {
        RESOURCE_ID_ICON_WEATHER_WIND_N, RESOURCE_ID_ICON_WEATHER_WIND_NNE,
        RESOURCE_ID_ICON_WEATHER_WIND_NE, RESOURCE_ID_ICON_WEATHER_WIND_ENE,
        RESOURCE_ID_ICON_WEATHER_WIND_E, RESOURCE_ID_ICON_WEATHER_WIND_ESE,
        RESOURCE_ID_ICON_WEATHER_WIND_SE, RESOURCE_ID_ICON_WEATHER_WIND_SSE,
        RESOURCE_ID_ICON_WEATHER_WIND_S, RESOURCE_ID_ICON_WEATHER_WIND_SSW,
        RESOURCE_ID_ICON_WEATHER_WIND_SW, RESOURCE_ID_ICON_WEATHER_WIND_WSW,
        RESOURCE_ID_ICON_WEATHER_WIND_W, RESOURCE_ID_ICON_WEATHER_WIND_WNW,
        RESOURCE_ID_ICON_WEATHER_WIND_NW, RESOURCE_ID_ICON_WEATHER_WIND_NNW,
    };
    _Static_assert(ARRAY_LENGTH(arrows) == WIND_ARROW_POINTS, "one arrow for each way it can point");

    return arrows[point];
}

IconSpec icon_wind_spec(const char *dir, uint8_t show)
{
    int point = wind_arrow_point(dir, show == WIND_SHOW_GOING);
    if (point < 0)
    {
        return ICON_WIND;
    }

    return (IconSpec){ wind_arrow_res(point), ICON_WIND.dx, ICON_WIND.dy, show == WIND_SHOW_LETTERS ? dir : NULL };
}
