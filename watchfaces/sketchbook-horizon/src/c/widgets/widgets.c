/**
 * @file widgets.c
 * @brief The painted chrome: battery gauge, bluetooth glyph, and the stats-row marks.
 *
 * @ingroup watchface-sketchbook
 */
#include "widgets/widgets.h"

#include <string.h>
#include <time.h>

#include "layout/chrome.h"
#include "layout/engine.h"
#include "layout/zones.h"
#include "stats/spot_readout.h"
#include "theme/battery.h"
#include "draw/fonts.h"
#include "draw/measure.h"
#include "ui/fonts.h"
#include "ui/icon_cache.h"
#include "ui/readouts.h"
#include "math/scale.h"

/**
 * @addtogroup watchface-sketchbook
 * @{
 */

void widgets_draw_battery(GContext *ctx, const CommonPalette *pal, int level)
{
    GColor ink = pal->bar_ink;

    level = clamp_int(level, 0, 100);

    GRect body = BATT_RECT;

    int nub_h = body.size.h / 2;
    GRect nub = GRect(body.origin.x + body.size.w, body.origin.y + (body.size.h - nub_h) / 2, 2, nub_h);
    graphics_context_set_fill_color(ctx, ink);
    graphics_fill_rect(ctx, nub, 0, GCornerNone);

    graphics_context_set_stroke_color(ctx, ink);
    graphics_draw_rect(ctx, body);

    // five segments lit from the left by charge level
    const int segments = 5;
    const int gap = 1;
    GRect inner = GRect(body.origin.x + 2, body.origin.y + 1, body.size.w - 4, body.size.h - 2);
    int seg_w = segment_width(inner.size.w, gap, segments);
    if (seg_w < 1)
    {
        seg_w = 1;
    }

    int lit = (level * segments + 50) / 100;  // round to nearest segment
    if (lit == 0 && level > 0)
    {
        lit = 1;  // never read empty while there's still charge
    }

    graphics_context_set_fill_color(ctx, sketchbook_battery_fill(pal, level));

    for (int i = 0; i < lit; i++)
    {
        // inset 1px top and bottom so a dark margin reads as a line inside the outline
        GRect cell = GRect(inner.origin.x + i * (seg_w + gap), inner.origin.y + 1, seg_w, inner.size.h - 2);
        graphics_fill_rect(ctx, cell, 0, GCornerNone);
    }
}

void widgets_draw_top_bar(GContext *ctx, GRect bounds)
{
    graphics_context_set_fill_color(ctx, GColorBlack);
    graphics_fill_rect(ctx, GRect(0, 0, bounds.size.w, TOP_BAR_H), 0, GCornerNone);
}

/**
 * @brief Draw one white master glyph recoloured to the palette.
 *
 * Every icon the face draws comes through here. The rectangle draws at most seven at once: the
 * bluetooth pair, the Quiet Time pair, and a mark for each of the three stats spots. The round screen
 * draws the two pairs. The appinfo's ICON_CACHE_MAX of 8 holds all seven with one to spare, so raise
 * it if a screen ever draws more at once, or the cache starts reloading on every repaint.
 *
 * @param ctx The graphics context.
 * @param res The icon resource.
 * @param box Where to put it.
 * @param color The colour to paint it.
 */
static void draw_glyph(GContext *ctx, uint32_t res, GRect box, GColor color)
{
    GBitmap *bmp = icon_get(res);
    if (!bmp)
    {
        return;
    }

    icon_tint(bmp, color);
    graphics_draw_bitmap_in_rect(ctx, bmp, box);
}

void widgets_draw_bt(GContext *ctx, GColor color, bool connected)
{
    // both states load on the first draw, so a disconnect hours later never has to find room for the
    // slashed one on a fragmented heap and leave the slot blank when it matters most
    icon_get(RESOURCE_ID_ICON_BLUETOOTH);
    icon_get(RESOURCE_ID_ICON_BLUETOOTH_SLASH);

    graphics_context_set_compositing_mode(ctx, GCompOpSet);
    draw_glyph(ctx, connected ? RESOURCE_ID_ICON_BLUETOOTH : RESOURCE_ID_ICON_BLUETOOTH_SLASH, BT_ICON, color);
}

// a round screen has no stats row, so the row's marks and the helpers that place them are the
// rectangle's alone
#if !defined(PBL_ROUND)
/**
 * @brief How wide a stat reads on screen, and which of its two boxes it lands in.
 *
 * Mirrors the zone fit (see the framework's ui/zone.c): the big font wins unless it overruns the slot by
 * more than its 2px safety margin, in which case the small one does and the layer moves to the
 * nudged fallback box. The glyph has to know which way that went, or it sits 2px out of line
 * on every long reading.
 *
 * @param text The stat's text.
 * @param big The slot the big font draws in.
 * @param small The slot the small font draws in.
 * @param used Receives whichever of the two it settled on.
 * @param memo The stat's own memos, the big font's first and then the small one's.
 * @return The rendered width in pixels.
 */
static int stat_metrics(const char *text, GRect big, GRect small, GRect *used, MeasureMemo memo[2])
{
    GRect measure = GRect(0, 0, 1000, 100);
    int width = measure_width(&memo[0], text, fonts_get(FONT_HAND_18), measure, GTextAlignmentLeft);

    if (width <= big.size.w - 2)
    {
        *used = big;
        return width;
    }

    *used = small;
    return measure_width(&memo[1], text, fonts_get(FONT_HAND_16), measure, GTextAlignmentLeft);
}

int widgets_mark_width(uint32_t res)
{
    IconMargins margins = icon_margins(res);
    return icon_size(res).w - margins.e - margins.w;
}

/**
 * @brief Sit a glyph's visible art on the stats-row baseline, starting at @p art_left.
 *
 * Each bundled glyph keeps a little transparent padding and how much differs per icon, so
 * pinning the bitmap box would leave the row sitting at three different heights. The measured
 * margins are backed out and the art itself is what gets placed.
 *
 * @param res The icon resource.
 * @param art_left Where the visible art should start.
 * @return The box to draw the bitmap in.
 */
static GRect glyph_on_line(uint32_t res, int art_left, int baseline)
{
    GSize size = icon_size(res);
    IconMargins margins = icon_margins(res);
    int art_h = size.h - margins.n - margins.s;

    return GRect(art_left - margins.w, baseline - art_h - margins.n, size.w, size.h);
}

/** @brief The row's own baseline, moved up with the row for a Quick View card, for a mark beside its number. */
static GRect glyph_on_baseline(uint32_t res, int art_left)
{
    return glyph_on_line(res, art_left, STAT_BASELINE - layout_lift());
}

/** @brief Sit a glyph's art on the baseline, ending a gap short of where its number starts. */
static GRect glyph_before(uint32_t res, int text_left)
{
    return glyph_on_baseline(res, text_left - STAT_GLYPH_GAP - widgets_mark_width(res));
}

bool sketchbook_has_hr(void)
{
#if defined(PBL_HEALTH)
    time_t now = time(NULL);
    HealthServiceAccessibilityMask access =
        health_service_metric_accessible(HealthMetricHeartRateBPM, now, now);
    return access & HealthServiceAccessibilityMaskAvailable;
#else
    return false;
#endif
}

void widgets_draw_stat_glyphs(GContext *ctx, const CommonPalette *pal)
{
    // each place keeps its last measurement in both fonts, so a repaint that leaves the text alone
    // skips the text layout
    static MeasureMemo s_memo[SPOT_COUNT][2];

    const SpotRow *row = layout_spot_row();
    const Zone *zones = layout_zones();
    char text[SPOT_TEXT_LEN];

    graphics_context_set_compositing_mode(ctx, GCompOpSet);

    for (uint8_t index = 0; index < row->count; index++)
    {
        uint32_t res = spot_mark_resource(layout_spot_mark(index));

        // three across, the left mark is the fixed one: its text is left-aligned off it, so it has
        // nothing to follow
        if (row->count == SPOT_COUNT && index == 0)
        {
            draw_glyph(ctx, res, glyph_on_baseline(res, STAT_TEMP_GLYPH_X), pal->dim);
            continue;
        }

        // every other mark follows the box its text landed in, so it keeps up with a font fallback
        const Zone *zone = &zones[ZONE_SPOT_1 + index];
        layout_spot_text(index, text, sizeof(text));

        GRect slot;
        int width = stat_metrics(text, zone->rect, zone->rect_fallback, &slot, s_memo[index]);
        int left = zone->align == GTextAlignmentRight ? slot.origin.x + slot.size.w - width
                                                      : slot.origin.x + slot.size.w / 2 - width / 2;
        draw_glyph(ctx, res, glyph_before(res, left), pal->dim);
    }
}
#endif

// the clock as a whole, its hours, and its colon, each remembered from the last repaint. the colon
// is measured once per clock font, and the hours once an hour
static MeasureMemo s_clock_memo;
static MeasureMemo s_hours_memo;
static MeasureMemo s_colon_memo;

/** @brief How wide @p text renders in @p font, kept in @p memo between repaints. */
static int text_width(MeasureMemo *memo, const char *text, GFont font)
{
    return measure_width(memo, text, font, GRect(0, 0, 1000, 200), GTextAlignmentLeft);
}

/**
 * @brief The marker text and the clock it is placed against, or false when there is no marker.
 *
 * @param marker Receives the AM/PM text.
 * @param marker_size Its buffer size.
 * @param clock Receives the clock text.
 * @param clock_size Its buffer size.
 * @return False on a 24-hour or .beats clock, which is the only time nothing is drawn.
 */
static bool meridiem_strings(char *marker, size_t marker_size, char *clock, size_t clock_size)
{
    readout_meridiem(marker, marker_size);
    if (!marker[0])
    {
        return false;
    }

    readout_time(clock, clock_size);
    return true;
}

void widgets_draw_meridiem_beside(GContext *ctx, GColor color, GRect clock_slot, FontId clock_font, int top)
{
    char marker[4];
    char clock[12];
    if (!meridiem_strings(marker, sizeof(marker), clock, sizeof(clock)))
    {
        return;
    }

    // the clock is centred, so where its edges land moves with the format. measuring it is what
    // keeps the marker tucked against the digits instead of floating off to one side
    int clock_w = text_width(&s_clock_memo, clock, fonts_get(clock_font));
    int centre = clock_slot.origin.x + clock_slot.size.w / 2;

    graphics_context_set_text_color(ctx, color);

    // the box is pinned to the digits' edge and the text pulled to the near end, which keeps the
    // gap even on both sides
    if (marker[0] == 'P')
    {
        graphics_draw_text(ctx, marker, fonts_get(FONT_HAND_16),
            GRect(centre + clock_w / 2 + MERIDIEM_GAP, top, MERIDIEM_BESIDE_W, 20),
            GTextOverflowModeFill, GTextAlignmentLeft, NULL);
    }
    else
    {
        graphics_draw_text(ctx, marker, fonts_get(FONT_HAND_16),
            GRect(centre - clock_w / 2 - MERIDIEM_GAP - MERIDIEM_BESIDE_W, top, MERIDIEM_BESIDE_W, 20),
            GTextOverflowModeFill, GTextAlignmentRight, NULL);
    }
}

void widgets_draw_meridiem_above(GContext *ctx, GColor color, GRect clock_slot, FontId clock_font, int top)
{
    char marker[4];
    char clock[12];
    if (!meridiem_strings(marker, sizeof(marker), clock, sizeof(clock)))
    {
        return;
    }

    const char *colon = strchr(clock, ':');
    if (!colon)
    {
        return;  // no colon means no channel to sit in
    }

    // the hours stand between the clock's left edge and the colon, so measuring them finds the
    // gap. it moves with the time: "08" is wider than "10"
    char hours[8];
    size_t len = (size_t)(colon - clock);
    if (len >= sizeof(hours))
    {
        return;
    }
    memcpy(hours, clock, len);
    hours[len] = '\0';

    GFont font = fonts_get(clock_font);
    int left = clock_slot.origin.x + clock_slot.size.w / 2 - text_width(&s_clock_memo, clock, font) / 2;
    int colon_cx = left + text_width(&s_hours_memo, hours, font)
        + text_width(&s_colon_memo, ":", font) / 2;

    graphics_context_set_text_color(ctx, color);
    graphics_draw_text(ctx, marker, fonts_get(FONT_HAND_16),
        GRect(colon_cx - MERIDIEM_W / 2, top, MERIDIEM_W, 20),
        GTextOverflowModeFill, GTextAlignmentCenter, NULL);
}

void widgets_draw_qt_state(GContext *ctx, GColor color, bool active)
{
    // a matched pair, the way bluetooth has one: the slot is filled either way so the strip keeps
    // its shape instead of going lopsided whenever Quiet Time is off
    graphics_context_set_compositing_mode(ctx, GCompOpSet);
    draw_glyph(ctx, active ? RESOURCE_ID_ICON_QUIET_ON : RESOURCE_ID_ICON_QUIET_OFF, QT_ICON, color);
}

/** @} */
