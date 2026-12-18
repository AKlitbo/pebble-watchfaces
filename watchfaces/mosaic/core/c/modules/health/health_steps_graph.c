/**
 * @file health_steps_graph.c
 * @brief Today's steps as one bar an hour, with the day's total and the step goal.
 * @ingroup mosaic_mod_health
 */
#include "engine/grid_engine.h"
#include "health_steps_graph.h"
#include "mosaic/draw/grid_helpers.h"
#include "io/stores/health_store.h"
#include "math/scale.h"
#include "math/series.h"
#include "health/goals.h"
#include "system/settings/settings.h"
#include "text/number_format.h"
#include <stdio.h>

// draws one filled bar per hour into area, sharing the full width so the strip gets denser as
// the day fills up. a quiet hour still gets a 1px stub so the baseline reads across
static void steps_draw_bars(GridCtx *gctx, GRect area, const uint16_t *hourly, int hours, int hi)
{
    if (hours <= 0)
    {
        return;
    }

    int denom = hi > 0 ? hi : 1;
    int gap = 1;
    int bar_w = segment_width(area.size.w, gap, hours);
    if (bar_w < 1)
    {
        // too many hours to space out, so pack the bars edge to edge
        bar_w = 1;
        gap = 0;
    }

    graphics_context_set_fill_color(gctx->ctx, gctx->color_value);
    for (int i = 0; i < hours; i++)
    {
        int h = fraction_px(area.size.h - 1, hourly[i], denom);
        if (h < 1)
        {
            h = 1;
        }
        int x = area.origin.x + i * (bar_w + gap);
#if defined(PBL_ROUND)
        // the left over pixels go to the bars, a pixel at a time, so the strip reaches both its ends
        x = area.origin.x + i * (area.size.w + gap) / hours;
        bar_w = area.origin.x + (i + 1) * (area.size.w + gap) / hours - gap - x;
#endif
        int y = area.origin.y + area.size.h - h;
        graphics_fill_rect(gctx->ctx, GRect(x, y, bar_w, h), 0, GCornerNone);
    }
}

// today's total, or dashes before the first reading
static void steps_total(char *out, size_t n)
{
    int total = health_store_steps();
    if (total >= 0)
    {
        number_group(out, n, total);
    }
    else
    {
        snprintf(out, n, "--");
    }
}

// the step goal as a caption, so the bars read as progress toward it
static void steps_goal_line(char *out, size_t n)
{
    char goal[16];
    number_group(goal, sizeof(goal), goals_steps(settings_u8(SETTING_GOAL_STEPS)));
    snprintf(out, n, "OF %s", goal);
}

#if defined(PBL_ROUND)
#define QUARTER_BARS_H 22 ///< the bars' height in a quarter, along its wide edge
#define MIDDLE_BARS_H 20  ///< and in the middle of the watch, which leaves the total its next size up

static void steps_graph_quarter(GridCtx *gctx, const uint16_t *hourly, int hours)
{
    char val[12];
    char goal[24];
    steps_total(val, sizeof(val));
    steps_goal_line(goal, sizeof(goal));

    const GhRow rows[] = { { .kind = GH_ROW_VALUE, .text = val }, { .kind = GH_ROW_LINE, .text = goal } };
    GRect bars = gh_quarter(gctx, rows, ARRAY_LENGTH(rows), gctx->level ? MIDDLE_BARS_H : QUARTER_BARS_H, &ICON_FEET.res, 1, NULL);
    if (hours > 0)
    {
        steps_draw_bars(gctx, bars, hourly, hours, series_max_u16(hourly, hours));
    }
}
#endif

// TODO: re-tune for the taller body when gctx->headerless
static void health_steps_graph_body(GridCtx *gctx)
{
    if (gctx->size != MSIZE_2x2)
    {
        return;
    }

    const uint16_t *hourly = health_store_step_hourly();
    int hours = health_store_step_hours();

#if defined(PBL_ROUND)
    if (gctx->narrow)
    {
        steps_graph_quarter(gctx, hourly, hours);
        return;
    }
#endif

    // the bars fill the lower part of the body, leaving the total and goal line up top
    if (hours >= 1)
    {
        int hi = series_max_u16(hourly, hours);
        GRect graph = gctx->body;
        graph.origin.x += PANEL_PAD;
        graph.size.w -= PANEL_PAD * 2;
        graph.origin.y += 34;
        graph.size.h -= 36;
        steps_draw_bars(gctx, graph, hourly, hours, hi);
    }

    // today's total big, centred across the top
    char val[12];
    steps_total(val, sizeof(val));
    gh_graph_value_top(gctx, val);

    // the step goal under the total, small
    char goalline[24];
    steps_goal_line(goalline, sizeof(goalline));
    gh_caption(gctx, goalline, 20);
}

const ModuleDef mod_health_steps_graph_def = {
    .label = "STEPS GRAPH",
    .sizes = SZ_2x2,
    .features = FEATURE_HEALTH,
    .theme_alias = MOD_HEALTH_STEPS,
    .body = health_steps_graph_body
};
