/**
 * @file pointer_style.c
 * @brief Paints the hour pointer in each reel style.
 *
 * Every pointer keeps its own mark to the tail's first 19 pixels, which leaves the status icons and the hour
 * the same clear run on all of them.
 *
 * @ingroup watchface-sidereel
 */
#include "reel_style.h"

#include "panel-kit/engine/panel_engine.h"
#include "screen/chrome.h"
#include "screen/layout.h"
#include "screen/paint.h"
#include "screen/sprockets.h"
#include "settings_schema.h"

/**
 * @addtogroup watchface-sidereel
 * @{
 */

#define TAIL   PENNANT_X
#define MIDDLE (PENNANT_H / 2)
#define BODY_W (PENNANT_SHOULDER - PENNANT_X)
#define TIP_X  (REEL_X + 5) ///< where a full length pointer ends, just inside the current minute's bar

/**
 * @brief The plain pennant: a rectangular body with a triangular tip on the middle line.
 *
 * Its left edge is named one pixel out because gpath_draw_filled insets its edges by a pixel, so
 * PENNANT_X - 1 is what actually paints from PENNANT_X.
 *
 * @param ctx The graphics context.
 * @param color The fill.
 * @param tip_x Where its tip lands.
 */
static void draw_pennant_shape(GContext *ctx, GColor color, int tip_x)
{
    paint_shape(ctx, color,
                (GPoint[]){{TAIL - 1, 0}, {PENNANT_SHOULDER, 0}, {tip_x, MIDDLE}, {PENNANT_SHOULDER, PENNANT_H - 1}, {TAIL - 1, PENNANT_H - 1}}, 5);
}

/** @brief The same shape two pixels in all round, for a pennant that shows the one under it as an outline. */
static void draw_pennant_inside(GContext *ctx, GColor color, int shoulder, int tip_x)
{
    paint_shape(ctx, color,
                (GPoint[]){{TAIL + 1, 2}, {shoulder, 2}, {tip_x, MIDDLE}, {shoulder, PENNANT_H - 3}, {TAIL + 1, PENNANT_H - 3}}, 5);
}

static void draw_film(GContext *ctx, const Chrome *chrome)
{
    draw_pennant_shape(ctx, chrome->pointer, TIP_X);

    // the tail is screened with the panels' own dither and perforated like the strip beside
    // the reel, so the pointer reads as a length of film rather than a plain wedge. both sit
    // inside the straight part of the body, well left of where the taper starts
    panel_checker(ctx, PENNANT_TAIL, chrome->background);
    sprockets_draw(ctx, PENNANT_PERF, chrome->pointer, chrome->background);
}

static void draw_tape_measure(GContext *ctx, const Chrome *chrome)
{
    paint_rounded(ctx, chrome->pointer, GRect(TAIL, 0, BODY_W + 4, PENNANT_H), 3, GCornersAll);
    paint_dot(ctx, chrome->trim, TAIL + 8, 9, 2);
    paint_dot(ctx, chrome->trim, TAIL + 8, PENNANT_H - 10, 2);
    paint_shape(ctx, chrome->accent, (GPoint[]){{PENNANT_SHOULDER + 3, MIDDLE - 6}, {REEL_X, MIDDLE}, {PENNANT_SHOULDER + 3, MIDDLE + 6}}, 3);
}

static void draw_greenbar(GContext *ctx, const Chrome *chrome)
{
    draw_pennant_shape(ctx, chrome->pointer, TIP_X - 3);

    for (int top = 6; top < PENNANT_H - 6; top += 5)
    {
        paint_box(ctx, chrome->trim, TAIL + 4, top, 13, 2);
    }
}

static void draw_metro_line(GContext *ctx, const Chrome *chrome)
{
    paint_rounded(ctx, chrome->pointer, GRect(TAIL, 0, BODY_W, PENNANT_H), 8, GCornersLeft);
    paint_shape(ctx, chrome->pointer, (GPoint[]){{PENNANT_SHOULDER - 2, 0}, {REEL_X - 6, MIDDLE}, {PENNANT_SHOULDER - 2, PENNANT_H - 1}}, 3);
    paint_dot(ctx, chrome->trim, TAIL + 11, MIDDLE, 7);
    paint_dot(ctx, chrome->pointer, TAIL + 11, MIDDLE, 5);
}

static void draw_radio_tuner(GContext *ctx, const Chrome *chrome)
{
    paint_rounded(ctx, chrome->pointer, GRect(TAIL, 0, BODY_W + 1, PENNANT_H), 6, GCornersAll);

    // the speaker holes, three across and five down
    for (int hole = 0; hole < 15; hole++)
    {
        paint_box(ctx, chrome->trim, TAIL + 5 + hole % 3 * 4, 8 + hole / 3 * 6, 2, 2);
    }

    paint_box(ctx, chrome->accent, PENNANT_SHOULDER, MIDDLE - 2, SPROCKET_W + 8, 4);
}

static void draw_neon_grid(GContext *ctx, const Chrome *chrome)
{
    const int last = PENNANT_H - 4;
    GColor stripe = gcolor_equal(chrome->trim, chrome->background) ? chrome->pointer : chrome->trim;

    paint_shape(ctx, chrome->pointer,
                (GPoint[]){{TAIL + 7, 0}, {PENNANT_SHOULDER, 0}, {TIP_X, MIDDLE}, {PENNANT_SHOULDER - 8, PENNANT_H - 1}, {TAIL - 1, PENNANT_H - 1}, {TAIL - 1, 8}}, 6);
    paint_box(ctx, chrome->background, TAIL + 1, 9, 16, PENNANT_H - 12);

    for (int top = 9; top < PENNANT_H - 11; top += 9)
    {
        int foot = top + 12 > last ? last : top + 12;

        paint_shape(ctx, stripe, (GPoint[]){{TAIL + 1, top + 8}, {TAIL + 17, top}, {TAIL + 17, top + 4}, {TAIL + 1, foot}}, 4);
    }
}

static void draw_arcade(GContext *ctx, const Chrome *chrome)
{
    // the corners step in two and then four pixels, and the tip steps down the same way
    paint_box(ctx, chrome->pointer, TAIL + 4, 0, BODY_W - 4, PENNANT_H);
    paint_box(ctx, chrome->pointer, TAIL + 2, 2, BODY_W, PENNANT_H - 4);
    paint_box(ctx, chrome->pointer, TAIL, 4, BODY_W, PENNANT_H - 8);

    for (int step = 0; step * 3 < MIDDLE; step++)
    {
        paint_box(ctx, chrome->pointer, PENNANT_SHOULDER + step * 2, step * 3, 2, PENNANT_H - step * 6);
    }

    // the coin
    paint_box(ctx, chrome->trim, TAIL + 5, 12, 10, 10);
    paint_box(ctx, chrome->pointer, TAIL + 7, 14, 6, 6);
    paint_box(ctx, chrome->trim, TAIL + 9, 16, 2, 2);
}

static void draw_blueprint(GContext *ctx, const Chrome *chrome)
{
    paint_box(ctx, chrome->trim, TAIL, 0, BODY_W, PENNANT_H);
    paint_box(ctx, chrome->pointer, TAIL + 1, 1, BODY_W - 2, PENNANT_H - 2);

    for (int top = 1; top + 17 < PENNANT_H; top += 5)
    {
        paint_line(ctx, chrome->trim, GPoint(TAIL + 1, top + 17), GPoint(TAIL + 17, top + 1));
    }

    paint_box(ctx, chrome->trim, TAIL + 18, 0, 1, PENNANT_H);
    paint_box(ctx, chrome->accent, PENNANT_SHOULDER, MIDDLE - 1, SPROCKET_W, 2);
    paint_shape(ctx, chrome->accent, (GPoint[]){{REEL_X - 4, MIDDLE - 6}, {TIP_X, MIDDLE}, {REEL_X - 4, MIDDLE + 5}}, 3);
}

static void draw_pop_art(GContext *ctx, const Chrome *chrome)
{
    draw_pennant_shape(ctx, GColorBlack, TIP_X);
    draw_pennant_inside(ctx, chrome->pointer, PENNANT_SHOULDER - 2, TIP_X - 4);
    paint_halftone(ctx, chrome->trim, GRect(TAIL + 4, 4, 14, PENNANT_H - 6));
}

static void draw_sonar(GContext *ctx, const Chrome *chrome)
{
    draw_pennant_shape(ctx, chrome->trim, TIP_X);
    draw_pennant_inside(ctx, chrome->pointer, PENNANT_SHOULDER - 1, TIP_X - 3);
    graphics_context_set_fill_color(ctx, chrome->trim);

    for (int radius = 5; radius <= 17; radius += 6)
    {
        graphics_fill_radial(ctx, GRect(TAIL + 2 - radius, MIDDLE - radius, radius * 2, radius * 2), GOvalScaleModeFitCircle, 1, 0,
                             TRIG_MAX_ANGLE / 2);
    }
}

static void draw_ticket_roll(GContext *ctx, const Chrome *chrome)
{
    draw_pennant_shape(ctx, chrome->pointer, TIP_X);

    // the torn end, then the bites and the dashes of the next tear
    for (int bite = 0; bite < 5; bite++)
    {
        paint_dot(ctx, chrome->background, TAIL - 1, (2 * bite + 1) * PENNANT_H / 10, 3);
    }

    paint_dot(ctx, chrome->background, TAIL + 15, -1, 3);
    paint_dot(ctx, chrome->background, TAIL + 15, PENNANT_H, 3);

    for (int top = 6; top < PENNANT_H - 7; top += 6)
    {
        paint_box(ctx, chrome->trim, TAIL + 15, top, 1, 3);
    }

    paint_shape(ctx, chrome->trim,
                (GPoint[]){{TAIL + 8, MIDDLE - 7}, {TAIL + 10, MIDDLE - 2}, {TAIL + 14, MIDDLE}, {TAIL + 10, MIDDLE + 2},
                           {TAIL + 8, MIDDLE + 7}, {TAIL + 6, MIDDLE + 2}, {TAIL + 3, MIDDLE}, {TAIL + 6, MIDDLE - 2}}, 8);
}

static void draw_flight_tape(GContext *ctx, const Chrome *chrome)
{
    GColor inside = gcolor_equal(chrome->trim, chrome->pointer) ? chrome->background : chrome->pointer;

    // a window with a thin edge, and a small arrow out of its side
    paint_box(ctx, chrome->trim, TAIL, 0, BODY_W, PENNANT_H);
    paint_shape(ctx, chrome->trim, (GPoint[]){{PENNANT_SHOULDER - 2, MIDDLE - 12}, {TIP_X, MIDDLE}, {PENNANT_SHOULDER - 2, MIDDLE + 12}}, 3);
    paint_box(ctx, inside, TAIL + 2, 2, BODY_W - 4, PENNANT_H - 4);
    paint_shape(ctx, inside, (GPoint[]){{PENNANT_SHOULDER - 4, MIDDLE - 10}, {TIP_X - 4, MIDDLE}, {PENNANT_SHOULDER - 4, MIDDLE + 10}}, 3);

    // a horizon gauge, sky over ground, with the wings level across it. they fall back to the minutes' own
    // colour where the accent is the pointer's
    GColor wings = gcolor_equal(chrome->accent, chrome->pointer) ? chrome->reel_ink : chrome->accent;

    paint_dot(ctx, chrome->trim, TAIL + 11, MIDDLE, 7);
    paint_dot(ctx, chrome->dim, TAIL + 11, MIDDLE, 6);
    graphics_context_set_fill_color(ctx, chrome->panel);
    graphics_fill_radial(ctx, GRect(TAIL + 5, MIDDLE - 6, 13, 13), GOvalScaleModeFitCircle, 7, -TRIG_MAX_ANGLE / 4, TRIG_MAX_ANGLE / 4);
    paint_box(ctx, wings, TAIL + 6, MIDDLE, 4, 2);
    paint_box(ctx, wings, TAIL + 13, MIDDLE, 4, 2);
}

static void (*const POINTERS[REEL_STYLE_COUNT])(GContext *ctx, const Chrome *chrome) = {
    [REEL_STYLE_FILM] = draw_film,
    [REEL_STYLE_TAPE_MEASURE] = draw_tape_measure,
    [REEL_STYLE_GREENBAR] = draw_greenbar,
    [REEL_STYLE_METRO_LINE] = draw_metro_line,
    [REEL_STYLE_RADIO_TUNER] = draw_radio_tuner,
    [REEL_STYLE_NEON_GRID] = draw_neon_grid,
    [REEL_STYLE_ARCADE] = draw_arcade,
    [REEL_STYLE_BLUEPRINT] = draw_blueprint,
    [REEL_STYLE_POP_ART] = draw_pop_art,
    [REEL_STYLE_SONAR] = draw_sonar,
    [REEL_STYLE_TICKET_ROLL] = draw_ticket_roll,
    [REEL_STYLE_FLIGHT_TAPE] = draw_flight_tape,
};

void reel_style_draw_pointer(GContext *ctx)
{
    POINTERS[sidereel_reel_style()](ctx, theme_chrome());
}

/** @} */
