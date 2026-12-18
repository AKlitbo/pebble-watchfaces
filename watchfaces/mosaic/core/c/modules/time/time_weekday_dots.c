/**
 * @file time_weekday_dots.c
 * @brief Seven dots for the week with today's filled in. In a corner of a round watch the dots ride
 * the ring and the day's name goes inside them.
 * @ingroup mosaic_mod_time
 */
#include "engine/grid_engine.h"
#include "time_weekday_dots.h"
#include "mosaic/draw/grid_helpers.h"
#include "io/stores/time_store.h"
#include "settings_schema.h"

#define DOT_RADIUS 4 ///< dot sizing. today gets the full radius and the rest draw one pixel thinner outlines

static void draw_dot(GridCtx *gctx, GPoint centre, bool today)
{
    if (today)
    {
        graphics_context_set_fill_color(gctx->ctx, gctx->color_value);
        graphics_fill_circle(gctx->ctx, centre, DOT_RADIUS);
    }
    else
    {
        graphics_context_set_stroke_color(gctx->ctx, gctx->color_subtitle);
        graphics_draw_circle(gctx->ctx, centre, DOT_RADIUS - 1);
    }
}

#if defined(PBL_ROUND)
// in a corner of a round watch the dots ride the ring, which leaves the rest of it for the day's name
static void draw_corner(GridCtx *gctx, int today)
{
    static const char *const names[7] = { "SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT" };
    GPoint dots[7];

    grid_rim_points(gctx, dots, ARRAY_LENGTH(dots), DOT_RADIUS);
    for (int day = 0; day < (int)ARRAY_LENGTH(dots); day++)
    {
        draw_dot(gctx, dots[day], day == today);
    }
    gh_reading_1x2(gctx, names[time_store_tm()->tm_wday], 0);
}
#endif

static void weekday_dots_body(GridCtx *gctx)
{
    if (gctx->size != MSIZE_1x2)
    {
        return;
    }

    // the row runs from the configured first day of the week to six days later
    int first = gridlock_week_start();
    int today = (time_store_tm()->tm_wday - first + 7) % 7;

#if defined(PBL_ROUND)
    if (gctx->narrow)
    {
        draw_corner(gctx, today);
        return;
    }
#endif

    int inner_w = gctx->body.size.w - EDGE_PAD(gctx) * 2;
    int step = inner_w / 7;
    GRect strip = grid_anchor(gctx, GSize(step * 7, DOT_RADIUS * 2), GAlignCenter, 0, 0);
    int cy = strip.origin.y + DOT_RADIUS;

    for (int i = 0; i < 7; i++)
    {
        draw_dot(gctx, GPoint(strip.origin.x + i * step + step / 2, cy), i == today);
    }
}

const ModuleDef mod_time_weekday_dots_def = {
    .label = "WEEKDAY",
    .sizes = SZ_1x2,
    .features = FEATURE_TIME,
    .body = weekday_dots_body,
};
