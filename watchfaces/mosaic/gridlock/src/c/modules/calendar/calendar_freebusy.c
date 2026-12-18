/**
 * @file calendar_freebusy.c
 * @brief The Timeline panel, drawn at three sizes around one free/busy strip that buckets the next
 * few hours into cells (accent-filled where an event overlaps, shaded at its real offset in the
 * hour). This is the one family that reads an event's end time, not just its start.
 *   1x4  the strip with the next event named underneath, and the one after it when there is no header.
 *        the top and bottom of a round watch keep to one, since the ring leaves no width for another title.
 *   2x4  the Agenda list with the eight-hour strip on top.
 *   2x2  the next event's time and title with a short four-hour strip below.
 * @ingroup gridlock_mod_calendar
 */
#include "engine/grid_engine.h"
#include "calendar_freebusy.h"
#include "calendar_format.h"
#include "mosaic/draw/grid_helpers.h"
#include "mosaic/draw/icons.h"
#include "io/stores/calendar_store.h"
#include "settings_schema.h"
#include "clock/timeband.h"

#include <stdio.h>
#include <time.h>

// the full strip spans eight hours, the short 2x2 strip four. the strip is BAR_H tall
#define FREEBUSY_HOURS 8
#define NEXT_HOURS 4
#define BAR_H 10

#define CAPTION_PITCH 13 ///< from one 1x4 caption to the next

// gap between the day code, time, and title as they flow across the 1x4 caption
#define CAPTION_GAP 5

// pixel width of a 1x4 caption segment, so the day code, time, and title flow left to right
static int caption_seg_width(const char *text)
{
    return graphics_text_layout_get_content_size(text, fonts_get(FONT_STM_12),
               GRect(0, 0, 1000, 14), GTextOverflowModeFill, GTextAlignmentLeft).w;
}

/** @brief The busy piece of an hour, in minutes, from the first one any event covers to the end of the last. */
typedef struct
{
    uint8_t from;
    uint8_t to; ///< The same as from in a free hour
} BusyHour;

/**
 * @brief Works out when each of the coming hours is busy. All-day events are skipped since they would blanket
 * every hour and leave the strip solid and meaningless.
 *
 * @param busy Filled with the busy piece of each hour.
 * @param hours How many hours to look at, starting at the top of the current hour.
 */
static void find_busy(BusyHour *busy, int hours)
{
    const CalendarStrip *strip = calendar_store_strip();

    // the window opens at the top of the current hour so the cells line up with the clock
    time_t now = time(NULL);
    struct tm *lt = localtime(&now);
    TimeBand band = timeband_from_hour(lt->tm_hour, hours * 60);
    time_t window_start = timeband_window_epoch(band, now, lt->tm_hour * 60 + lt->tm_min);

    // each timed event clipped onto the window once, in minutes past its start. a pinned moment
    // with no length still comes back a minute wide so it draws
    TimeBandSpan spans[CALENDAR_SLOTS_MAX];
    int span_count = 0;
    for (uint8_t i = 0; i < strip->count && span_count < CALENDAR_SLOTS_MAX; i++)
    {
        const CalendarEvent *event = &strip->event[i];
        if (!event->all_day && timeband_clip(band, window_start, event->start, event->end, &spans[span_count]))
        {
            span_count++;
        }
    }

    for (int hour = 0; hour < hours; hour++)
    {
        // from the first minute any event covers to the last, so overlapping events count once and the block
        // sits where the event does. a 4:30 start shades the right half of its hour rather than the left
        int from = 60;
        int to = 0;
        for (int i = 0; i < span_count; i++)
        {
            int start = spans[i].from - hour * 60;
            int end = spans[i].to - hour * 60;
            start = start < 0 ? 0 : start;
            end = end > 60 ? 60 : end;
            if (start < end)
            {
                from = start < from ? start : from;
                to = end > to ? end : to;
            }
        }
        busy[hour] = from < to ? (BusyHour){ .from = from, .to = to } : (BusyHour){ 0, 0 };
    }
}

/**
 * @brief Draws the free/busy strip: `hours` hourly cells across `area`, each outlined, with any busy
 * time shaded at its real offset in the hour.
 *
 * @param gctx The grid context (for the colours and the graphics context).
 * @param area The rect to lay the cells across.
 * @param hours How many hours to span, starting at the top of the current hour.
 */
static void draw_timeline(GridCtx *gctx, GRect area, int hours)
{
    BusyHour busy[FREEBUSY_HOURS];
    find_busy(busy, hours);

    int gap = 1;
    int cell_w = (area.size.w - gap * (hours - 1)) / hours;

    for (int hour = 0; hour < hours; hour++)
    {
        GRect cell = GRect(area.origin.x + hour * (cell_w + gap), area.origin.y, cell_w, area.size.h);
        graphics_context_set_stroke_color(gctx->ctx, gctx->color_subtitle);
        graphics_draw_rect(gctx->ctx, cell);

        if (busy[hour].to > busy[hour].from)
        {
            int fill_x = (cell_w * busy[hour].from) / 60;
            int fill_w = (cell_w * busy[hour].to) / 60 - fill_x;
            if (fill_w < 1)
            {
                fill_w = 1; // a sliver so even a few busy minutes still register
            }
            graphics_context_set_fill_color(gctx->ctx, gctx->color_accent);
            graphics_fill_rect(gctx->ctx, GRect(cell.origin.x + fill_x, cell.origin.y, fill_w, cell.size.h),
                               0, GCornerNone);
        }
    }
}

// --- 1x4: the strip with the next event named underneath ---

#if defined(PBL_ROUND)
#define CAP_OUT 3        ///< the strip's gap from the panel's wide edge at the top or bottom of the watch
#define CAP_STRIP_SHORT_W 150 ///< its width there
#define CAP_STRIP_RIM_W 136   ///< and inside a header on the ring
#define CAP_LIST_OUT 4   ///< a tall panel's events' gap from its wide edge, the same as the Agenda's
#define CAP_ROWS 3       ///< how many of them fit inside its strip under a header, and one more fits without it

// the strip lies along the wide edge, in the middle of the watch
static void draw_cap_strip(GridCtx *gctx, int width)
{
    int x = (gctx->bounds.size.w - width) / 2;
    draw_timeline(gctx, GRect(x, gh_out(gctx, CAP_OUT, BAR_H), width, BAR_H), FREEBUSY_HOURS);
}

#define CAP_LINE_PITCH 12 ///< from one small line to the next, which leaves 4 between their capitals

// the short panel names the next event past the strip, with its time on a line of its own past that, so the
// title gets the wider line. the strip already says when, so the time leaves out the day
static void draw_cap_1x4(GridCtx *gctx)
{
    const CalendarEvent *next = cal_upcoming(0, time(NULL));
    int title_out = CAP_OUT + BAR_H + 4;
    draw_cap_strip(gctx, gctx->rim ? CAP_STRIP_RIM_W : CAP_STRIP_SHORT_W);
    if (!next)
    {
        gh_centre_line(gctx, "Nothing Scheduled", gctx->color_subtitle, gh_out(gctx, title_out, 8));
        return;
    }

    gh_centre_line(gctx, next->title, gctx->color_value, gh_out(gctx, title_out, 8));
    if (!next->all_day)
    {
        char time_buf[12];
        cal_fmt_time(time_buf, sizeof(time_buf), next->start, false);
        gh_centre_line(gctx, time_buf, gctx->color_subtitle, gh_out(gctx, title_out + CAP_LINE_PITCH, 8));
    }
}

// the tall panel's strip rides the ring, which leaves the events the whole width of the wide edge
static void draw_cap_2x4(GridCtx *gctx)
{
    BusyHour busy[FREEBUSY_HOURS];
    RimSpan spans[FREEBUSY_HOURS];
    find_busy(busy, FREEBUSY_HOURS);
    for (int hour = 0; hour < FREEBUSY_HOURS; hour++)
    {
        spans[hour] = (RimSpan){ .from = busy[hour].from, .to = busy[hour].to };
    }
    grid_rim_strip(gctx, spans, FREEBUSY_HOURS);

    time_t now = time(NULL);
    if (!cal_upcoming(0, now))
    {
        gh_centre_line(gctx, "Nothing Scheduled", gctx->color_subtitle, gh_out(gctx, CAP_LIST_OUT + 16, 8));
        return;
    }
    cal_draw_cap_rows(gctx, CAP_LIST_OUT, CAP_ROWS + gctx->headerless, now);
}
#endif

static void draw_1x4(GridCtx *gctx)
{
    GRect body = gctx->body;

    GRect bar = GRect(body.origin.x + PANEL_PAD, body.origin.y + 2, body.size.w - PANEL_PAD * 2, BAR_H);
    draw_timeline(gctx, bar, FREEBUSY_HOURS);

    // name the next event or two under the strip, or say the window is clear
    GRect caption_rect = GRect(bar.origin.x, bar.origin.y + BAR_H, bar.size.w, 14);
    time_t now = time(NULL);
    if (!cal_upcoming(0, now))
    {
        cal_draw_text(gctx, "Nothing Scheduled", FONT_STM_12, gctx->color_subtitle, caption_rect,
                      GTextAlignmentLeft);
        return;
    }

    int lines = gctx->headerless ? 2 : 1;
    for (int line = 0; line < lines && cal_upcoming(line, now); line++)
    {
        const CalendarEvent *event = cal_upcoming(line, now);
        // colour the parts like the Next Event 1x4: a grey day code, the accent time, then the
        // title in the value colour so the event name reads in the vibrant colour
        int x = caption_rect.origin.x;
        int right = caption_rect.origin.x + caption_rect.size.w;

        char day_code[4];
        cal_fmt_day_code(day_code, sizeof(day_code), event->start);
        cal_draw_text(gctx, day_code, FONT_STM_12, gctx->color_subtitle,
                      GRect(x, caption_rect.origin.y, right - x, caption_rect.size.h), GTextAlignmentLeft);
        x += caption_seg_width(day_code) + CAPTION_GAP;

        if (!event->all_day)
        {
            char time_buf[12];
            cal_fmt_time(time_buf, sizeof(time_buf), event->start, false);
            cal_draw_text(gctx, time_buf, FONT_STM_12, gctx->color_accent,
                          GRect(x, caption_rect.origin.y, right - x, caption_rect.size.h), GTextAlignmentLeft);
            x += caption_seg_width(time_buf) + CAPTION_GAP;
        }

        cal_draw_text(gctx, event->title, FONT_STM_12, gctx->color_value,
                      GRect(x, caption_rect.origin.y, right - x, caption_rect.size.h), GTextAlignmentLeft);
        caption_rect.origin.y += CAPTION_PITCH;
    }
}

// --- 2x4: the agenda list with the eight-hour strip on top ---

static void draw_2x4(GridCtx *gctx)
{
    GRect body = gctx->body;
    time_t now = time(NULL);

    // a round watch keeps the same 3 from a border everywhere, so the strip sits as far in as it does in the
    // panels at the top and bottom of the watch
    const int strip_in = PBL_IF_ROUND_ELSE(3, 2);
    GRect bar = GRect(body.origin.x + PANEL_PAD, body.origin.y + strip_in, body.size.w - PANEL_PAD * 2, BAR_H);
    draw_timeline(gctx, bar, FREEBUSY_HOURS);

    int list_top = bar.origin.y + BAR_H + 4;

    if (!cal_upcoming(0, now))
    {
        cal_draw_text(gctx, "Nothing Scheduled", FONT_STM_14, gctx->color_subtitle,
                      GRect(body.origin.x, list_top + 8, body.size.w, 16), GTextAlignmentCenter);
        return;
    }

    // as many events as fit under the strip, so a headerless panel's taller body shows one more
    int rows = (body.origin.y + body.size.h - list_top) / CAL_ROW_H;
    for (int i = 0; i < rows; i++)
    {
        const CalendarEvent *event = cal_upcoming(i, now);
        if (!event)
        {
            break;
        }
        cal_draw_agenda_row(gctx, event, body, list_top + i * CAL_ROW_H);
    }
}

// --- 2x2: the next event with a short four-hour strip ---

static void draw_2x2(GridCtx *gctx)
{
    const CalendarEvent *event = cal_upcoming(0, time(NULL));

    if (!event)
    {
        gh_value_top(gctx, "--", FONT_TEKO_26, 30, 0, -3);
        gh_caption(gctx, "No Events", 24);
        return;
    }

#if defined(PBL_ROUND)
    if (gctx->narrow)
    {
        char when[12];
        struct tm start = *localtime(&event->start);
        bool h12 = false;
        if (event->all_day)
        {
            cal_fmt_time(when, sizeof(when), event->start, true);
        }
        else
        {
            h12 = gridlock_format_clock(when, sizeof(when), start.tm_hour, start.tm_min);
        }
        const GhRow rows[] = { { .kind = GH_ROW_VALUE, .text = when, .unit = h12 ? (start.tm_hour < 12 ? "AM" : "PM") : NULL },
                               { .kind = GH_ROW_LINE, .text = event->title } };
        GRect strip = gh_quarter(gctx, rows, ARRAY_LENGTH(rows), BAR_H, &ICON_DATE_TIME.res, 1, NULL);
        draw_timeline(gctx, strip, NEXT_HOURS);
        return;
    }
#endif

    // the event's clock time (or day word for an all-day event) up top in the same hero size as
    // the Next Event panel, then the title as a caption
    if (event->all_day)
    {
        char day_word[12];
        cal_fmt_time(day_word, sizeof(day_word), event->start, true);
        gh_value_top(gctx, day_word, FONT_TEKO_34, 38, 0, -7);
    }
    else
    {
        // a timed event headlines the clock time with the small grey am/pm, matching Next Event
        struct tm lt = *localtime(&event->start);
        char time_buf[8] = "--:--";
        bool meridiem = gridlock_format_clock(time_buf, sizeof(time_buf), lt.tm_hour, lt.tm_min);
        gh_value_top_time(gctx, time_buf, meridiem, lt.tm_hour < 12, FONT_TEKO_34, 38, -7);
    }
    gh_caption(gctx, event->title, 27);

    // the date icon bottom-right, matching the Next Event panel
    icon_draw(gctx, &ICON_DATE_TIME, GAlignBottomRight, -EDGE_PAD(gctx), -5);

    // the short four-hour strip sits where the Next Event progress bar does: bottom-left, leaving
    // room for the icon on the right (the same width maths draw_progress_bar uses)
    int icon_w = icon_size(ICON_DATE_TIME.res).w;
    int bar_w = gctx->body.size.w - PANEL_PAD * 2 - icon_w - 6;
    if (bar_w > 0)
    {
        GRect bar = grid_anchor(gctx, GSize(bar_w, BAR_H), GAlignBottomLeft, PANEL_PAD + 1, -5);
        draw_timeline(gctx, bar, NEXT_HOURS);
    }
}

// --- dispatch ---

static void calendar_freebusy_body(GridCtx *gctx)
{
#if defined(PBL_ROUND)
    if (gctx->narrow && gctx->size == MSIZE_1x4)
    {
        draw_cap_1x4(gctx);
        return;
    }
    if (gctx->narrow && gctx->size == MSIZE_2x4)
    {
        draw_cap_2x4(gctx);
        return;
    }
#endif

    if (gctx->size == MSIZE_1x4)
    {
        draw_1x4(gctx);
    }
    else if (gctx->size == MSIZE_2x4)
    {
        draw_2x4(gctx);
    }
    else if (gctx->size == MSIZE_2x2)
    {
        draw_2x2(gctx);
    }
}

const ModuleDef mod_calendar_freebusy_def = {
    .label = "TIMELINE",
    .sizes = SZ_1x4 | SZ_2x4 | SZ_2x2,
    .features = FEATURE_CALENDAR | FEATURE_TIME,  // the minute drops an event once it ends
    .theme_alias = MOD_CALENDAR_COUNTDOWN, // borrow the Calendar group's colour
    .body = calendar_freebusy_body
};
