/**
 * @file time_month.c
 * @brief The month as a calendar grid with today marked. On a round watch the weeks get their
 * numbers too, with this week on a band.
 * @ingroup gridlock_mod_time
 */
#include "engine/grid_engine.h"
#include "time_month.h"
#include "mosaic/draw/grid_helpers.h"
#include "io/stores/time_store.h"
#include "settings_schema.h"
#include "mosaic/theme.h"
#include "system/settings/settings.h"
#include "system/settings/setting_values.h"
#include "clock/date.h"
#include "clock/weekday.h"
#include "text/text_case.h"
#include <time.h>
#include <stdio.h>

#if defined(PBL_ROUND)
#define DIGIT_H 8       ///< Share Tech Mono 12's digits and capitals
#define DIGIT_IN 4      ///< the empty lines over them in their text box
#define RULE_GAP 2      ///< between the weekday letters and their dotted line, and from that to the first week
#define HEAD_H (DIGIT_H + RULE_GAP * 2 + 1) ///< the letters' row, down to the first week
#define WEEK_W 16       ///< the week numbers' column
#define WEEK_GAP 3      ///< and from that to the days, with a dotted line in it
#define GRID_OUT 3      ///< the grid's gap from the panel's borders
#define CAP_WEEKS 5     ///< how many of them fit at the top or bottom of the watch
#define CAP_COL_W 15    ///< a day's column there
#define CAP_PITCH 9     ///< from one week to the next
/// from the middle of the watch to the first day's column, which centres it with the week numbers
#define CAP_LEFT 44
#define CAP_RING_CLEAR 3 ///< kept between the dotted line and the month's own line, on top of the dotted one's gap

// a month and where its days go
typedef struct
{
    const struct tm *now;
    int first; ///< the weekday the columns start on
    int days;  ///< how many the month has
    int lead;  ///< the empty days before the 1st
    int weeks; ///< how many rows it gets
    int left;  ///< the first day's column
    int top;   ///< the weekday letters' first line
    int col_w; ///< a day's column
    int pitch; ///< from one week to the next
} MonthGrid;

static int grid_height(const MonthGrid *grid)
{
    return HEAD_H + (grid->weeks - 1) * grid->pitch + DIGIT_H;
}

static void draw_word(GridCtx *gctx, const char *text, GColor color, int x, int width, int top)
{
    gh_text(gctx, text, FONT_STM_12, color, GRect(x, top - DIGIT_IN, width, 14), GTextAlignmentCenter);
}

// the ISO number of one of the month's weeks, which goes by its Thursday
static int week_number(const MonthGrid *grid, int week)
{
    const struct tm *now = grid->now;
    int thursday = (4 - grid->first + 7) % 7;
    int yday = now->tm_yday - now->tm_mday + 1 + week * 7 + thursday - grid->lead;
    int year = now->tm_year + 1900;
    int length = date_days_in_month(year, 1) + 337;
    if (yday < 0)
    {
        year--;
        yday += date_days_in_month(year, 1) + 337;
    }
    else if (yday >= length)
    {
        yday -= length;
        year++;
    }
    return date_iso_week(year, yday, 4);
}

// the weeks with their numbers, this week on a band and today on a brighter box
static void draw_grid(GridCtx *gctx, const MonthGrid *grid)
{
    GColor under = theme_background(mosaic_theme());
    GColor bright = gcolor_legible_over(under);
    // days past the last row go in the empty ones before the 1st, the way some wall calendars have them
    int cells = grid->weeks * 7;
    int today = grid->lead + grid->now->tm_mday - 1;
    // a folded day is in a row of another week's, so no row is this week's then
    int this_week = today >= cells ? -1 : today / 7;
    today -= today >= cells ? cells : 0;

    for (int column = 0; column < 7; column++)
    {
        char letter[2] = { weekday_short((column + grid->first) % 7)[0], '\0' };
        draw_word(gctx, letter, gctx->color_subtitle, grid->left + column * grid->col_w, grid->col_w, grid->top);
    }

    int first_y = grid->top + HEAD_H;
    // the band's lines over and under its digits. a short month's weeks are far apart, and past the gap under the
    // dotted line the band would cover it
    int pad = (grid->pitch - DIGIT_H + 1) / 2;
    pad = pad > RULE_GAP ? RULE_GAP : pad;
    int band_y = first_y + today / 7 * grid->pitch - pad;
    int band_h = DIGIT_H + pad * 2;
    if (this_week >= 0)
    {
        graphics_context_set_fill_color(gctx->ctx, gh_band(gctx->color_accent));
        graphics_fill_rect(gctx->ctx, GRect(grid->left, band_y, grid->col_w * 7, band_h), 0, GCornerNone);
    }
    graphics_context_set_fill_color(gctx->ctx, gh_lit(gctx->color_accent));
    graphics_fill_rect(gctx->ctx, GRect(grid->left + today % 7 * grid->col_w, band_y, grid->col_w, band_h), 0, GCornerNone);

    char number[12];
    for (int day = 1; day <= grid->days; day++)
    {
        int cell = grid->lead + day - 1;
        cell -= cell >= cells ? cells : 0;
        GColor ink = cell / 7 == this_week ? bright : gctx->color_value;
        snprintf(number, sizeof(number), "%d", day);
        draw_word(gctx, number, cell == today ? under : ink, grid->left + cell % 7 * grid->col_w, grid->col_w,
                  first_y + cell / 7 * grid->pitch);
    }

    for (int week = 0; week < grid->weeks; week++)
    {
        snprintf(number, sizeof(number), "%d", week_number(grid, week));
        draw_word(gctx, number, week == this_week ? bright : gctx->color_subtitle, grid->left - WEEK_W - WEEK_GAP, WEEK_W,
                  first_y + week * grid->pitch);
    }

    GridCtx dim = *gctx;
    dim.color_accent = gh_dimmed(gctx->color_accent);
    gh_dotted_down(&dim, grid->left - 2, grid->top, grid->top + grid_height(grid));
    gh_dotted_across(gctx, grid->top + DIGIT_H + RULE_GAP);
}

// the month at the top or bottom of the watch, with how far through it is along the ring
static void draw_cap(GridCtx *gctx, MonthGrid *grid)
{
    GColor bright = gcolor_legible_over(theme_background(mosaic_theme()));
    grid_rim_track(gctx, (grid->now->tm_mday - 1) * 100 / (grid->days - 1), gh_dimmed(gctx->color_accent), bright, 0);

    // a sixth week only ever holds the 30th and 31st, so they fold into the first
    grid->weeks = grid->weeks > CAP_WEEKS ? CAP_WEEKS : grid->weeks;
    grid->col_w = CAP_COL_W;
    grid->pitch = CAP_PITCH;
    grid->top = gctx->flat_below ? gctx->bounds.size.h - 1 - GRID_OUT - grid_height(grid) : 1 + GRID_OUT;
    grid->left = gctx->bounds.size.w / 2 - CAP_LEFT;

    gctx->rim += CAP_RING_CLEAR;
    draw_grid(gctx, grid);
    gctx->rim -= CAP_RING_CLEAR;
}

// the month across the middle of the watch, as wide and as tall as the ring and the header leave
static void draw_middle(GridCtx *gctx, MonthGrid *grid)
{
    int from = gctx->headerless || gctx->flat_below ? 1 : gctx->body.origin.y;
    int to = !gctx->headerless && gctx->flat_below ? gctx->body.origin.y + gctx->body.size.h : gctx->bounds.size.h - 1;
    grid->pitch = (to - from - GRID_OUT * 2 - HEAD_H - DIGIT_H) / (grid->weeks - 1);
    grid->top = from + (to - from - grid_height(grid)) / 2;

    int left = 0;
    int right = 0;
    grid_span(gctx, grid->top, grid->top + grid_height(grid), &left, &right);
    grid->col_w = (right - left - PANEL_PAD * 2 - WEEK_W - WEEK_GAP) / 7;
    grid->left = (left + right - grid->col_w * 7 + WEEK_W + WEEK_GAP) / 2;
    draw_grid(gctx, grid);
}
#else
#define MONTH_HEAD_H 11 ///< the letters row height. the day rows split whatever is left
#define MONTH_LINE_H 12 ///< the text boxes are one Share Tech Mono line tall

// the days in seven columns under their weekday letters, with a box behind today
static void draw_square(GridCtx *gctx, const struct tm *t, int first, int days, int lead, int rows)
{
    // seven equal columns centred in the body
    int inner_w = gctx->body.size.w - PANEL_PAD * 2;
    int col_w = inner_w / 7;
    int x0 = gctx->body.origin.x + PANEL_PAD + (inner_w - col_w * 7) / 2;
    int y0 = gctx->body.origin.y;
    int pitch = (gctx->body.size.h - MONTH_HEAD_H) / rows;
    // single letter weekday strip in the caption colour
    for (int col = 0; col < 7; col++)
    {
        char letter[2] = { weekday_short((col + first) % 7)[0], '\0' };
        GRect box = GRect(x0 + col * col_w, y0 - 2, col_w, MONTH_LINE_H);
        gh_text_dots(gctx, letter, FONT_STM_12, gctx->color_subtitle, box, GTextAlignmentCenter);
    }

    for (int day = 1; day <= days; day++)
    {
        int cell = lead + day - 1;
        // the -1 lifts the day rows off the bottom edge so the last week does not ride the border
        GRect box = GRect(x0 + (cell % 7) * col_w, y0 + MONTH_HEAD_H - 1 + (cell / 7) * pitch,
                          col_w, MONTH_LINE_H);

        GColor ink = gctx->color_value;
        if (day == t->tm_mday)
        {
            // fill behind today and flip its number to the background colour. the +3 seats the
            // box on the number rather than riding above it
            graphics_context_set_fill_color(gctx->ctx, gctx->color_value);
            graphics_fill_rect(gctx->ctx, GRect(box.origin.x, box.origin.y + 3, col_w, pitch),
                               0, GCornerNone);
            ink = theme_background(mosaic_theme());
        }

        char num[12];
        snprintf(num, sizeof(num), "%d", day);
        gh_text_dots(gctx, num, FONT_STM_12, ink, box, GTextAlignmentCenter);
    }
}
#endif

static void time_month_body(GridCtx *gctx)
{
    const struct tm *t = time_store_tm();
    int first = mosaic_week_start();
    int days = date_days_in_month(t->tm_year + 1900, t->tm_mon);
    // blank cells before the 1st once the columns start on the configured day
    int lead = (date_first_wday(t->tm_wday, t->tm_mday) - first + 7) % 7;
    int rows = (lead + days + 6) / 7;

#if defined(PBL_ROUND)
    MonthGrid grid = { .now = t, .first = first, .days = days, .lead = lead, .weeks = rows };
    if (gctx->narrow)
    {
        draw_cap(gctx, &grid);
        return;
    }
    draw_middle(gctx, &grid);
#else
    draw_square(gctx, t, first, days, lead, rows);
#endif
}

static const char *time_month_label(ModuleSize size)
{
    // the header names the month being shown rather than the panel
    static char label[12];
    strftime(label, sizeof(label), "%B", time_store_tm());
    text_to_upper(label);
    return label;
}

const ModuleDef mod_time_month_def = {
    .label = "MONTH",
    .get_label = time_month_label,
    .sizes = SZ_2x4,
    .features = FEATURE_TIME,
    .body = time_month_body,
};
