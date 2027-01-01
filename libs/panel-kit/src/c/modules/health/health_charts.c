/**
 * @file health_charts.c
 * @brief The drawing the heart rate and the HRV panels share. See health_charts.h.
 * @ingroup panel_kit_mod_health
 */
#include "health_charts.h"

#include "math/scale.h"
#include "panel-kit/draw/panel_body.h"
#include "panel-kit/draw/font_metrics.h"
#include "text/number_format.h"

#include <stdio.h>
#include <time.h>

void health_draw_line(GridCtx *gctx, GRect area, const uint8_t history[HEALTH_LINE_MINUTES], int floor, int top, int width)
{
    bool have_prev = false;
    GPoint prev = GPointZero;

    graphics_context_set_stroke_color(gctx->ctx, gctx->color_value);
    graphics_context_set_stroke_width(gctx->ctx, width);
    for (int minute = 0; minute < HEALTH_LINE_MINUTES; minute++)
    {
        int bpm = history[minute];
        if (bpm == 0)
        {
            have_prev = false;
            continue;
        }

        GPoint point = GPoint(area.origin.x + minute * (area.size.w - 1) / (HEALTH_LINE_MINUTES - 1),
                              plot_y(area.origin.y, area.size.h, floor, top, bpm));
        if (have_prev)
        {
            graphics_draw_line(gctx->ctx, prev, point);
        }
        else
        {
            graphics_draw_pixel(gctx->ctx, point);
        }
        prev = point;
        have_prev = true;
    }
    graphics_context_set_stroke_width(gctx->ctx, 1);
}

GRect health_day_area(GridCtx *gctx, const int values[4])
{
    static const char *const labels[4] = { "LOW", "AVG", "HIGH", "NOW" };
    GRect area = gctx->body;
    area.origin.x += PANEL_PAD;
    area.size.w -= PANEL_PAD * 2;

    if (gctx->size == MSIZE_1x4)
    {
        area.origin.y += 3;
        area.size.h -= 6;
        return area;
    }

    int col_w = area.size.w / 4;
    int caption_h = metric_for(FONT_STM_12)->line_h;
    int value_h = metric_for(FONT_TEKO_26)->line_h;
    for (int stat = 0; stat < 4; stat++)
    {
        char val[8];
        fmt_int_or_dash(val, sizeof(val), values[stat], "%d");
        int x = area.origin.x + stat * col_w;
        gh_text(gctx, labels[stat], FONT_STM_12, gctx->color_subtitle, GRect(x, area.origin.y, col_w, caption_h),
                GTextAlignmentCenter);
        // Teko's digits sit low in their line, so the value starts 4px into the caption's line
        gh_text(gctx, val, FONT_TEKO_26, gctx->color_value, GRect(x, area.origin.y + caption_h - 4, col_w, value_h),
                GTextAlignmentCenter);
    }

    int row_h = caption_h + value_h - 2;
    area.origin.y += row_h;
    area.size.h -= row_h + 3;
    return area;
}

void health_day_bars(GridCtx *gctx, GRect area, const int heights[HEALTH_DAY_HOURS])
{
    time_t now = time(NULL);
    int hour_now = localtime(&now)->tm_hour;
    int col_w = area.size.w / HEALTH_DAY_HOURS;
    int base_y = area.origin.y + area.size.h;

    graphics_context_set_stroke_color(gctx->ctx, gctx->color_subtitle);
    graphics_draw_line(gctx->ctx, GPoint(area.origin.x, base_y), GPoint(area.origin.x + area.size.w - 1, base_y));

    for (int hour = 0; hour < HEALTH_DAY_HOURS; hour++)
    {
        if (heights[hour] == 0)
        {
            continue;
        }

        GRect bar = GRect(area.origin.x + hour * col_w, base_y - heights[hour], col_w > 1 ? col_w - 1 : 1, heights[hour]);
        graphics_context_set_fill_color(gctx->ctx, hour == hour_now ? gctx->color_icon : gctx->color_value);
        graphics_fill_rect(gctx->ctx, bar, 0, GCornerNone);
    }
}

void health_fmt_total(char *out, size_t n, int total)
{
    if (total < 0)
    {
        snprintf(out, n, "--");
        return;
    }

    number_group(out, n, total);
}
