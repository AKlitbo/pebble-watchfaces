/**
 * @file time_month.c
 * @brief The month as a calendar grid with today marked. At the top or bottom of a round watch the
 * weeks get their numbers too.
 * @ingroup gridlock_mod_time
 */
#include "engine/grid_engine.h"
#include "time_month.h"
#include "mosaic/draw/grid_helpers.h"
#include "io/stores/time_store.h"
#include "settings_schema.h"
#include "theme/theme.h"
#include "system/settings/settings.h"
#include "system/settings/setting_values.h"
#include "clock/date.h"
#include "clock/weekday.h"
#include "text/text_case.h"
#include <time.h>
#include <stdio.h>

#define MONTH_HEAD_H 11 ///< the letters row height. the day rows split whatever is left
#define MONTH_LINE_H 12 ///< the text boxes are one Share Tech Mono line tall
#if defined(PBL_ROUND)
#define CAP_WEEKS 5     ///< how many weeks fit at the top or bottom of the watch
#define CAP_COL_W 15    ///< a day's column there
#define CAP_PITCH 9     ///< from one week to the next
#define CAP_DIGIT_H 8   ///< Share Tech Mono 12's digits and capitals
#define CAP_DIGIT_IN 4  ///< the empty lines over them in their text box
#define CAP_RULE_GAP 2  ///< between the weekday letters and their dotted line, and from that to the first week
#define CAP_OUT 3       ///< the grid's gap from the panel's wide edge
/// from the middle of the watch to the first day's column, which centres it with the week numbers
#define CAP_LEFT 44
#define CAP_WEEK_W 16   ///< the week numbers' column
#define CAP_RING_CLEAR 3 ///< kept between the dotted line and the month's own line, on top of the dotted one's gap

static void cap_word(GridCtx *gctx, const char *text, GColor color, int x, int width, int top)
{
    graphics_context_set_text_color(gctx->ctx, color);
    graphics_draw_text(gctx->ctx, text, fonts_get(FONT_STM_12), GRect(x, top - CAP_DIGIT_IN, width, 14), GTextOverflowModeFill,
                       GTextAlignmentCenter, NULL);
}

// the month at the top or bottom of the watch: how far through it is along the ring, and inside that the weeks with
// their numbers, this week on a band and today on a brighter box
static void draw_cap(GridCtx *gctx, const struct tm *now, int first, int days, int lead)
{
    GColor under = theme_background(settings_u8(SETTING_THEME));
    GColor bright = gcolor_legible_over(under);
    GridCtx dim = *gctx;
    dim.color_accent = gh_dimmed(gctx->color_accent);
    grid_rim_track(gctx, (now->tm_mday - 1) * 100 / (days - 1), dim.color_accent, bright);

    // a sixth week only ever holds the 30th and 31st, so they go in the empty days before the 1st, the way some
    // wall calendars have them
    int weeks = (lead + days + 6) / 7;
    weeks = weeks > CAP_WEEKS ? CAP_WEEKS : weeks;
    int head = CAP_DIGIT_H + CAP_RULE_GAP * 2 + 1;
    int height = head + weeks * CAP_PITCH - 1;
    int top = gctx->flat_below ? gctx->bounds.size.h - 1 - CAP_OUT - height : 1 + CAP_OUT;
    int left = gctx->bounds.size.w / 2 - CAP_LEFT;
    int today = lead + now->tm_mday - 1;
    // a folded day is in a row of another week's, so no row is this week's then
    int this_week = today >= CAP_WEEKS * 7 ? -1 : today / 7;
    today -= today >= CAP_WEEKS * 7 ? CAP_WEEKS * 7 : 0;

    for (int column = 0; column < 7; column++)
    {
        char letter[2] = { weekday_short((column + first) % 7)[0], '\0' };
        cap_word(gctx, letter, gctx->color_subtitle, left + column * CAP_COL_W, CAP_COL_W, top);
    }

    int band_y = top + head + today / 7 * CAP_PITCH - 1;
    if (this_week >= 0)
    {
        graphics_context_set_fill_color(gctx->ctx, gh_band(gctx->color_accent));
        graphics_fill_rect(gctx->ctx, GRect(left, band_y, CAP_COL_W * 7, CAP_PITCH + 1), 0, GCornerNone);
    }
    graphics_context_set_fill_color(gctx->ctx, gh_lit(gctx->color_accent));
    graphics_fill_rect(gctx->ctx, GRect(left + today % 7 * CAP_COL_W, band_y, CAP_COL_W, CAP_PITCH + 1), 0, GCornerNone);

    char number[12];
    for (int day = 1; day <= days; day++)
    {
        int cell = lead + day - 1;
        cell -= cell >= CAP_WEEKS * 7 ? CAP_WEEKS * 7 : 0;
        GColor ink = cell / 7 == this_week ? bright : gctx->color_value;
        snprintf(number, sizeof(number), "%d", day);
        cap_word(gctx, number, cell == today ? under : ink, left + cell % 7 * CAP_COL_W, CAP_COL_W, top + head + cell / 7 * CAP_PITCH);
    }

    // an ISO week is numbered by its Thursday
    int thursday = (4 - first + 7) % 7;
    for (int week = 0; week < weeks; week++)
    {
        int yday = now->tm_yday - now->tm_mday + 1 + week * 7 + thursday - lead;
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
        snprintf(number, sizeof(number), "%d", date_iso_week(year, yday, 4));
        cap_word(gctx, number, week == this_week ? bright : gctx->color_subtitle, left - CAP_WEEK_W - 3, CAP_WEEK_W,
                 top + head + week * CAP_PITCH);
    }

    gh_dotted_down(&dim, left - 2, top, top + height);
    gctx->rim += CAP_RING_CLEAR;
    gh_dotted_across(gctx, top + CAP_DIGIT_H + CAP_RULE_GAP);
    gctx->rim -= CAP_RING_CLEAR;
}
#endif

static void time_month_body(GridCtx *gctx)
{
    if (gctx->size != MSIZE_2x4)
    {
        return;
    }

    const struct tm *t = time_store_tm();
    int first = gridlock_week_start();
    int days = date_days_in_month(t->tm_year + 1900, t->tm_mon);
    // blank cells before the 1st once the columns start on the configured day
    int lead = (date_first_wday(t->tm_wday, t->tm_mday) - first + 7) % 7;
    int rows = (lead + days + 6) / 7;

#if defined(PBL_ROUND)
    if (gctx->narrow)
    {
        draw_cap(gctx, t, first, days, lead);
        return;
    }
#endif

    GFont font = fonts_get(FONT_STM_12);

    // seven equal columns centred in the body
    int inner_w = gctx->body.size.w - PANEL_PAD * 2;
    int col_w = inner_w / 7;
    int x0 = gctx->body.origin.x + PANEL_PAD + (inner_w - col_w * 7) / 2;
    int y0 = gctx->body.origin.y;
    int pitch = (gctx->body.size.h - MONTH_HEAD_H) / rows;
    // single letter weekday strip in the caption colour
    graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
    for (int col = 0; col < 7; col++)
    {
        char letter[2] = { weekday_short((col + first) % 7)[0], '\0' };
        GRect box = GRect(x0 + col * col_w, y0 - 2, col_w, MONTH_LINE_H);
        graphics_draw_text(gctx->ctx, letter, font, box,
                           GTextOverflowModeTrailingEllipsis, GTextAlignmentCenter, NULL);
    }

    for (int day = 1; day <= days; day++)
    {
        int cell = lead + day - 1;
        // the -1 lifts the day rows off the bottom edge so the last week does not ride the border
        GRect box = GRect(x0 + (cell % 7) * col_w, y0 + MONTH_HEAD_H - 1 + (cell / 7) * pitch,
                          col_w, MONTH_LINE_H);

        if (day == t->tm_mday)
        {
            // fill behind today and flip its number to the background colour. the +3 seats the
            // box on the number rather than riding above it
            graphics_context_set_fill_color(gctx->ctx, gctx->color_value);
            graphics_fill_rect(gctx->ctx, GRect(box.origin.x, box.origin.y + 3, col_w, pitch),
                               0, GCornerNone);
            graphics_context_set_text_color(gctx->ctx,
                                            theme_background(settings_u8(SETTING_THEME)));
        }
        else
        {
            graphics_context_set_text_color(gctx->ctx, gctx->color_value);
        }

        char num[12];
        snprintf(num, sizeof(num), "%d", day);
        graphics_draw_text(gctx->ctx, num, font, box,
                           GTextOverflowModeTrailingEllipsis, GTextAlignmentCenter, NULL);
    }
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
