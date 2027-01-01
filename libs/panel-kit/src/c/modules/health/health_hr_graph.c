/**
 * @file health_hr_graph.c
 * @brief The heart rate charts: the last hour as a line, and today by the hour as bars.
 * @ingroup panel_kit_mod_health
 */
#include "contract/contract.h"
#include "health_hr_graph.h"
#include "health_charts.h"
#include "panel-kit/draw/panel_body.h"
#include "math/scale.h"
#include "math/series.h"
#include "text/number_format.h"
#include "panel-kit/draw/font_metrics.h"
#include "io/stores/health_store.h"
#include "health/hr_day.h"
#include <stdio.h>

// the plot is pinned to a fixed window so the trace's height reads as absolute bpm rather than
// just the last hour's own range. the floor is the baseline. the ceiling holds unless the
// hour's high pushes past it. both are tunable
#define HR_FLOOR 40
#define HR_CEIL 120

/// left gutter for the scale numbers. wide enough for a 3-digit value in FONT_STM_12 with a
/// small gap before the plot
#define HR_SCALE_W 22

// draws one scale number right-aligned in the left gutter, its box top at box_top
static void hr_scale_label(GridCtx *gctx, int gutter_x, int gutter_w, int box_top, int value)
{
    char buf[12];
    snprintf(buf, sizeof(buf), "%d", value);
    GRect r = GRect(gutter_x, box_top, gutter_w, 14);
    gh_text(gctx, buf, FONT_STM_12, gctx->color_subtitle, r, GTextAlignmentRight);
}

// TODO: re-tune for the taller body when gctx->headerless
static void health_hr_graph_body(GridCtx *gctx)
{
    const uint8_t *history = health_store_hr_history();
    int lo = 0;
    int hi = 0;
    int last = 0;
    int valid = series_range(history, HEALTH_LINE_MINUTES, 0, &lo, &hi, &last);

    // the last hour's low on the top left and high on the top right, small, to frame the trend
    if (valid >= 1)
    {
        char lobuf[6];
        char hibuf[6];
        snprintf(lobuf, sizeof(lobuf), "%d", lo);
        snprintf(hibuf, sizeof(hibuf), "%d", hi);

        GRect row = GRect(gctx->body.origin.x + PANEL_PAD, gctx->body.origin.y,
                          gctx->body.size.w - PANEL_PAD * 2, 14);
        gh_text(gctx, lobuf, FONT_STM_12, gctx->color_subtitle, row, GTextAlignmentLeft);
        gh_text(gctx, hibuf, FONT_STM_12, gctx->color_subtitle, row, GTextAlignmentRight);
    }

    // the graph fills the lower part of the body, leaving the low/high row up top. one reading
    // is enough: health_draw_line dots a lone point and joins a line once there are more
    if (valid >= 1)
    {
        GRect graph = gctx->body;
        graph.origin.x += PANEL_PAD;
        graph.size.w -= PANEL_PAD * 2;
        graph.origin.y += 26;
        graph.size.h -= 28;

        // the scale takes a gutter off the left, so the plot slides right and narrows
        graph.origin.x += HR_SCALE_W;
        graph.size.w -= HR_SCALE_W;

        // ceiling holds at HR_CEIL, but grows to the hour's high so a hard peak never clips
        int top = hi > HR_CEIL ? hi : HR_CEIL;

        // two ticks down the gutter: ceiling at the top, floor at the bottom. edge-anchored so
        // the short plot band does not push them off the cell. the floor sits a full line height
        // up from the plot bottom so its glyph clears the panel edge instead of clipping
        int gutter_x = gctx->body.origin.x + PANEL_PAD;
        int gutter_w = HR_SCALE_W - 4;
        int line_h = metric_for(FONT_STM_12)->line_h;
        hr_scale_label(gctx, gutter_x, gutter_w, graph.origin.y - 1, top);
        hr_scale_label(gctx, gutter_x, gutter_w,
                       graph.origin.y + graph.size.h - line_h - 2, HR_FLOOR);

        health_draw_line(gctx, graph, history, HR_FLOOR, top, 2);
    }

    // the current bpm big, centred across the top between the low/high labels. prefer the live
    // reading, but fall back to the most recent one in the history so the number stays in step
    // with the low/high rather than blanking to a dash when the live value is momentarily gone
    int live = health_store_hr();
    int shown = live > 0 ? live : (valid >= 1 ? last : -1);
    char val[8];
    fmt_int_or_dash(val, sizeof(val), shown, "%d");
    gh_graph_value_top(gctx, val);
}

const ModuleDef mod_health_hr_graph_def = {
    .label = "HR GRAPH",
    .sizes = SZ_2x2,
    .features = FEATURE_HEALTH,
    .theme_alias = MOD_HEALTH_HEARTRATE,
    .body = health_hr_graph_body
};

// --- BPM today (1x4, 2x4) ---

_Static_assert(HR_DAY_HOURS == HEALTH_DAY_HOURS, "a bar for each hour the store keeps");

/**
 * @brief Today's heart rate. The bars stand on the same fixed floor as the HR graph, so a bar's height reads as the
 * beats themselves and two days compare by eye. The ceiling rises past HR_CEIL only when an hour's average does.
 *
 * @param gctx The grid context.
 */
static void health_hr_day_body(GridCtx *gctx)
{
    const HrDay *day = health_store_hr_day();
    int low = -1;
    int avg = -1;
    int high = -1;
    hr_day_stats(day, &low, &avg, &high);
    GRect area = health_day_area(gctx, (const int[]){ low, avg, high, health_store_hr() });

    int ceiling = HR_CEIL;
    for (int hour = 0; hour < HR_DAY_HOURS; hour++)
    {
        int bpm = hr_day_hour_avg(day, hour);
        ceiling = bpm > ceiling ? bpm : ceiling;
    }

    int heights[HR_DAY_HOURS];
    for (int hour = 0; hour < HR_DAY_HOURS; hour++)
    {
        // an hour with a reading always shows at least a sliver, even one at or under the floor
        int bpm = hr_day_hour_avg(day, hour);
        int height = area.size.h - plot_y(0, area.size.h, HR_FLOOR, ceiling, bpm);
        heights[hour] = bpm < 0 ? 0 : height < 2 ? 2 : height;
    }
    health_day_bars(gctx, area, heights);
}

const ModuleDef mod_health_hr_day_def = {
    .label = "BPM TODAY",
    .sizes = SZ_1x4 | SZ_2x4,
    .features = FEATURE_HEALTH,
    .theme_alias = MOD_HEALTH_HEARTRATE,
    .body = health_hr_day_body
};
