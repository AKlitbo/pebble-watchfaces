/**
 * @file composite_datetime.c
 * @brief The digital clock: the 1x4 bar, the 2x2 block, and a round watch's stacked clock.
 * @ingroup mosaic_mod_composite
 */
#include "engine/grid_engine.h"
#include "composite_datetime.h"
#include "mosaic/draw/grid_helpers.h"
#include "mosaic/draw/icons.h"
#include "io/stores/time_store.h"
#include "io/stores/system_store.h"
#include "system/settings/settings.h"
#include "settings_schema.h"
#include "theme/theme.h"
#include "ui/fonts.h"
#include "text/text_case.h"
#include "mosaic/draw/metrics.h"
#include <string.h>
#include <stdio.h>

// the formatted date only changes at midnight (or when the format setting changes) so build it
// once and reuse it. strftime plus the upcasing on every repaint is wasted work otherwise
static const char *cached_date(const struct tm *tick)
{
    static char s_date[32];
    static char s_fmt[24] = "";
    static int  s_yday = -1;

    const char *fmt = settings_str(SETTING_DATE_FORMAT);
    if (tick->tm_yday != s_yday || strcmp(fmt, s_fmt) != 0)
    {
        strftime(s_date, sizeof(s_date), fmt, tick);
        text_to_upper(s_date);
        s_yday = tick->tm_yday;
        strncpy(s_fmt, fmt, sizeof(s_fmt) - 1);
        s_fmt[sizeof(s_fmt) - 1] = '\0';
    }
    return s_date;
}

#if defined(PBL_ROUND)
#define BAR_DATE_W 48    ///< the 1x4 bar's date block, wide enough for a month and a day, so the weekday goes over them
#define BAR_DATE_TOP 9   ///< the first line of the date's two
#define BAR_DATE_END 34  ///< the line after their last
#define BAR_ICON_TOP 5   ///< where the Bluetooth icon starts when the am/pm goes under it
#define BAR_AM_TOP 23    ///< where the am/pm's text box starts
#else
#define BAR_DATE_W 44    ///< the 1x4 bar's date block, wide enough for a weekday and a month
#endif

// the 1x4 bar: Bluetooth top left, the big clock on the right, the date block on the left. the
// engine has already drawn the border and handed over the full tile (this size is headerless)
static void draw_bar(GridCtx *gctx)
{
    GContext *ctx = gctx->ctx;
    GColor value = gctx->color_value;
    GColor subtitle = gctx->color_subtitle;

    const struct tm *tick = time_store_tm();
    char time_buf[8] = "--:--";
    bool meridiem = gridlock_format_clock(time_buf, sizeof(time_buf), tick->tm_hour, tick->tm_min);
    const char *date_buf = cached_date(tick);

#if !defined(PBL_ROUND)
    // top left corner is the Bluetooth icon (shared cache, freed by icons_cleanup)
    GBitmap *glyph = icon_get(system_store_bluetooth() ? RESOURCE_ID_ICON_CONNECTION_BLUETOOTH_ON
                                                       : RESOURCE_ID_ICON_CONNECTION_BLUETOOTH_OFF);
    if (glyph)
    {
        GRect dst = grid_anchor(gctx, gbitmap_get_bounds(glyph).size, GAlignTopLeft, 2, 5);
        blit_tinted(gctx, glyph, dst);
    }
#endif

    // measure the time text first
    GSize ts = graphics_text_layout_get_content_size(time_buf, fonts_get(FONT_TEKO_54), GRect(0, 0, gctx->body.size.w, 42), GTextOverflowModeFill, GTextAlignmentLeft);
    int am_w = 0;
    if (meridiem)
    {
        bool is_am = tick->tm_hour < 12;
        am_w = graphics_text_layout_get_content_size(is_am ? "AM" : "PM", fonts_get(FONT_STM_12), GRect(0, 0, 30, 14), GTextOverflowModeFill, GTextAlignmentLeft).w;
    }

    int gap = 0; // Teko font has ~3px built-in right padding, so 0 gap = 3px visual gap
    int total_w = ts.w + gap + am_w;

    // right block the big clock, vertically centred visually
    // nudged an extra 1px left to ensure exactly 4px visual padding from the right edge
    GRect time_rect = grid_anchor(gctx, GSize(total_w, 42), GAlignRight, -PANEL_PAD - 1, -16);
    int date_x = gctx->body.origin.x + 17;
#if defined(PBL_ROUND)
    // a round watch's bar is wide enough to keep the time in the middle of the watch, with the date in the
    // middle of what is left on one side and the link and the am/pm on the other
    int left = 0;
    int right = 0;
    grid_span(gctx, gctx->body.origin.y, gctx->body.origin.y + gctx->body.size.h, &left, &right);
    int mid = gctx->bounds.size.w / 2;
    time_rect.origin.x = mid - ts.w / 2 + 1;
    time_rect.size.w = ts.w + 2;
    // the bar's corners are cut off past the date's two lines, so only those lines count for it
    int date_left = 0;
    int date_right = 0;
    grid_span(gctx, gctx->body.origin.y + BAR_DATE_TOP, gctx->body.origin.y + BAR_DATE_END, &date_left, &date_right);
    date_x = date_left + (time_rect.origin.x - date_left - BAR_DATE_W) / 2;
    int side = (time_rect.origin.x + ts.w + right) / 2;
    bool quiet = quiet_time_is_active();
    GSize link = icon_size(RESOURCE_ID_ICON_CONNECTION_BLUETOOTH_ON_LG);
    GSize mute = quiet ? icon_size(RESOURCE_ID_ICON_SYSTEM_VOLUME_MUTED) : GSizeZero;
    int marks_x = side - (link.w + mute.w) / 2;
    int marks_y = gctx->body.origin.y + (meridiem ? BAR_ICON_TOP : (gctx->body.size.h - link.h) / 2);
    icon_draw_rect(gctx, icon_quarter_res(system_store_bluetooth() ? RESOURCE_ID_ICON_CONNECTION_BLUETOOTH_ON
                                                                   : RESOURCE_ID_ICON_CONNECTION_BLUETOOTH_OFF),
                   GRect(marks_x, marks_y, link.w, link.h));
    if (quiet)
    {
        icon_draw_rect(gctx, RESOURCE_ID_ICON_SYSTEM_VOLUME_MUTED,
                       GRect(marks_x + link.w, marks_y + (link.h - mute.h) / 2, mute.w, mute.h));
    }
#endif

    // the time drawn
    graphics_context_set_text_color(ctx, value);
    graphics_draw_text(ctx, time_buf, fonts_get(FONT_TEKO_54), time_rect,
                       GTextOverflowModeFill, GTextAlignmentLeft, NULL);

    if (meridiem)
    {
        bool is_am = tick->tm_hour < 12;
        // am/pm sits flush against the time text's bounding box (which has 3px visual padding)
        GRect am_rect = time_rect;
        am_rect.origin.x += ts.w + gap;
        am_rect.size.w = am_w;
        am_rect.size.h = 14;

        const FontMetric *vm = metric_for(FONT_TEKO_54);
        const FontMetric *tm = metric_for(FONT_STM_12);
        // its foot goes a pixel above the big text's
        am_rect.origin.y = time_rect.origin.y + vm->top_pad + vm->cap_h - (tm->top_pad + tm->cap_h) - 1;
#if defined(PBL_ROUND)
        am_rect.origin = GPoint(side - am_w / 2, gctx->body.origin.y + BAR_AM_TOP);
#endif

        graphics_context_set_text_color(ctx, subtitle);
        graphics_draw_text(ctx, is_am ? "AM" : "PM", fonts_get(FONT_STM_12), am_rect, GTextOverflowModeFill, GTextAlignmentLeft, NULL);
    }

    // left block the date
    GRect date_rect = GRect(date_x, gctx->body.origin.y + 5, BAR_DATE_W, 34);
    FontId date_font = FONT_STM_14;
    GSize date_size = graphics_text_layout_get_content_size(date_buf, fonts_get(date_font), date_rect, GTextOverflowModeWordWrap, GTextAlignmentCenter);

    if (date_size.h > date_rect.size.h)
    {
        date_font = FONT_STM_12;
        date_size = graphics_text_layout_get_content_size(date_buf, fonts_get(date_font), date_rect, GTextOverflowModeWordWrap, GTextAlignmentCenter);
    }

    if (date_size.h > date_rect.size.h)
    {
        date_size.h = date_rect.size.h; // cap it to strictly respect the padded box
    }

    date_rect.origin.y += (date_rect.size.h - date_size.h) / 2 - 2;

    graphics_context_set_text_color(ctx, value);
    graphics_draw_text(ctx, date_buf, fonts_get(date_font), date_rect,
                       GTextOverflowModeWordWrap, GTextAlignmentCenter, NULL);
}

#if defined(PBL_ROUND)
#define CAP_VALUE_H 46   ///< the box Teko 46's digits sit in
#define CAP_INK_TOP 17   ///< the digits' first line in that box
#define CAP_INK_H 29     ///< how tall the digits are
#define CAP_EDGE 4       ///< from the cell's wide edge to the digits, its border and then the gap
#define CAP_DATE_GAP 4   ///< between the digits and the date
#define CAP_SIDE_GAP 4   ///< between the digits and what sits either side of them
#define CAP_AM_H 8       ///< how tall the am/pm is
#define CAP_RING_PAD 2   ///< kept by the ring on top of the gap grid_span keeps, which makes it 3px like a border

// the Bluetooth icon at its largest
static uint32_t link_mark(void)
{
    return icon_quarter_res(system_store_bluetooth() ? RESOURCE_ID_ICON_CONNECTION_BLUETOOTH_ON
                                                     : RESOURCE_ID_ICON_CONNECTION_BLUETOOTH_OFF);
}

// draws an icon by its own pixels, with a corner of them at a point. the corner is the right or the left one,
// and the bottom or the top one
static void draw_mark(GridCtx *gctx, uint32_t res, GPoint corner, bool from_right, bool from_bottom)
{
    GSize size = icon_size(res);
    IconMargins trim = icon_margins(res);
    int x = from_right ? corner.x - size.w + trim.e : corner.x - trim.w;
    int y = from_bottom ? corner.y - size.h + trim.s : corner.y - trim.n;
    icon_draw_rect(gctx, res, GRect(x, y, size.w, size.h));
}

/**
 * @brief Draws a mark in the corner of the top or bottom time panel, level with the foot of the digits and as
 * close to the ring as its own lines let it go.
 *
 * @param gctx The grid context.
 * @param res The mark.
 * @param ink The digits' first line with ink on it.
 * @param right True for the right corner.
 */
static void corner_mark(GridCtx *gctx, uint32_t res, int ink, bool right)
{
    GSize size = icon_size(res);
    IconMargins trim = icon_margins(res);
    int art_h = size.h - trim.n - trim.s;
    int top = gctx->flat_below ? ink + CAP_INK_H - art_h : ink;
    int left = 0;
    int end = 0;
    grid_span(gctx, top, top + art_h, &left, &end);
    draw_mark(gctx, res, GPoint(right ? end - CAP_RING_PAD : left + CAP_RING_PAD, top), right, false);
}

/**
 * @brief The 1x4 in the top or bottom row of a round watch, where the bar is wider than the ring.
 *
 * The digits sit along the wide edge with the Bluetooth icon and the am/pm either side of them, and
 * the date goes past them, where the ring has narrowed.
 *
 * @param gctx The grid context.
 */
static void draw_cap(GridCtx *gctx)
{
    const struct tm *tick = time_store_tm();
    char time_buf[8] = "--:--";
    bool meridiem = gridlock_format_clock(time_buf, sizeof(time_buf), tick->tm_hour, tick->tm_min);
    int width = gctx->bounds.size.w;
    int height = gctx->bounds.size.h;
    int ink = gctx->flat_below ? height - CAP_EDGE - CAP_INK_H : CAP_EDGE;

    int time_w = graphics_text_layout_get_content_size(time_buf, fonts_get(FONT_TEKO_46), GRect(0, 0, width, CAP_VALUE_H),
                                                       GTextOverflowModeFill, GTextAlignmentLeft).w;
    graphics_context_set_text_color(gctx->ctx, gctx->color_value);
    graphics_draw_text(gctx->ctx, time_buf, fonts_get(FONT_TEKO_46), GRect(0, ink - CAP_INK_TOP, width, CAP_VALUE_H),
                       GTextOverflowModeFill, GTextAlignmentCenter, NULL);

    // the am/pm stands by the digits. the Bluetooth icon goes in the corner on the left, by the ring and level with
    // the foot of the digits, and Quiet Time's speaker the same way on the right
    int right = (width + time_w) / 2 + CAP_SIDE_GAP;
    graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
    if (meridiem)
    {
        graphics_draw_text(gctx->ctx, tick->tm_hour < 12 ? "AM" : "PM", fonts_get(FONT_STM_12),
                           GRect(right, (gctx->flat_below ? ink + CAP_INK_H - CAP_AM_H : ink) - 4, 20, 14),
                           GTextOverflowModeFill, GTextAlignmentLeft, NULL);
    }
    corner_mark(gctx, link_mark(), ink, false);
    if (quiet_time_is_active())
    {
        corner_mark(gctx, RESOURCE_ID_ICON_SYSTEM_VOLUME_MUTED, ink, true);
    }

    graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
    int date_y = gctx->flat_below ? ink - CAP_DATE_GAP - 12 : ink + CAP_INK_H + CAP_DATE_GAP - 3;
    graphics_draw_text(gctx->ctx, cached_date(tick), fonts_get(FONT_STM_12), GRect(0, date_y, width, 14),
                       GTextOverflowModeFill, GTextAlignmentCenter, NULL);
}
#endif

#if defined(PBL_ROUND)
#define SQ_EDGE 3        ///< from a border to the nearest thing
#define SQ_ROW_EDGE 6    ///< from a border to the date in the middle of the watch, whose icons are taller than it
#define SQ_GAP 3         ///< between the time, the dotted line, and the date in a corner
#define SQ_BAR_H 5       ///< the minute bar in the middle of the watch
#define SQ_SPINE 4       ///< from the cell's side by the middle of the watch, 3 clear of its border
#define SQ_MARK_IN 12    ///< from the minute line to a corner's icons, where both of them clear it
#define SQ_MARK_GAP 4    ///< between the two icons
#define SQ_MARK_H 13     ///< the row they share in a stacked corner, as tall as the speaker
#define SQ_CAP_H 8       ///< Share Tech Mono 12's capitals
#define SQ_BIG_CAP_H 10  ///< and Share Tech Mono 14's
#define SQ_WORD_IN 4     ///< the empty lines over either in its text box
#define SQ_STACK_H 27    ///< Teko 42's digits, which the stacked time is in
#define SQ_STACK_IN 16   ///< the empty lines over them
#define SQ_STACK_GAP 4   ///< between the hour and the minutes
#define SQ_RIM_CLEAR 3   ///< kept between a dotted line and the minute line, on top of the dotted one's own gap

/** @brief What the 2x2 and the stacked clock both show, and the lines they have under the header. */
typedef struct
{
    const struct tm *now;
    const char *ampm; ///< NULL in 24 hour time
    int  first;       ///< the first free line
    int  last;        ///< the line after the last
    bool low;         ///< the time goes at the foot, by the wide edge in a corner and by the header in the middle
} SquareTime;

static SquareTime square_time(const GridCtx *gctx, const struct tm *now, const char *ampm)
{
    bool headed = gctx->level && !gctx->headerless;
    return (SquareTime){
        .now = now,
        .ampm = ampm,
        .first = headed && !gctx->flat_below ? gctx->body.origin.y : 1,
        .last = headed && gctx->flat_below ? gctx->body.origin.y + gctx->body.size.h : gctx->bounds.size.h - 1,
        .low = gctx->flat_below,
    };
}

static int word_w(const char *text, FontId font)
{
    return graphics_text_layout_get_content_size(text, fonts_get(font), GRect(0, 0, 1000, 60), GTextOverflowModeFill,
                                                 GTextAlignmentLeft).w;
}

static void draw_word(GridCtx *gctx, const char *text, FontId font, GColor color, int x, int y)
{
    graphics_context_set_text_color(gctx->ctx, color);
    graphics_draw_text(gctx->ctx, text, fonts_get(font), GRect(x, y, 140, 60), GTextOverflowModeFill, GTextAlignmentLeft, NULL);
}

// where something this far from the end the time is at starts
static int square_y(const SquareTime *square, int out, int height)
{
    return square->low ? square->last - out - height : square->first + out;
}

// how far through the hour it is: a line round the ring in a corner, and a bar against the header in the middle.
// returns how far from its end the time can start
static int draw_minutes(GridCtx *gctx, const SquareTime *square)
{
    GColor bright = gcolor_legible_over(theme_background(settings_u8(SETTING_THEME)));
    int minute = square->now->tm_min;
    if (!gctx->level)
    {
        grid_rim_track(gctx, minute * 100 / 60, gh_dimmed(gctx->color_accent), bright);
        return SQ_EDGE;
    }

    int y = square_y(square, SQ_EDGE, SQ_BAR_H);
    int left = 0;
    int right = 0;
    grid_span(gctx, y, y + SQ_BAR_H, &left, &right);
    left = gctx->spine_right ? left + CAP_RING_PAD : SQ_SPINE;
    right = gctx->spine_right ? gctx->bounds.size.w - SQ_SPINE : right - CAP_RING_PAD;
    graphics_context_set_stroke_color(gctx->ctx, gctx->color_accent);
    graphics_draw_rect(gctx->ctx, GRect(left, y, right - left, SQ_BAR_H));
    graphics_context_set_fill_color(gctx->ctx, gctx->color_accent);
    graphics_fill_rect(gctx->ctx, GRect(left, y, (right - left) * minute / 60, SQ_BAR_H), 0, GCornerNone);
    return SQ_EDGE + SQ_BAR_H;
}

// the Bluetooth icon, and Quiet Time's speaker beside it. x is the side of the first one, and they run away from it
static void draw_marks(GridCtx *gctx, uint32_t link, int x, int middle, bool leftward)
{
    const uint32_t marks[] = { link, quiet_time_is_active() ? RESOURCE_ID_ICON_SYSTEM_VOLUME_MUTED : 0 };
    for (size_t index = 0; index < ARRAY_LENGTH(marks) && marks[index]; index++)
    {
        GSize size = icon_size(marks[index]);
        IconMargins trim = icon_margins(marks[index]);
        int art_h = size.h - trim.n - trim.s;
        draw_mark(gctx, marks[index], GPoint(x, middle - art_h / 2), leftward, false);
        int step = size.w - trim.e - trim.w + SQ_MARK_GAP;
        x += leftward ? -step : step;
    }
}

// the side of the panel by the ring, on the lines its icons sit on
static int ring_side(const GridCtx *gctx, int middle)
{
    int left = 0;
    int right = 0;
    grid_span(gctx, middle - SQ_CAP_H, middle + SQ_CAP_H, &left, &right);
    return gctx->spine_right ? left + CAP_RING_PAD : right - CAP_RING_PAD;
}

// the time on one line with the date past a dotted one
static void draw_lined(GridCtx *gctx, const SquareTime *square, const char *time_buf)
{
    static const struct
    {
        FontId  font;
        uint8_t size;
        uint8_t ink_top;
        uint8_t ink_h;
    } sizes[] = { { FONT_TEKO_46, 46, 17, 29 }, { FONT_TEKO_42, 42, 16, 27 }, { FONT_TEKO_34, 34, 12, 22 }, { FONT_TEKO_26, 26, 9, 17 } };

    int from = draw_minutes(gctx, square);
    const char *date = cached_date(square->now);
    int date_h = SQ_CAP_H;
    FontId date_font = FONT_STM_12;

    // the middle has lines to spare, which go between the rows
    int gap = SQ_GAP;
    if (gctx->level)
    {
        gap = (square->last - square->first - from - sizes[0].ink_h - 1 - SQ_BIG_CAP_H - SQ_ROW_EDGE) / 3;
        from += gap;
    }

    // the biggest time that clears the ring with the am/pm after it
    // the am/pm ends on an M, which fills its box, so it takes a pixel more
    int am_w = square->ampm ? word_w(square->ampm, FONT_STM_12) + 2 : 0;
    int time_w = 0;
    int y = 0;
    size_t size = 0;
    for (;; size++)
    {
        int left = 0;
        int right = 0;
        y = square_y(square, from, sizes[size].ink_h);
        time_w = word_w(time_buf, sizes[size].font);
        grid_span(gctx, y, y + sizes[size].ink_h, &left, &right);
        if (time_w + am_w + SQ_SPINE <= right - left || size == ARRAY_LENGTH(sizes) - 1)
        {
            break;
        }
    }

    int ink_h = sizes[size].ink_h;
    int x = gctx->spine_right ? gctx->bounds.size.w - SQ_SPINE + 1 - time_w - am_w : gh_spine_x(gctx, time_buf, sizes[size].size, time_w);
    draw_word(gctx, time_buf, sizes[size].font, gctx->color_value, x, y - sizes[size].ink_top);
    if (square->ampm)
    {
        draw_word(gctx, square->ampm, FONT_STM_12, gctx->color_subtitle, x + time_w + 1, y + ink_h - SQ_CAP_H - SQ_WORD_IN);
    }

    int line = square_y(square, from + ink_h + gap, 1);
    gctx->rim += gctx->rim_bar ? SQ_RIM_CLEAR : 0;
    gh_dotted_across(gctx, line);
    gctx->rim -= gctx->rim_bar ? SQ_RIM_CLEAR : 0;

    // in a corner the icons go in the tip. in the middle they share the date's row, out by the ring
    int row = square_y(square, from + ink_h + gap * 2 + 1, SQ_BIG_CAP_H);
    if (gctx->level)
    {
        int middle = row + SQ_BIG_CAP_H / 2;
        draw_marks(gctx, link_mark(), ring_side(gctx, middle), middle, !gctx->spine_right);
        int taken = icon_size(link_mark()).w + SQ_MARK_GAP * 2 +
                    (quiet_time_is_active() ? icon_size(RESOURCE_ID_ICON_SYSTEM_VOLUME_MUTED).w + SQ_MARK_GAP : 0);
        int side = ring_side(gctx, middle);
        int room = (gctx->spine_right ? gctx->bounds.size.w - side : side) - SQ_SPINE - taken;
        if (word_w(date, FONT_STM_14) <= room)
        {
            date_font = FONT_STM_14;
            date_h = SQ_BIG_CAP_H;
        }
    }
    else
    {
        int height = icon_size(link_mark()).h;
        int middle = gctx->rim + SQ_MARK_IN + height / 2;
        draw_marks(gctx, link_mark(), gctx->spine_right ? gctx->bounds.size.w - SQ_SPINE : SQ_SPINE,
                   square->low ? middle : gctx->bounds.size.h - middle, gctx->spine_right);
    }

    int date_w = word_w(date, date_font);
    int date_y = gctx->level ? row + (SQ_BIG_CAP_H - date_h) / 2 : square_y(square, from + ink_h + gap * 2 + 1, date_h);
    draw_word(gctx, date, date_font, gctx->color_subtitle, gctx->spine_right ? gctx->bounds.size.w - SQ_SPINE + 1 - date_w : SQ_SPINE - 1,
              date_y - SQ_WORD_IN);
}

// the hour over the minutes against the middle of the watch, with the date and the icons past a dotted line
static void draw_stacked(GridCtx *gctx, const SquareTime *square, const char *time_buf)
{
    char hour[4] = "";
    const char *colon = strchr(time_buf, ':');
    const char *minutes = colon ? colon + 1 : time_buf;
    snprintf(hour, sizeof(hour), "%.*s", colon ? (int)(colon - time_buf) : 0, time_buf);

    int from = draw_minutes(gctx, square);
    from += gctx->level ? SQ_STACK_GAP : 0;
    int stack = SQ_STACK_H * 2 + SQ_STACK_GAP;
    int top = square_y(square, from, stack);
    int hour_w = word_w(hour, FONT_TEKO_42);
    int minute_w = word_w(minutes, FONT_TEKO_42);
    GColor under = theme_background(settings_u8(SETTING_THEME));
    draw_word(gctx, hour, FONT_TEKO_42, gctx->color_value, gh_spine_x(gctx, hour, 42, hour_w), top - SQ_STACK_IN);
    draw_word(gctx, minutes, FONT_TEKO_42, gcolor_legible_over(under), gh_spine_x(gctx, minutes, 42, minute_w),
              top + SQ_STACK_H + SQ_STACK_GAP - SQ_STACK_IN);

    // two of the widest digits, so the line stays put through the hour
    int out = SQ_SPINE + word_w("00", FONT_TEKO_42) + 2;
    int line = gctx->spine_right ? gctx->bounds.size.w - 1 - out : out;
    int line_from = gctx->level && !square->low ? square->first + SQ_EDGE + SQ_BAR_H + 1 : square->first;
    int line_to = gctx->level && square->low ? square->last - SQ_EDGE - SQ_BAR_H - 1 : square->last;
    gctx->rim += gctx->rim_bar ? SQ_RIM_CLEAR : 0;
    gh_dotted_down(gctx, line, line_from, line_to);
    gctx->rim -= gctx->rim_bar ? SQ_RIM_CLEAR : 0;

    // the weekday on its own, and the date as it is picked without it. one too long for the room is the month and day
    char weekday[8];
    char date[16];
    const char *format = settings_str(SETTING_DATE_FORMAT);
    strftime(weekday, sizeof(weekday), "%a", square->now);
    strftime(date, sizeof(date), strncmp(format, "%a ", 3) == 0 ? format + 3 : format, square->now);
    if (strlen(date) > strlen("DEC 23"))
    {
        strftime(date, sizeof(date), "%b %d", square->now);
    }
    text_to_upper(weekday);
    text_to_upper(date);

    FontId font = gctx->level ? FONT_STM_14 : FONT_STM_12;
    int cap_h = gctx->level ? SQ_BIG_CAP_H : SQ_CAP_H;
    int pitch = cap_h + SQ_GAP + (gctx->level ? 2 : 0);
    int side = gctx->spine_right ? line - SQ_GAP : line + SQ_GAP + 1;
    const struct
    {
        const char *text;
        GColor color;
    } words[] = { { weekday, gctx->color_value }, { date, gctx->color_subtitle }, { square->ampm, gctx->color_subtitle } };
    int count = square->ampm ? 3 : 2;

    for (int index = 0; index < count; index++)
    {
        // a corner has the weekday and the date by its wide edge, then the icons, and the am/pm past them. the
        // middle reads down from the hour, or up to the minutes when the header is under them
        bool past = !gctx->level && index == 2;
        int y = top + index * pitch + (past ? SQ_MARK_H + SQ_GAP : 0);
        if (gctx->level && square->low)
        {
            y = top + stack - count * pitch + pitch - cap_h + index * pitch;
        }
        else if (!gctx->level && square->low)
        {
            y = past ? top + stack - cap_h - 2 * pitch - SQ_MARK_H - SQ_GAP : top + stack - cap_h - (1 - index) * pitch;
        }
        int width = word_w(words[index].text, font);
        int x = gctx->spine_right ? side - width + 1 : side - 1;
        draw_word(gctx, words[index].text, font, words[index].color, x, y - SQ_WORD_IN);
    }

    if (gctx->level)
    {
        int height = icon_size(link_mark()).h;
        int middle = square->low ? square->first + SQ_EDGE + height / 2 : square->last - SQ_EDGE - height / 2;
        draw_marks(gctx, link_mark(), ring_side(gctx, middle), middle, !gctx->spine_right);
        return;
    }

    // both icons are the same height there, so they read as one row
    int middle = square->low ? top + stack - pitch * 2 - SQ_MARK_H / 2 - 1 : top + pitch * 2 + SQ_MARK_H / 2;
    uint32_t link = system_store_bluetooth() ? RESOURCE_ID_ICON_CONNECTION_BLUETOOTH_ON : RESOURCE_ID_ICON_CONNECTION_BLUETOOTH_OFF;
    draw_marks(gctx, link, side, middle, gctx->spine_right);
}
#endif

// the 2x2 block: Bluetooth top-left, am/pm small in the top-right corner so the clock can use a
// bigger font across the full width, the clock centred with the date under it
static void draw_square(GridCtx *gctx)
{
    const struct tm *tick = time_store_tm();

    char time_buf[8] = "--:--";
    bool meridiem = gridlock_format_clock(time_buf, sizeof(time_buf), tick->tm_hour, tick->tm_min);
    const char *ampm = meridiem ? (tick->tm_hour < 12 ? "AM" : "PM") : NULL;

    const char *date_buf = cached_date(tick);

#if defined(PBL_ROUND)
    if (gctx->narrow)
    {
        const SquareTime square = square_time(gctx, tick, ampm);
        draw_lined(gctx, &square, time_buf);
        return;
    }
#endif

    // top left corner is the Bluetooth icon (shared cache, freed by icons_cleanup)
    GBitmap *glyph = icon_get(system_store_bluetooth() ? RESOURCE_ID_ICON_CONNECTION_BLUETOOTH_ON
                                                       : RESOURCE_ID_ICON_CONNECTION_BLUETOOTH_OFF);
    if (glyph)
    {
        GRect dst = grid_anchor(gctx, gbitmap_get_bounds(glyph).size, GAlignTopLeft, 1, 1);
        blit_tinted(gctx, glyph, dst);
    }

    if (ampm)
    {
        graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
        GRect corner = GRect(gctx->body.origin.x, gctx->body.origin.y,
                             gctx->body.size.w - PANEL_PAD - 1, 14);
        graphics_draw_text(gctx->ctx, ampm, fonts_get(FONT_STM_12), corner,
                           GTextOverflowModeFill, GTextAlignmentRight, NULL);
    }

    // the clock big and centred, the date under it in the bigger Share Tech Mono date font
    gh_value_top(gctx, time_buf, FONT_TEKO_46, 46, 0, -1);

    GRect date_rect = GRect(gctx->body.origin.x, gctx->body.origin.y + gctx->body.size.h - 24,
                            gctx->body.size.w, 16);
    graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
    graphics_draw_text(gctx->ctx, date_buf, fonts_get(FONT_STM_14), date_rect,
                       GTextOverflowModeFill, GTextAlignmentCenter, NULL);
}

// the split is by size, not by header: the 1x4 is always headerless (headerless_sizes) and
// draws the bar, while the 2x2 draws the block either way
static void composite_datetime_body(GridCtx *gctx)
{
    if (gctx->size == MSIZE_1x4)
    {
#if defined(PBL_ROUND)
        if (gctx->narrow)
        {
            draw_cap(gctx);
            return;
        }
#endif
        draw_bar(gctx);
    }
    else
    {
        draw_square(gctx);
    }
}

const ModuleDef mod_composite_datetime_def = {
    .label = "TIME",
    .sizes = SZ_1x4 | SZ_2x2,
    .features = FEATURE_TIME | FEATURE_SYSTEM,
    .headerless_sizes = SZ_1x4,
    .body = composite_datetime_body
};

#if defined(PBL_ROUND)
static void stacked_body(GridCtx *gctx)
{
    const struct tm *now = time_store_tm();
    char time_buf[8] = "--:--";
    bool meridiem = gridlock_format_clock(time_buf, sizeof(time_buf), now->tm_hour, now->tm_min);
    const SquareTime square = square_time(gctx, now, meridiem ? (now->tm_hour < 12 ? "AM" : "PM") : NULL);
    draw_stacked(gctx, &square, time_buf);
}

const ModuleDef mod_time_stacked_def = {
    .label = "TIME",
    .sizes = SZ_2x2,
    .features = FEATURE_TIME | FEATURE_SYSTEM,
    .theme_alias = MOD_COMPOSITE_DATETIME,
    .body = stacked_body
};
#endif
