/**
 * @file calendar_countdown.c
 * @brief The "Next Event" panel, drawn at two sizes from the next event that has not ended yet.
 *   2x2  the goal-panel look: the event time up top (big, with a small grey am/pm like the
 *        clock), the title and place below, a date icon bottom-right, and a bar that fills as
 *        the event approaches.
 *   1x4  a single thin line: a grey day code, the accent time, then the title. with no header there
 *        is room for the event after it too.
 * @ingroup gridlock_mod_calendar
 */
#include "engine/grid_engine.h"
#include "calendar_countdown.h"
#include "calendar_format.h"
#include "mosaic/draw/grid_helpers.h"
#include "mosaic/draw/icons.h"
#include "io/stores/calendar_store.h"
#include "settings_schema.h"

#include <time.h>

/// how far ahead the 2x2 countdown bar spans: a full window out the bar reads empty, filling as
/// the event nears and topping out right as it starts
#define COUNTDOWN_WINDOW_S (12 * 60 * 60)

// the 1x4 line height (centred in the short body) and the gap between its segments
#define LINE_H 18
#define SEG_GAP 6

#define PAIR_OUT 4 ///< the two events' gap from the wide edge at the top or bottom of a round watch

// --- 2x2 ---

static void draw_2x2(GridCtx *gctx, const CalendarEvent *event)
{
    // the bar fills as the event approaches: empty a full window out, full at the start
    long remaining = (long)(event->start - time(NULL));
    int progress = 100;
    if (remaining > 0)
    {
        long elapsed = COUNTDOWN_WINDOW_S - remaining;
        if (elapsed < 0)
        {
            elapsed = 0;
        }
        progress = (int)((elapsed * 100) / COUNTDOWN_WINDOW_S);
    }

    if (event->all_day)
    {
        // an all-day event has no clock, so headline the day word (Today / Tomorrow / weekday)
        char day_word[12];
        cal_fmt_time(day_word, sizeof(day_word), event->start, true);
        gh_stat_2x2(gctx, day_word, event->title, event->location, &ICON_DATE_TIME, progress);
    }
    else
    {
        // a timed event headlines the clock time with a small grey am/pm, matching the clock
        struct tm lt = *localtime(&event->start);
        char time_buf[8] = "--:--";
        bool meridiem = gridlock_format_clock(time_buf, sizeof(time_buf), lt.tm_hour, lt.tm_min);
        gh_stat_time_2x2(gctx, time_buf, meridiem ? (lt.tm_hour < 12 ? "AM" : "PM") : NULL,
                         event->title, event->location, &ICON_DATE_TIME, progress);
    }
}

// --- 1x4 ---

static void draw_1x4(GridCtx *gctx, const CalendarEvent *event)
{
    time_t now = time(NULL);
    if (gctx->headerless && cal_upcoming(1, now))
    {
#if defined(PBL_ROUND)
        if (gctx->narrow)
        {
            cal_draw_cap_rows(gctx, PAIR_OUT, 2, now);
            return;
        }
#endif
        cal_draw_agenda_rows(gctx, 2, 1, gctx->bounds.size.h - 1, now);
        return;
    }

#if defined(PBL_ROUND)
    // the ring leaves no room for one line of it at the top or bottom, so the title takes the line by the
    // wide edge, which gives it the most width, and when goes past it
    if (gctx->narrow)
    {
        char when[16];
        char day[4];
        cal_fmt_day_code(day, sizeof(day), event->start);
        char time_buf[12] = "";
        if (!event->all_day)
        {
            cal_fmt_time(time_buf, sizeof(time_buf), event->start, false);
        }
        snprintf(when, sizeof(when), "%s %s", day, time_buf);
        // a title's tails hang under its line, so it keeps a pixel more from a border below it
        int edge = gctx->flat_below ? 4 : 3;
        int near_line = gh_out(gctx, edge, 8);
        int far_line = gh_out(gctx, edge + 14, 8);
        gh_centre_line(gctx, when, gctx->color_subtitle, far_line);
        gh_centre_line(gctx, event->title, gctx->color_value, near_line);
        return;
    }
#endif

    GRect body = gctx->body;
    cal_draw_event_line(gctx, event, FONT_STM_14, SEG_GAP,
                        GRect(body.origin.x + PANEL_PAD, body.origin.y + (body.size.h - LINE_H) / 2,
                              body.size.w - PANEL_PAD * 2, LINE_H));
}

// --- dispatch ---

static void calendar_countdown_body(GridCtx *gctx)
{
    const CalendarEvent *event = cal_upcoming(0, time(NULL));

    // nothing left to come: a placeholder that suits each size
    if (!event)
    {
        if (gctx->size == MSIZE_2x2)
        {
            gh_stat_2x2(gctx, "--", "No Events", "", &ICON_DATE_TIME, 0);
        }
        else
        {
            cal_draw_text(gctx, "--", FONT_STM_14, gctx->color_subtitle,
                          GRect(gctx->body.origin.x + PANEL_PAD, gctx->body.origin.y,
                                gctx->body.size.w - PANEL_PAD * 2, gctx->body.size.h), GTextAlignmentLeft);
        }
        return;
    }

    if (gctx->size == MSIZE_2x2)
    {
        draw_2x2(gctx, event);
    }
    else if (gctx->size == MSIZE_1x4)
    {
        draw_1x4(gctx, event);
    }
}

const ModuleDef mod_calendar_countdown_def = {
    .label = "NEXT EVENT",
    .sizes = SZ_2x2 | SZ_1x4,
    .features = FEATURE_CALENDAR | FEATURE_TIME,  // the minute drops an event once it ends
    .body = calendar_countdown_body
};
