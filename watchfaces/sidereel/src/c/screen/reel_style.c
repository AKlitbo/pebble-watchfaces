/**
 * @file reel_style.c
 * @brief Paints the strip and the minutes in each reel style.
 *
 * The strip's marks are fractions of a row and repeat every row, so they ride the scroll with the minutes and
 * come to rest in the same place. Film's holes are the exception. They stay put whatever the reel is doing.
 *
 * @ingroup watchface-sidereel
 */
#include "reel_style.h"

#include "panel-kit/engine/panel_engine.h"
#include "screen/chrome.h"
#include "screen/clock_text.h"
#include "screen/layout.h"
#include "screen/paint.h"
#include "screen/sprockets.h"
#include "settings_schema.h"

/**
 * @addtogroup watchface-sidereel
 * @{
 */

// the reel's frame takes in the strip, so these are the frame's own coordinates
#define STRIP_W    SPROCKET_W
#define FRAME_W    (SPROCKET_W + REEL_W)
#define NOW_TOP    (CENTRE_Y - HIGHLIGHT_H / 2)
#define NOW_BOTTOM (NOW_TOP + HIGHLIGHT_H)
#if defined(PBL_ROUND)
#define NOW_W REEL_W
#else
#define NOW_W (REEL_W - HIGHLIGHT_GAP)
#endif

/// how far a strip's marks run either side of the centre, in rows. it covers the screen at both ends of a scroll
#define MARK_ROWS 3

/** @brief The middle of a row on the screen, row 0 being the current minute's. */
static int row_middle(ReelView view, int row)
{
    return CENTRE_Y + REEL_ROW_H * row + view.offset;
}

/** @brief The minute a row shows. The rows reach back no further than an hour, so one turn keeps it positive. */
static int row_minute(ReelView view, int row)
{
    return (view.minute + row + MINUTES_PER_HOUR) % MINUTES_PER_HOUR;
}

/** @brief Whether a row is the one in the bar. Partway through a scroll that passes from the old minute to the new. */
static bool row_is_current(ReelView view, int row)
{
    return row == (view.offset >= REEL_ROW_H / 2 ? -1 : 0);
}

/** @brief Draws one row's digits, a few pixels off centre for a style that prints them more than once. */
static void draw_row(GContext *ctx, ReelView view, int row, int nudge, GColor ink)
{
    // the digits sit 2px above the row's true middle: Teko's descender space makes a
    // dead-centred cap look low against the highlight band
    int top = row_middle(view, row) - REEL_ROW_H / 2 - 2;

    if (top + REEL_ROW_H <= 0 || top >= SCREEN_H)
    {
        return;  // none of the row is on the strip
    }

    char digits[4];
    snprintf(digits, sizeof(digits), "%02d", row_minute(view, row));
    graphics_context_set_text_color(ctx, ink);
    side_draw_centred(ctx, digits, GRect(STRIP_W + nudge, top, REEL_TEXT_W, REEL_ROW_H));
}

static void draw_minutes(GContext *ctx, ReelView view)
{
    const Chrome *chrome = theme_chrome();

    for (int row = REEL_ROW_FIRST; row <= REEL_ROW_LAST; row++)
    {
        draw_row(ctx, view, row, 0, row_is_current(view, row) ? chrome->highlight_ink : chrome->reel_ink);
    }
}

/** @brief Fills the bar behind the current minute. */
static void draw_bar(GContext *ctx)
{
    paint_box(ctx, theme_chrome()->highlight, STRIP_W, NOW_TOP, NOW_W, HIGHLIGHT_H);
}

static void draw_film(GContext *ctx, ReelView view)
{
    const Chrome *chrome = theme_chrome();
    GRect strip = SPROCKET_STRIP;

    strip.origin.x = 0;
    sprockets_draw(ctx, strip, chrome->panel, chrome->background);
    draw_bar(ctx);
    draw_minutes(ctx, view);
}

/** @brief A steel tape: eight ticks to a minute, and a red line across to the current one. */
static void draw_tape_measure(GContext *ctx, ReelView view)
{
    const Chrome *chrome = theme_chrome();
    const int ticks = 8;

    paint_box(ctx, chrome->line, 0, 0, 2, SCREEN_H);

    for (int tick = -MARK_ROWS * ticks; tick <= MARK_ROWS * ticks; tick++)
    {
        int part = tick & (ticks - 1);
        int length = part == 0 ? STRIP_W - 1 : part == 4 ? 12 : part & 1 ? 4 : 8;

        paint_box(ctx, chrome->line, 2, row_middle(view, 0) + tick * REEL_ROW_H / ticks, length, part ? 1 : 2);
    }

    paint_box(ctx, chrome->highlight, STRIP_W - 1, NOW_TOP, NOW_W + 1, HIGHLIGHT_H);
    draw_minutes(ctx, view);

    // the case the tape runs through, above and below the current minute
    paint_box(ctx, chrome->pointer, STRIP_W - 2, NOW_TOP - 4, NOW_W + 2, 4);
    paint_box(ctx, chrome->pointer, STRIP_W - 2, NOW_BOTTOM, NOW_W + 2, 4);
    paint_box(ctx, chrome->accent, 2, CENTRE_Y - 1, STRIP_W + 4, 2);
}

/** @brief Fanfold printer paper: a tint behind every other minute, tractor holes, and a tear line. */
static void draw_greenbar(GContext *ctx, ReelView view)
{
    const Chrome *chrome = theme_chrome();

    for (int row = REEL_ROW_FIRST; row <= REEL_ROW_LAST; row++)
    {
        int top = row_middle(view, row) - REEL_ROW_H / 2;

        if (row_minute(view, row) & 1)
        {
            paint_box(ctx, chrome->dim, STRIP_W, top, REEL_W, REEL_ROW_H);
        }

        for (int hole = 0; hole < 3; hole++)
        {
            int middle = top + (2 * hole + 1) * REEL_ROW_H / 6;

            paint_dot(ctx, chrome->accent2, 8, middle, 5);
            paint_dot(ctx, chrome->background, 8, middle, 4);
        }

        for (int dash = 0; dash < 8; dash++)
        {
            paint_box(ctx, chrome->line, STRIP_W - 2, top + dash * REEL_ROW_H / 8, 1, 3);
        }
    }

    draw_bar(ctx);
    draw_minutes(ctx, view);
}

/** @brief A transit map: a stop for every minute, and a bigger one on the fives. */
static void draw_metro_line(GContext *ctx, ReelView view)
{
    const Chrome *chrome = theme_chrome();
    const int across = STRIP_W / 2;

    paint_rounded(ctx, chrome->highlight, GRect(STRIP_W, NOW_TOP, NOW_W, HIGHLIGHT_H), 7, GCornersAll);
    paint_box(ctx, chrome->line, across - 3, 0, 6, SCREEN_H);

    for (int row = REEL_ROW_FIRST; row <= REEL_ROW_LAST; row++)
    {
        bool current = row_is_current(view, row);
        bool large = current || row_minute(view, row) % 5 == 0;
        int middle = row_middle(view, row);
        GColor ring = current ? chrome->accent : chrome->line;

        paint_dot(ctx, ring, across, middle, large ? 8 : 5);
        paint_dot(ctx, chrome->panel, across, middle, large ? 5 : 3);

        if (large)
        {
            paint_dot(ctx, ring, across, middle, 2);
        }
    }

    draw_minutes(ctx, view);
}

/** @brief A radio dial: five ticks to a minute under a fixed needle, and a glow round the current one. */
static void draw_radio_tuner(GContext *ctx, ReelView view)
{
    const Chrome *chrome = theme_chrome();
    const int ticks = 5;
    const int glow = 6;

    draw_bar(ctx);
    panel_checker(ctx, GRect(STRIP_W, NOW_TOP - glow, NOW_W, glow), chrome->highlight);
    panel_checker(ctx, GRect(STRIP_W, NOW_BOTTOM, NOW_W, glow), chrome->highlight);

    for (int tick = -MARK_ROWS * ticks; tick <= MARK_ROWS * ticks; tick++)
    {
        int top = row_middle(view, 0) + tick * REEL_ROW_H / ticks;

        if (tick % ticks)
        {
            paint_box(ctx, chrome->dim, 4, top, 5, 1);
        }
        else if (row_minute(view, tick / ticks) % 5)
        {
            paint_box(ctx, chrome->line, 2, top - 1, 8, 1);
        }
        else
        {
            paint_box(ctx, chrome->accent, 2, top - 1, 12, 2);
            paint_dot(ctx, chrome->accent, 13, top, 3);
        }
    }

    draw_minutes(ctx, view);
    paint_box(ctx, chrome->accent, 0, CENTRE_Y - 1, STRIP_W + 6, 2);
}

/** @brief Circuit tracks over scan lines, with the current minute's colours pulled apart. */
static void draw_neon_grid(GContext *ctx, ReelView view)
{
    const Chrome *chrome = theme_chrome();

    for (int top = 0; top < SCREEN_H; top += 4)
    {
        paint_box(ctx, chrome->dim, STRIP_W, top, REEL_W, 1);
    }

    paint_box(ctx, chrome->line, 4, 0, 2, SCREEN_H);
    paint_box(ctx, chrome->accent, 11, 0, 1, SCREEN_H);

    for (int row = REEL_ROW_FIRST; row <= REEL_ROW_LAST + 1; row++)
    {
        int middle = row_middle(view, row);
        int between = middle + REEL_ROW_H / 2;

        paint_box(ctx, chrome->accent, 2, middle - 3, 6, 6);
        paint_box(ctx, chrome->panel, 4, middle - 1, 2, 2);
        paint_box(ctx, chrome->line, 6, between, 9, 2);
        paint_box(ctx, chrome->line, 10, between - 2, 4, 6);
    }

    GRect bar = GRect(STRIP_W + 1, NOW_TOP, NOW_W - 2, HIGHLIGHT_H);

    paint_box(ctx, chrome->highlight, bar.origin.x, bar.origin.y, bar.size.w, bar.size.h);
    paint_brackets(ctx, chrome->accent, bar, 8);

    // a mono theme has no second colour to pull out from behind the digits
    if (!gcolor_equal(chrome->accent, chrome->highlight_ink))
    {
        int current = row_is_current(view, 0) ? 0 : -1;

        draw_row(ctx, view, current, -2, chrome->accent2);
        draw_row(ctx, view, current, 2, chrome->accent);
    }

    draw_minutes(ctx, view);
}

/** @brief A ladder from a platform game, with scan lines over every minute but the current one. */
static void draw_arcade(GContext *ctx, ReelView view)
{
    const Chrome *chrome = theme_chrome();
    const int rungs = 6;
    const int left = STRIP_W + 1;
    const int width = NOW_W - 2;

    paint_box(ctx, chrome->line, 2, 0, 3, SCREEN_H);
    paint_box(ctx, chrome->line, STRIP_W - 5, 0, 3, SCREEN_H);

    for (int rung = -MARK_ROWS * rungs; rung < MARK_ROWS * rungs; rung++)
    {
        int top = row_middle(view, 0) + rung * REEL_ROW_H / rungs;

        paint_box(ctx, chrome->line, 5, top, STRIP_W - 10, 3);
        paint_box(ctx, chrome->accent, 5, top, STRIP_W - 10, 1);
    }

    // the menu box round the current minute has its corner pixels knocked off
    paint_box(ctx, chrome->accent, left + 2, NOW_TOP, width - 4, HIGHLIGHT_H);
    paint_box(ctx, chrome->accent, left, NOW_TOP + 2, width, HIGHLIGHT_H - 4);
    paint_box(ctx, chrome->highlight, left + 2, NOW_TOP + 2, width - 4, HIGHLIGHT_H - 4);

    // and a stepped arrow pointing in from each side
    for (int step = 0; step < 3; step++)
    {
        paint_box(ctx, chrome->accent, left + 4 + step * 2, CENTRE_Y - 5 + step * 2, 2, 10 - step * 4);
        paint_box(ctx, chrome->accent, left + width - 6 - step * 2, CENTRE_Y - 5 + step * 2, 2, 10 - step * 4);
    }

    draw_minutes(ctx, view);

    for (int top = 1; top < SCREEN_H; top += 4)
    {
        if (top < NOW_TOP || top >= NOW_BOTTOM)
        {
            paint_box(ctx, chrome->panel, STRIP_W, top, REEL_W, 1);
        }
    }
}

/** @brief A drawing sheet: dots for the grid, a dimension line, and a survey mark on the fives. */
static void draw_blueprint(GContext *ctx, ReelView view)
{
    const Chrome *chrome = theme_chrome();
    const int axis = STRIP_W / 2;
    const int left = STRIP_W + 2;
    const int width = NOW_W - 4;

    graphics_context_set_stroke_color(ctx, chrome->dim);

    for (int top = 10; top < SCREEN_H; top += 12)
    {
        for (int across = STRIP_W + 6; across < FRAME_W; across += 12)
        {
            graphics_draw_pixel(ctx, GPoint(across, top));
        }
    }

    paint_box(ctx, chrome->line, axis, 0, 1, SCREEN_H);

    for (int row = REEL_ROW_FIRST; row <= REEL_ROW_LAST; row++)
    {
        int middle = row_middle(view, row);

        if (row_minute(view, row) % 5 == 0)
        {
            paint_dot(ctx, chrome->line, axis, middle, 6);
            paint_dot(ctx, chrome->panel, axis, middle, 5);
            paint_box(ctx, chrome->line, axis, middle - 8, 1, 17);
            paint_box(ctx, chrome->line, axis - 8, middle, 17, 1);
        }
        else
        {
            paint_line(ctx, chrome->line, GPoint(axis - 4, middle + 4), GPoint(axis + 4, middle - 4));
            paint_box(ctx, chrome->line, axis - 5, middle, 11, 1);
        }
    }

    // the lines round the current minute run on past its corners
    paint_box(ctx, chrome->highlight, left, NOW_TOP, width, HIGHLIGHT_H);
    paint_box(ctx, chrome->accent, STRIP_W - 2, NOW_TOP, NOW_W + 2, 1);
    paint_box(ctx, chrome->accent, STRIP_W - 2, NOW_BOTTOM - 1, NOW_W + 2, 1);
    paint_box(ctx, chrome->accent, left, NOW_TOP - 4, 1, HIGHLIGHT_H + 8);
    paint_box(ctx, chrome->accent, left + width - 1, NOW_TOP - 4, 1, HIGHLIGHT_H + 8);
    draw_minutes(ctx, view);
}

/** @brief A comic page: slanted hatching, a column of print dots, and a crooked bubble with a shadow. */
static void draw_pop_art(GContext *ctx, ReelView view)
{
    const Chrome *chrome = theme_chrome();
    const int dashes = 8;
    const int left = STRIP_W + 2;
    const int right = STRIP_W + NOW_W - 3;

    paint_halftone(ctx, chrome->accent2, GRect(FRAME_W - 18, 0, 18, SCREEN_H));
    paint_box(ctx, chrome->line, 0, 0, 2, SCREEN_H);
    paint_box(ctx, chrome->line, STRIP_W - 2, 0, 2, SCREEN_H);

    for (int dash = -MARK_ROWS * dashes; dash < MARK_ROWS * dashes; dash++)
    {
        int top = row_middle(view, 0) + dash * REEL_ROW_H / dashes;

        paint_line(ctx, chrome->line, GPoint(2, top + 6), GPoint(STRIP_W - 3, top));
    }

    paint_shape(ctx, chrome->accent,
                (GPoint[]){{left + 3, NOW_TOP + 4}, {right + 4, NOW_TOP + 1}, {right + 3, NOW_BOTTOM + 3}, {left + 1, NOW_BOTTOM + 5}}, 4);
    paint_shape(ctx, chrome->highlight,
                (GPoint[]){{left + 1, NOW_TOP + 1}, {right + 1, NOW_TOP - 2}, {right - 1, NOW_BOTTOM}, {left - 1, NOW_BOTTOM + 2}}, 4);
    draw_minutes(ctx, view);
}

/** @brief How far the sonar trace sits from the middle of the strip at a place on the hour's run of reel. */
static int trace_at(int place)
{
    // both waves fit a whole number of times into the hour, so the trace joins up from :59 to :00
    const int hour = MINUTES_PER_HOUR * REEL_ROW_H;
    int32_t slow = sin_lookup(place * 121 % hour * TRIG_MAX_ANGLE / hour) * 4 / TRIG_MAX_RATIO;
    int32_t quick = sin_lookup(place * 367 % hour * TRIG_MAX_ANGLE / hour) * 3 / TRIG_MAX_RATIO;

    return slow + quick;
}

/** @brief A sonar screen: a grid, and a trace down the strip that rides the scroll. */
static void draw_sonar(GContext *ctx, ReelView view)
{
    const Chrome *chrome = theme_chrome();
    const int hour = MINUTES_PER_HOUR * REEL_ROW_H;
    const int middle = STRIP_W / 2;
    int last = middle;

    for (int across = STRIP_W + 16; across < FRAME_W; across += 16)
    {
        paint_box(ctx, chrome->dim, across, 0, 1, SCREEN_H);
    }

    for (int top = 14; top < SCREEN_H; top += 14)
    {
        paint_box(ctx, chrome->dim, STRIP_W, top, REEL_W, 1);
    }

    paint_box(ctx, chrome->dim, middle, 0, 1, SCREEN_H);

    for (int top = 0; top < SCREEN_H; top += 2)
    {
        int across = middle + trace_at((view.minute * REEL_ROW_H - view.offset + top + hour) % hour);
        int from = across < last ? across : last;
        int to = across < last ? last : across;

        paint_box(ctx, chrome->line, from, top, to - from + 1, 2);
        last = across;
    }

    paint_box(ctx, chrome->highlight, STRIP_W + 2, NOW_TOP + 2, NOW_W - 4, HIGHLIGHT_H - 4);
    paint_brackets(ctx, chrome->accent, GRect(STRIP_W + 1, NOW_TOP, NOW_W - 2, HIGHLIGHT_H), 10);
    draw_minutes(ctx, view);
}

/** @brief A roll of raffle tickets, one to a minute, with a bite out of each side along every tear. */
static void draw_ticket_roll(GContext *ctx, ReelView view)
{
    const Chrome *chrome = theme_chrome();
    const int bite = 5;
    const int inset = 4;
    const int height = REEL_ROW_H - 2 * inset - 1;

    for (int row = REEL_ROW_FIRST; row <= REEL_ROW_LAST + 1; row++)
    {
        bool current = row_is_current(view, row);
        int tear = row_middle(view, row) - REEL_ROW_H / 2;
        int top = tear + inset;
        GColor print = current ? chrome->highlight_ink : chrome->line;

        // the current minute's ticket is turned over whole, so the colour rides the scroll with it
        if (current)
        {
            paint_box(ctx, chrome->highlight, 0, tear + 1, FRAME_W, REEL_ROW_H - 1);
        }

        // the stub's serial bars, then the frame printed round the number
        for (int bar = 0; bar < 7; bar++)
        {
            paint_box(ctx, print, 4, tear + 10 + bar * (REEL_ROW_H - 20) / 7, 7, bar % 3 == 1 ? 4 : bar & 1 ? 1 : 2);
        }

        paint_box(ctx, print, STRIP_W + 1, top, NOW_W - 4, 1);
        paint_box(ctx, print, STRIP_W + 1, top + height, NOW_W - 4, 1);
        paint_box(ctx, print, STRIP_W + 1, top, 1, height);
        paint_box(ctx, print, STRIP_W + NOW_W - 4, top, 1, height + 1);

        for (int dash = 0; dash < 7; dash++)
        {
            paint_box(ctx, print, STRIP_W - 3, tear + 4 + dash * (REEL_ROW_H - 4) / 7, 1, 4);
        }
    }

    // the tears go on last, over both of the tickets they join
    for (int row = REEL_ROW_FIRST; row <= REEL_ROW_LAST + 1; row++)
    {
        int tear = row_middle(view, row) - REEL_ROW_H / 2;

        for (int across = bite + 3; across < FRAME_W - bite; across += 6)
        {
            paint_box(ctx, chrome->background, across, tear, 3, 1);
        }

        paint_dot(ctx, chrome->background, 0, tear, bite);
        paint_dot(ctx, chrome->background, FRAME_W - 1, tear, bite);
    }

    draw_minutes(ctx, view);
}

/** @brief A cockpit's altitude scale: sky over ground, a window on the current minute, and a marker on the fives. */
static void draw_flight_tape(GContext *ctx, ReelView view)
{
    const Chrome *chrome = theme_chrome();
    const int ticks = 4;
    const int edge = STRIP_W - 1;

    paint_box(ctx, chrome->dim, 0, CENTRE_Y, FRAME_W, SCREEN_H - CENTRE_Y);
    paint_box(ctx, chrome->line, 0, CENTRE_Y - 1, FRAME_W, 2);
    paint_box(ctx, chrome->line, edge, 0, 1, SCREEN_H);

    for (int tick = -MARK_ROWS * ticks; tick <= MARK_ROWS * ticks; tick++)
    {
        int top = row_middle(view, 0) + tick * REEL_ROW_H / ticks;
        int length = tick % ticks ? tick & 1 ? 4 : 7 : 12;

        paint_box(ctx, chrome->line, edge - length, top - 1, length, tick % ticks ? 1 : 2);
    }

    // the marker is a tab with a notch cut in the side facing the minutes
    for (int row = REEL_ROW_FIRST; row <= REEL_ROW_LAST; row++)
    {
        int middle = row_middle(view, row);

        if (row_minute(view, row) % 5 == 0)
        {
            paint_box(ctx, chrome->accent, 1, middle - 10, 2, 20);

            for (int step = 0; step < 3; step++)
            {
                int length = 8 - step * 2;

                paint_box(ctx, chrome->accent, 3 + step, middle - 10, 1, length);
                paint_box(ctx, chrome->accent, 3 + step, middle + 10 - length, 1, length);
            }
        }
    }

    paint_box(ctx, chrome->line, STRIP_W, NOW_TOP, NOW_W, HIGHLIGHT_H);
    paint_box(ctx, chrome->highlight, STRIP_W + 2, NOW_TOP + 2, NOW_W - 4, HIGHLIGHT_H - 4);
    draw_minutes(ctx, view);
}

static void (*const REELS[REEL_STYLE_COUNT])(GContext *ctx, ReelView view) = {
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

void reel_style_draw(GContext *ctx, ReelView view)
{
    paint_box(ctx, theme_chrome()->panel, 0, 0, FRAME_W, SCREEN_H);
    REELS[sidereel_reel_style()](ctx, view);
}

/** @} */
