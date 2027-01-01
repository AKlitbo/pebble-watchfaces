/**
 * @file calendar_format.c
 * @brief Formatting shared by the calendar modules. Everything reads the watch's own local
 * clock so the readouts stay right no matter when the phone last synced.
 * @ingroup gridlock_mod_calendar
 */
#include "calendar_format.h"
#include "settings_schema.h"
#include "clock/date.h"
#include "clock/weekday.h"
#include "panel-kit/draw/panel_body.h"
#include "panel-kit/draw/icons.h"
#include "panel-kit/draw/font_metrics.h"
#include "contract/fonts.h"

#include <stdio.h>
#include <string.h>
#include <time.h>

// calendar days from one time to another, so a time later the same day is 0
static int day_diff(time_t from, time_t to)
{
    // a copy, since localtime hands back a buffer it reuses
    struct tm first = *localtime(&from);
    const struct tm *last = localtime(&to);
    return date_days_between(first.tm_year + 1900, first.tm_yday, last->tm_year + 1900, last->tm_yday);
}

void cal_fmt_time(char *out, size_t n, time_t start, bool all_day)
{
    if (!all_day)
    {
        struct tm lt = *localtime(&start);
        // a 12h time gets a compact 'a'/'p' on its end, which keeps an agenda time from reading ambiguously
        const char *ampm = panel_kit_format_clock(out, n, lt.tm_hour, lt.tm_min);
        size_t len = strlen(out);
        if (ampm && len + 1 < n)
        {
            out[len] = ampm[0] == 'A' ? 'a' : 'p';
            out[len + 1] = '\0';
        }
        return;
    }

    // an all-day event has no clock, so name the day it lands on instead
    int days = day_diff(time(NULL), start);
    if (days <= 0)
    {
        snprintf(out, n, "Today");
    }
    else if (days == 1)
    {
        snprintf(out, n, "Tomorrow");
    }
    else
    {
        struct tm lt = *localtime(&start);
        strftime(out, n, "%a", &lt); // short weekday, e.g. "Wed"
    }
}

void cal_fmt_day_code(char *out, size_t n, time_t start)
{
    struct tm lt = *localtime(&start);
    snprintf(out, n, "%s", weekday_short(lt.tm_wday));
}

// the two fixed left columns of an agenda row: a two-letter day code, then the clock time (wide
// enough for a 12h time with the am/pm letter, e.g. "12:32p")
#define CAL_DAY_COL 22
#define CAL_TIME_COL 56

void cal_draw_text(GridCtx *gctx, const char *text, FontId font, GColor color, GRect box,
                   GTextAlignment align)
{
    box = metric_baseline(font, box);
    gh_text_dots(gctx, text, font, color, box, align);
}

// draws one piece of an event's line and moves the line's start past it
static void draw_segment(GridCtx *gctx, const char *text, FontId font, GColor color, int gap, GRect *line)
{
    cal_draw_text(gctx, text, font, color, *line, GTextAlignmentLeft);
    int taken = gh_text_w(text, font) + gap;
    line->origin.x += taken;
    line->size.w -= taken;
}

void cal_draw_event_line(GridCtx *gctx, const CalendarEvent *event, FontId font, int gap, GRect line)
{
    char day_code[4];
    cal_fmt_day_code(day_code, sizeof(day_code), event->start);
    draw_segment(gctx, day_code, font, gctx->color_subtitle, gap, &line);

    if (!event->all_day)
    {
        char time_buf[12];
        cal_fmt_time(time_buf, sizeof(time_buf), event->start, false);
        draw_segment(gctx, time_buf, font, gctx->color_accent, gap, &line);
    }

    cal_draw_text(gctx, event->title, font, gctx->color_value, line, GTextAlignmentLeft);
}

#define ROW_INK_TOP 4 ///< the empty lines over a row's capitals
#define ROW_INK_H 10  ///< how tall a row's capitals are

#if defined(PBL_ROUND)
#define ROW_BADGE_W 18 ///< a row's day badge
#define ROW_BADGE_H 12 ///< which goes a line past the capitals each way

// draws an event's day in a filled badge
static void draw_badge(GridCtx *gctx, const CalendarEvent *event, GRect badge, GColor color, FontId font, int text_top)
{
    graphics_context_set_fill_color(gctx->ctx, color);
    graphics_fill_rect(gctx->ctx, badge, 0, GCornerNone);

    char day_code[4];
    cal_fmt_day_code(day_code, sizeof(day_code), event->start);
    int text_w = gh_text_w(day_code, font);
    gh_text_dots(gctx, day_code, font, panel_background(),
                 GRect(badge.origin.x + (badge.size.w - text_w + 1) / 2, text_top, text_w + 2, CAL_ROW_H), GTextAlignmentLeft);
}
#endif

/**
 * @brief Draws one agenda row at y: a grey day code, the accent clock time (blank for an all-day
 * event), then the title filling the rest.
 *
 * On a round watch the day goes in a filled badge, and the next event is brighter.
 *
 * @param gctx The grid context.
 * @param event The event to draw.
 * @param body The panel body rect (for the row's left inset and width).
 * @param y The row's top, body-relative already applied by the caller.
 * @param next Whether this is the next event.
 */
static void draw_agenda_row(GridCtx *gctx, const CalendarEvent *event, GRect body, int y, bool next)
{
    int day_x = body.origin.x + PANEL_PAD;
    int time_x = day_x + CAL_DAY_COL;
    int title_x = time_x + CAL_TIME_COL;
    GColor time_ink = gctx->color_accent;
    GColor title_ink = gctx->color_value;

#if defined(PBL_ROUND)
    // the next event is the bright one
    time_ink = next ? gh_lit(time_ink) : time_ink;
    title_ink = next ? gh_lit(title_ink) : title_ink;
    draw_badge(gctx, event, GRect(day_x, y + ROW_INK_TOP - 1, ROW_BADGE_W, ROW_BADGE_H), time_ink, FONT_STM_14,
               metric_baseline(FONT_STM_14, GRect(0, y, 0, 0)).origin.y);
#else
    // the day code leads the row in grey so a glance places the event on its weekday
    (void)next;
    char day_code[4];
    cal_fmt_day_code(day_code, sizeof(day_code), event->start);
    cal_draw_text(gctx, day_code, FONT_STM_14, gctx->color_subtitle,
                  GRect(day_x, y, CAL_DAY_COL, CAL_ROW_H), GTextAlignmentLeft);
#endif

    // the clock time next, in the accent colour. an all-day event leaves this blank since its
    // day code already says when it is
    if (!event->all_day)
    {
        char time_buf[12];
        cal_fmt_time(time_buf, sizeof(time_buf), event->start, false);
        cal_draw_text(gctx, time_buf, FONT_STM_14, time_ink,
                      GRect(time_x, y, CAL_TIME_COL, CAL_ROW_H), GTextAlignmentLeft);
    }

    // the title takes the rest of the row, clipped. an all-day event has no time, so its title
    // shifts left into that slot instead of a gap
    int this_title_x = event->all_day ? time_x : title_x;
    int title_w = body.origin.x + body.size.w - PANEL_PAD - this_title_x;
    cal_draw_text(gctx, event->title, FONT_STM_14, title_ink,
                  GRect(this_title_x, y, title_w, CAL_ROW_H), GTextAlignmentLeft);
}

// how many of the events still to come there are, up to a limit
static int count_upcoming(int limit, time_t now)
{
    int shown = 0;
    while (shown < limit && cal_upcoming(shown, now))
    {
        shown++;
    }
    return shown;
}

void cal_draw_agenda_list(GridCtx *gctx, int rows, int top, time_t now)
{
    int shown = count_upcoming(rows, now);
    for (int row = 0; row < shown; row++)
    {
        draw_agenda_row(gctx, cal_upcoming(row, now), gctx->body, top + row * CAL_ROW_H, row == 0);
    }
}

void cal_draw_agenda_centred(GridCtx *gctx, int rows, int from, int to, time_t now)
{
    int shown = count_upcoming(rows, now);
    int top = from + (to - from - (shown - 1) * CAL_ROW_H - ROW_INK_H) / 2 - ROW_INK_TOP;
    cal_draw_agenda_list(gctx, shown, top, now);
}

#if defined(PBL_ROUND)
#define CAP_PITCH 14    ///< from one row to the next
#define CAP_BADGE_W 16  ///< the day's badge
#define CAP_BADGE_H 10  ///< which is the row's height
/// the empty lines over the capitals in their text box, less the one they sit in from the badge
#define CAP_TEXT_IN 3
#define CAP_WORD_GAP 3  ///< between the badge, the time, and the title
#define CAP_RING_PAD 3  ///< by the ring on the left, on top of its own gap

static void cap_text(GridCtx *gctx, const char *text, GColor color, int x, int right, int top)
{
    gh_text_dots(gctx, text, FONT_STM_12, color, GRect(x, top - CAP_TEXT_IN, right - x, 14), GTextAlignmentLeft);
}

void cal_draw_cap_rows(GridCtx *gctx, int out, int rows, time_t now)
{
    int shown = count_upcoming(rows, now);
    int block = (shown - 1) * CAP_PITCH + CAP_BADGE_H;
    int top = gh_out(gctx, out, block);

    // the calendar goes in the middle of the dome the rows leave
    uint32_t art = icon_corner_res(ICON_DATE_TIME.res);
    GSize size = icon_size(art);
    int free_from = gctx->flat_below ? gctx->rim : top + block;
    int free_to = gctx->flat_below ? top : gctx->bounds.size.h - gctx->rim;
    icon_draw_rect(gctx, art, GRect((gctx->bounds.size.w - size.w) / 2, (free_from + free_to - size.h) / 2, size.w, size.h));

    for (int row = 0; row < shown; row++)
    {
        const CalendarEvent *event = cal_upcoming(row, now);
        int y = top + row * CAP_PITCH;
        int left = 0;
        int right = 0;
        // each row starts and ends by the ring on its own lines, so the badges follow it round
        grid_span(gctx, y, y + CAP_BADGE_H, &left, &right);
        left += CAP_RING_PAD;
        right -= PANEL_PAD;

        // the next event is the bright one
        GColor badge = row == 0 ? gh_lit(gctx->color_accent) : gctx->color_accent;
        draw_badge(gctx, event, GRect(left, y, CAP_BADGE_W, CAP_BADGE_H), badge, FONT_STM_12, y - CAP_TEXT_IN);

        int x = left + CAP_BADGE_W + CAP_WORD_GAP;
        if (!event->all_day)
        {
            char time_buf[12];
            cal_fmt_time(time_buf, sizeof(time_buf), event->start, false);
            cap_text(gctx, time_buf, badge, x, right, y);
            x += gh_text_w(time_buf, FONT_STM_12) + CAP_WORD_GAP;
        }
        cap_text(gctx, event->title, row == 0 ? gh_lit(gctx->color_value) : gctx->color_value, x, right, y);
    }
}
#endif

const CalendarEvent *cal_upcoming(uint8_t index, time_t now)
{
    const CalendarStrip *strip = calendar_store_strip();

    for (uint8_t slot = 0; slot < strip->count; slot++)
    {
        const CalendarEvent *event = &strip->event[slot];
        if (event->end <= now)
        {
            continue;
        }
        if (index == 0)
        {
            return event;
        }
        index--;
    }

    return NULL;
}
