/**
 * @file paint.c
 * @brief The small shapes the reel styles and the hour pointers are built from.
 *
 * @ingroup watchface-sidereel
 */
#include "paint.h"

/**
 * @addtogroup watchface-sidereel
 * @{
 */

#define BRACKET_THICK  2
#define HALFTONE_DOT   2
#define HALFTONE_PITCH 4

void paint_box(GContext *ctx, GColor color, int left, int top, int width, int height)
{
    graphics_context_set_fill_color(ctx, color);
    graphics_fill_rect(ctx, GRect(left, top, width, height), 0, GCornerNone);
}

void paint_rounded(GContext *ctx, GColor color, GRect area, int radius, GCornerMask corners)
{
    graphics_context_set_fill_color(ctx, color);
    graphics_fill_rect(ctx, area, radius, corners);
}

void paint_dot(GContext *ctx, GColor color, int x, int y, int radius)
{
    graphics_context_set_fill_color(ctx, color);
    graphics_fill_circle(ctx, GPoint(x, y), radius);
}

void paint_line(GContext *ctx, GColor color, GPoint from, GPoint to)
{
    graphics_context_set_stroke_color(ctx, color);
    graphics_context_set_stroke_width(ctx, 1);
    graphics_draw_line(ctx, from, to);
}

void paint_shape(GContext *ctx, GColor color, GPoint *points, int count)
{
    GPath path = {.num_points = count, .points = points};

    graphics_context_set_fill_color(ctx, color);
    gpath_draw_filled(ctx, &path);
}

void paint_brackets(GContext *ctx, GColor color, GRect area, int arm)
{
    int right = area.origin.x + area.size.w;
    int bottom = area.origin.y + area.size.h;

    for (int corner = 0; corner < 4; corner++)
    {
        bool on_right = corner & 1;
        bool on_bottom = corner & 2;

        paint_box(ctx, color, on_right ? right - arm : area.origin.x, on_bottom ? bottom - BRACKET_THICK : area.origin.y,
                  arm, BRACKET_THICK);
        paint_box(ctx, color, on_right ? right - BRACKET_THICK : area.origin.x, on_bottom ? bottom - arm : area.origin.y,
                  BRACKET_THICK, arm);
    }
}

void paint_halftone(GContext *ctx, GColor color, GRect area)
{
    for (int row = 0; row < area.size.h / HALFTONE_PITCH; row++)
    {
        for (int across = row & 1 ? HALFTONE_DOT : 0; across + HALFTONE_DOT <= area.size.w; across += HALFTONE_PITCH)
        {
            paint_box(ctx, color, area.origin.x + across, area.origin.y + row * HALFTONE_PITCH, HALFTONE_DOT, HALFTONE_DOT);
        }
    }
}

/** @} */
