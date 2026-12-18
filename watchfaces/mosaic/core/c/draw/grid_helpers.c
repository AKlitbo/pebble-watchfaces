/**
 * @file grid_helpers.c
 * @brief The code for the shared panel building blocks. The offsets in here hold the
 * exact pixel placement the stat panels draw with. See grid_helpers.h.
 * @ingroup mosaic_draw
 */
#include "mosaic/draw/grid_helpers.h"
#include "text/number_format.h"

#include "math/pct.h"
#include "math/scale.h"
#include "mosaic/draw/common.h"
#include "mosaic/draw/metrics.h"
#include "mosaic/draw/value_bearing.g.h"
#if defined(PBL_ROUND)
#include "mosaic/draw/value_sides.g.h"
#endif
#include "settings_schema.h"
#include "theme/theme.h"
#include <stdio.h>
#include <string.h>

void gh_format_hhmm(char *out, size_t n, int minutes)
{
    if (minutes < 0)
    {
        snprintf(out, n, "--");
        return;
    }

    gridlock_format_clock(out, n, minutes / 60, minutes % 60);
}

#if defined(PBL_ROUND)
/// from a panel's edge in the middle of the watch to what it draws, 3 clear of the border as at the top and
/// bottom
#define SPINE_PAD 4

// where a group this wide starts, as a pad from the body's left edge. the left column keeps its
// readings against the middle of the watch, which is the body's right edge
static int pad_from_spine(const GridCtx *gctx, int width, int pad)
{
    return gctx->spine_right ? gctx->body.size.w - pad - width : pad;
}

// the left edge for an icon across the panel from its value. trim is the see-through margin around
// the art, so the art itself lands EDGE_PAD in. only the small panels move their value to the right in
// the left column, so a big one keeps its icon on the right there
static int icon_x_across(const GridCtx *gctx, int icon_w, IconMargins trim)
{
    if (gctx->spine_right && gctx->size == MSIZE_1x2)
    {
        return gctx->body.origin.x + EDGE_PAD(gctx) - trim.w;
    }
    return gctx->body.origin.x + gctx->body.size.w - icon_w - EDGE_PAD(gctx) + trim.e;
}

static GSize spec_art(uint32_t res, const char *letters);
static void draw_spec(GridCtx *gctx, uint32_t res, const char *letters, int x, int y);

/**
 * @brief Draws an icon in the room between a reading and the ring, up against the ring by the middle of the
 * watch. That is the same gap an icon keeps from the corner of a panel in the middle rows.
 *
 * @param gctx The grid context.
 * @param res The icon.
 * @param letters The letters to draw in its place, or NULL.
 * @param from Where the reading's own pixels end, on the side away from the panel's wide edge.
 * @return False when nowhere keeps the art clear of the ring, and nothing is drawn.
 */
static bool icon_past(GridCtx *gctx, uint32_t res, const char *letters, int from)
{
    const int ring_clear = gctx->rim_bar ? 3 : 2; // a bar is heavier than the header's edge, so it wants a little more
    GSize art = spec_art(res, letters);
    if (art.w == 0)
    {
        return false;
    }

    int x = gctx->spine_right ? gctx->bounds.size.w - SPINE_PAD - art.w : SPINE_PAD;

    for (int gap = gctx->bounds.size.h; gap >= 2; gap--)
    {
        int top = gctx->flat_below ? from - gap - art.h : from + gap;
        int left = 0;
        int right = 0;
        // the ring is nearly flat out here, so its line lies above or below the art rather than beside
        // it. asking about the lines past the art keeps the two apart
        grid_span(gctx, top - ring_clear, top + art.h + ring_clear, &left, &right);
        if (x >= left && x + art.w <= right && top >= ring_clear && top + art.h <= gctx->bounds.size.h - ring_clear)
        {
            draw_spec(gctx, res, letters, x, top);
            return true;
        }
    }
    return false;
}
#endif

GRect gh_value_left(GridCtx *gctx, const char *text, FontId font, int box_w, int value_h, int pad)
{
    // shift by the first glyph's own left-bearing so the visible ink lands at the same
    // inset no matter which character leads (a "1" would otherwise sit tighter than an "8")
    pad += value_bearing_fix(text[0], font);

    // pin it left and centre it top to bottom
    // then take off the font's invisible top padding
    GRect r = grid_anchor(gctx, GSize(box_w, value_h), GAlignLeft, pad, 0);
    r = metric_baseline(font, r);

    graphics_context_set_text_color(gctx->ctx, gctx->color_value);
    graphics_draw_text(gctx->ctx, text, fonts_get(font), r, GTextOverflowModeFill, GTextAlignmentLeft, NULL);
    return r;
}

GRect gh_value_top(GridCtx *gctx, const char *text, FontId font, int value_h, int dx, int dy)
{
    GRect r = grid_anchor(gctx, GSize(gctx->body.size.w, value_h), GAlignTop, dx, dy);
    graphics_context_set_text_color(gctx->ctx, gctx->color_value);
    graphics_draw_text(gctx->ctx, text, fonts_get(font), r, GTextOverflowModeFill, GTextAlignmentCenter, NULL);
    return r;
}

void gh_caption(GridCtx *gctx, const char *text, int y)
{
    // Gothic for captions. Share Tech Mono's square O looks like a D this small.
    // the box is inset a PANEL_PAD each side and the text ellipsizes, so a long caption
    // (an event title) clips inside the panel instead of spilling out to the border
    GRect r = grid_anchor(gctx, GSize(gctx->body.size.w - PANEL_PAD * 2, 14), GAlignTop, 0, y);
    graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
    graphics_draw_text(gctx->ctx, text, fonts_get_system_font(FONT_KEY_GOTHIC_14), r,
                       GTextOverflowModeTrailingEllipsis, GTextAlignmentCenter, NULL);
}

void gh_graph_value_top(GridCtx *gctx, const char *text)
{
    // the big value crowns the plot, sat just above the body so it clears the low/high labels
    const FontMetric *vm = metric_for(FONT_TEKO_26);
    int y = gctx->body.origin.y - vm->top_pad - 2;
    GRect r = GRect(gctx->body.origin.x, y, gctx->body.size.w, vm->cap_h + vm->top_pad + 8);
    graphics_context_set_text_color(gctx->ctx, gctx->color_value);
    graphics_draw_text(gctx->ctx, text, fonts_get(FONT_TEKO_26), r,
                       GTextOverflowModeFill, GTextAlignmentCenter, NULL);
}

void gh_gauge(GridCtx *gctx, GRect area, int segments, int level)
{
    if (segments <= 0)
    {
        // nothing to draw and it keeps us off a divide by zero
        return;
    }

    const int gap = 2;
    int seg_w = segment_width(area.size.w, gap, segments);
    if (seg_w < 1)
    {
        return;
    }

    // an integer seg_w leaves a few px of remainder
    // centre the row of cells so the bar is not shifted left with dead space on the right
    int drawn = segments * seg_w + gap * (segments - 1);
    int x0 = area.origin.x + (area.size.w - drawn) / 2;

    int filled = segments_filled(level, segments);

    for (int i = 0; i < segments; i++)
    {
        GRect cell = GRect(x0 + i * (seg_w + gap), area.origin.y, seg_w, area.size.h);
#if defined(PBL_ROUND)
        // the left over pixels go to the cells, a pixel at a time, so the row reaches both its ends
        cell.origin.x = area.origin.x + i * (area.size.w + gap) / segments;
        cell.size.w = area.origin.x + (i + 1) * (area.size.w + gap) / segments - gap - cell.origin.x;
#endif

        graphics_context_set_stroke_color(gctx->ctx, gctx->color_accent);
        graphics_draw_rect(gctx->ctx, cell);

        if (i < filled)
        {
            graphics_context_set_fill_color(gctx->ctx, gctx->color_accent);
            graphics_fill_rect(gctx->ctx, cell, 0, GCornerNone);
        }
    }
}

#define LETTERS_SIDE 1 ///< the blank edge a letter ends with
#define LETTERS_GAP 3  ///< the least between the letters and what is before them

static int letters_width(const char *letters, FontId font)
{
    return graphics_text_layout_get_content_size(letters, fonts_get(font), GRect(0, 0, 1000, 18),
                                                 GTextOverflowModeFill, GTextAlignmentLeft).w;
}

// how wide an icon is, or the letters in its place, or 0 for neither
static int icon_room(const IconSpec *icon)
{
    if (!icon)
    {
        return 0;
    }
    return icon->letters ? letters_width(icon->letters, FONT_STM_14) : icon_size(icon->res).w;
}

// draws letters in an icon's place, as far in as an icon's own art and standing on the value's bottom line
// as its unit does. taken is where the text before them ends, and letters that would crowd it go a size down
static void draw_letters(GridCtx *gctx, const char *letters, GRect value_rect, FontId value_font, int taken)
{
    int right = gctx->body.origin.x + gctx->body.size.w - EDGE_PAD(gctx) + LETTERS_SIDE;
    FontId font = FONT_STM_14;
    int ink_bottom = 14; // the line after a capital's last in its text box, which is the font's size in both
    if (right - letters_width(letters, font) < taken + LETTERS_GAP)
    {
        font = FONT_STM_12;
        ink_bottom = 12;
    }

    const FontMetric *metric = metric_for(value_font);
    int bottom = value_rect.origin.y + metric->top_pad + metric->cap_h - 1;
    int width = letters_width(letters, font);
    graphics_context_set_text_color(gctx->ctx, gctx->color_icon);
    graphics_draw_text(gctx->ctx, letters, fonts_get(font), GRect(right - width, bottom - ink_bottom, width, 18),
                       GTextOverflowModeFill, GTextAlignmentLeft, NULL);
}

void gh_icon_bottom_of(GridCtx *gctx, const IconSpec *icon, GRect value_rect, FontId value_font)
{
    if (icon->letters)
    {
        draw_letters(gctx, icon->letters, value_rect, value_font, 0);
        return;
    }

    GSize is = icon_size(icon->res);
    if (is.w == 0)
    {
        return;
    }

    // auto-trim pins the visible art, not the full bitmap: +e kills the right margin so the
    // art sits EDGE_PAD in from the right border, +s kills the bottom margin
    IconMargins trim = icon_margins(icon->res);
#if defined(PBL_ROUND)
    int x = icon_x_across(gctx, is.w, trim) + ICON_DX(icon);
#else
    int x = gctx->body.origin.x + gctx->body.size.w - is.w - EDGE_PAD(gctx) + trim.e + ICON_DX(icon);
#endif

    int y;
    if (gctx->size == MSIZE_1x2)
    {
        // 1x2 stat icons corner-pin: visible art sits a clean EDGE_PAD up from the bottom
        // border, matching the 2x2 corner icon instead of riding the value baseline
        y = gctx->body.origin.y + gctx->body.size.h - is.h - EDGE_PAD(gctx) + trim.s + ICON_DY(icon);
    }
    else
    {
        // the 2x2 mini-rows stack two icons on their own value baselines, so those stay
        // pinned to the value's visible bottom
        const FontMetric *m = metric_for(value_font);
        int text_bottom = value_rect.origin.y + m->top_pad + m->cap_h;
        y = text_bottom - is.h + trim.s + ICON_DY(icon);

        // tall weather icons poke out the top if we sit them on the value bottom
        // so middle the visible art top to bottom instead
        if (y + trim.n < gctx->body.origin.y)
        {
            int opaque_h = is.h - trim.n - trim.s;
            y = gctx->body.origin.y + (gctx->body.size.h - opaque_h) / 2 - trim.n + ICON_DY(icon);
        }
    }

    icon_draw_rect(gctx, icon->res, GRect(x, y, is.w, is.h));
}

void gh_icon_beside_value(GridCtx *gctx, const IconSpec *icon, GRect value_rect, FontId value_font)
{
    if (!gctx->headerless || icon->letters)
    {
        gh_icon_bottom_of(gctx, icon, value_rect, value_font);
        return;
    }

    GSize is = icon_size(icon->res);
    if (is.w == 0)
    {
        return;
    }

    IconMargins trim = icon_margins(icon->res);
#if defined(PBL_ROUND)
    int x = icon_x_across(gctx, is.w, trim) + ICON_DX(icon);
#else
    int x = gctx->body.origin.x + gctx->body.size.w - is.w - EDGE_PAD(gctx) + trim.e + ICON_DX(icon);
#endif
    int y = gh_icon_y_middle(gctx, is.h, trim) + ICON_DY(icon);
    icon_draw_rect(gctx, icon->res, GRect(x, y, is.w, is.h));
}

int gh_icon_y_middle(const GridCtx *gctx, int icon_h, IconMargins trim)
{
    int middle = gctx->body.origin.y + gctx->body.size.h / 2;
    int opaque_h = icon_h - trim.n - trim.s;

    return middle - opaque_h / 2 - trim.n;
}

#if defined(PBL_ROUND)
static void stat_quarter(GridCtx *gctx, const char *val, const char *unit, const char *line1, const char *line2,
                         const IconSpec *icon, int progress_pct);
#endif

void gh_stat_2x2(GridCtx *gctx, const char *val, const char *line1, const char *line2,
                 const IconSpec *icon, int progress_pct)
{
#if defined(PBL_ROUND)
    if (gctx->narrow)
    {
        stat_quarter(gctx, val, NULL, line1, line2, icon, progress_pct);
        return;
    }
#endif

    // value up top and centred. it drops from the big font to the small one
    // if it would be too wide
    FontId v_font = FONT_TEKO_34;
    int    v_h = 38;
    int    v_dy = -7;
    GSize  ts = graphics_text_layout_get_content_size(val, fonts_get(v_font),
                    GRect(0, 0, 1000, v_h), GTextOverflowModeFill, GTextAlignmentCenter);
    if (ts.w > gctx->body.size.w - PANEL_PAD * 2)
    {
        v_font = FONT_TEKO_26;
        v_h = 30;
        v_dy = -2;
    }
    gh_value_top(gctx, val, v_font, v_h, 0, v_dy);

    gh_caption(gctx, line1, 27);
    gh_caption(gctx, line2, 39);

    // icon in the bottom-right corner. EDGE_PAD in, and icon_draw trims its own margins
    icon_draw(gctx, icon, GAlignBottomRight, -EDGE_PAD(gctx), -5);
    draw_progress_bar(gctx, progress_pct, icon_size(icon->res).w);
}

void gh_value_top_time(GridCtx *gctx, const char *time_str, bool meridiem, bool is_am,
                       FontId font, int v_h, int v_dy)
{
    const char *am = is_am ? "AM" : "PM";

    GSize ts = graphics_text_layout_get_content_size(time_str, fonts_get(font),
                   GRect(0, 0, 1000, v_h), GTextOverflowModeFill, GTextAlignmentLeft);
    int am_w = meridiem ? graphics_text_layout_get_content_size(am, fonts_get(FONT_STM_12),
                              GRect(0, 0, 30, 14), GTextOverflowModeFill, GTextAlignmentLeft).w
                        : 0;

    GRect group = grid_anchor(gctx, GSize(ts.w + am_w, v_h), GAlignTop, 0, v_dy);

    graphics_context_set_text_color(gctx->ctx, gctx->color_value);
    graphics_draw_text(gctx->ctx, time_str, fonts_get(font), group,
                       GTextOverflowModeFill, GTextAlignmentLeft, NULL);

    if (meridiem)
    {
        // sit the am/pm flush after the time, aligned to the big text's baseline (see the clock)
        const FontMetric *vm = metric_for(font);
        const FontMetric *tm = metric_for(FONT_STM_12);
        GRect am_rect = group;
        am_rect.origin.x += ts.w;
        am_rect.size.w = am_w;
        am_rect.size.h = 14;
        am_rect.origin.y = group.origin.y + vm->top_pad + vm->cap_h - (tm->top_pad + tm->cap_h) - 1;

        graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
        graphics_draw_text(gctx->ctx, am, fonts_get(FONT_STM_12), am_rect,
                           GTextOverflowModeFill, GTextAlignmentLeft, NULL);
    }
}

void gh_stat_time_2x2(GridCtx *gctx, const char *time_str, bool meridiem, bool is_am,
                      const char *line1, const char *line2, const IconSpec *icon, int progress_pct)
{
#if defined(PBL_ROUND)
    if (gctx->narrow)
    {
        stat_quarter(gctx, time_str, meridiem ? (is_am ? "AM" : "PM") : NULL, line1, line2, icon, progress_pct);
        return;
    }
#endif

    // the value is the time plus a small am/pm, centred as one group up top. it drops from the
    // big font to the small one if the pair would be too wide, matching gh_stat_2x2
    FontId v_font = FONT_TEKO_34;
    int    v_h = 38;
    int    v_dy = -7;
    const char *am = is_am ? "AM" : "PM";

    GSize ts = graphics_text_layout_get_content_size(time_str, fonts_get(v_font),
                   GRect(0, 0, 1000, v_h), GTextOverflowModeFill, GTextAlignmentLeft);
    int am_w = meridiem ? graphics_text_layout_get_content_size(am, fonts_get(FONT_STM_12),
                              GRect(0, 0, 30, 14), GTextOverflowModeFill, GTextAlignmentLeft).w
                        : 0;

    if (ts.w + am_w > gctx->body.size.w - PANEL_PAD * 2)
    {
        v_font = FONT_TEKO_26;
        v_h = 30;
        v_dy = -2;
    }

    gh_value_top_time(gctx, time_str, meridiem, is_am, v_font, v_h, v_dy);

    gh_caption(gctx, line1, 27);
    gh_caption(gctx, line2, 39);

    icon_draw(gctx, icon, GAlignBottomRight, -EDGE_PAD(gctx), -5);
    draw_progress_bar(gctx, progress_pct, icon_size(icon->res).w);
}

void gh_stat_goal_2x2(GridCtx *gctx, const char *val, const char *goal_str, const char *caption,
                      const IconSpec *icon, int value, int goal)
{
    char of_str[24];
    snprintf(of_str, sizeof(of_str), "OF %s", goal_str);
#if defined(PBL_ROUND)
    // the bar and the goal's number already say it is one, and the ring leaves the room to a bigger reading
    caption = gctx->narrow ? NULL : caption;
#endif
    gh_stat_2x2(gctx, val, of_str, caption, icon, pct_of(value, goal));
}

#if !defined(PBL_ROUND)
// the value font ladder walks up to four measure passes to find the largest rung that clears
// the icon. the choice only changes when the value string or the tile geometry changes, so a
// small cache keeps it off the repaint path. each entry pins the inputs that pick the rung
typedef struct
{
    char    val[24];
    int16_t avail;
    int16_t trail_w;
    uint8_t has_icon;
    uint8_t headerless;
    FontId  base;   ///< the caller's font, which is itself a rung, so it picks the answer too
    FontId  top;    ///< the ladder's first rung. the plain 1x2 and the bar 1x2 can share a base and not this
    uint8_t rungs;  ///< how many rungs the ladder has
    FontId  font;   ///< the rung that won
    int16_t text_w; ///< measured width of val in the chosen font, needed to place the trailing unit
    bool    used;
} FontFitEntry;

#define FONT_FIT_CACHE 8
static FontFitEntry s_fit_cache[FONT_FIT_CACHE];
static uint8_t s_fit_next; // round robin slot to replace on a miss

/**
 * @brief Picks the value font off the rung ladder, caching the choice per value and geometry.
 *
 * @param val The value string.
 * @param rungs The font rungs, largest first.
 * @param rung_count How many rungs.
 * @param avail Width the value has to fit in.
 * @param trail_w Width of the trailing unit folded into the fit test.
 * @param has_icon Whether an icon shares the tile (only then does the ladder step down).
 * @param headerless Whether the taller no-header rung is in play (part of the cache key).
 * @param base The caller's own font. It sits on the ladder, so two tiles alike in every other way
 *   but this one get different answers and must not share an entry.
 * @param text_w_out Set to the measured width of val in the chosen font.
 * @return The chosen font.
 */
static FontId fit_value_font(const char *val, const FontId *rungs, int rung_count, int avail,
                             int trail_w, bool has_icon, bool headerless, FontId base,
                             int *text_w_out)
{
    for (int i = 0; i < FONT_FIT_CACHE; i++)
    {
        FontFitEntry *entry = &s_fit_cache[i];
        if (entry->used && entry->avail == avail && entry->trail_w == trail_w
            && entry->has_icon == (has_icon ? 1 : 0) && entry->headerless == (headerless ? 1 : 0)
            && entry->base == base && entry->top == rungs[0] && entry->rungs == rung_count
            && strcmp(entry->val, val) == 0)
        {
            *text_w_out = entry->text_w;
            return entry->font;
        }
    }

    FontId draw_font = rungs[0];
    GSize  ts = graphics_text_layout_get_content_size(val, fonts_get(draw_font),
                    GRect(0, 0, 1000, 38), GTextOverflowModeFill, GTextAlignmentLeft);
    for (int i = 1; has_icon && ts.w + trail_w > avail && i < rung_count; i++)
    {
        draw_font = rungs[i];
        ts = graphics_text_layout_get_content_size(val, fonts_get(draw_font),
                 GRect(0, 0, 1000, 38), GTextOverflowModeFill, GTextAlignmentLeft);
    }

    FontFitEntry *slot = &s_fit_cache[s_fit_next];
    s_fit_next = (s_fit_next + 1) % FONT_FIT_CACHE;
    strncpy(slot->val, val, sizeof(slot->val) - 1);
    slot->val[sizeof(slot->val) - 1] = '\0';
    slot->avail = (int16_t)avail;
    slot->trail_w = (int16_t)trail_w;
    slot->has_icon = has_icon ? 1 : 0;
    slot->headerless = headerless ? 1 : 0;
    slot->base = base;
    slot->top = rungs[0];
    slot->rungs = (uint8_t)rung_count;
    slot->font = draw_font;
    slot->text_w = (int16_t)ts.w;
    slot->used = true;

    *text_w_out = ts.w;
    return draw_font;
}
#endif

// the bar under a 1x2 value, and the gap it leaves before the corner icon
#define BAR_1X2_H 3
#define BAR_ICON_GAP 6

// the 1x4 bar, a touch thicker than the 4px one the taller tiles carry, and the room it leaves
// between itself and the value and icon either side
#define BAR_1X4_H 6
#define BAR_1X4_GAP 8

#define BAR_VALUE_H 26 ///< the box a 1x2 bar tile's value sits in, one Teko 22 line plus its pad

// nudges that seat the value above the bar, found in the emulator for the headed and headerless
// bodies
#define BAR_VALUE_DY_HEADED -5
#define BAR_VALUE_DY_HEADERLESS 2

#define TRAIL_GAP 1 ///< the gap between a value and the small unit after it

// how wide a trailing unit is with the gap before it, or 0 for none
static int trailing_width(const char *trailing)
{
    if (!trailing || !trailing[0])
    {
        return 0;
    }

    return TRAIL_GAP + graphics_text_layout_get_content_size(trailing, fonts_get(FONT_STM_12),
                           GRect(0, 0, 1000, 14), GTextOverflowModeFill, GTextAlignmentLeft).w;
}

#if !defined(PBL_ROUND)
// draws a trailing unit (FONT_STM_12, Share Tech Mono 12) just past the value, bottom-aligned
// to the value's cap bottom so it stays put across value font steps. -3 trims the unit's extra
// descender room so it sits flush on the value baseline. it draws in the width it measured, so
// a long unit (UV 11 reads EXTREME) is never clipped by a fixed box
static void draw_trailing(GridCtx *gctx, const char *trailing, int trail_w, GRect value_box,
                          FontId value_font, int text_w)
{
    const FontMetric *vm = metric_for(value_font);
    const FontMetric *tm = metric_for(FONT_STM_12);
    int trail_y = value_box.origin.y + vm->top_pad + vm->cap_h - (tm->top_pad + tm->cap_h) - 3;
    graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
    graphics_draw_text(gctx->ctx, trailing, fonts_get(FONT_STM_12),
                       GRect(value_box.origin.x + text_w + TRAIL_GAP, trail_y, trail_w - TRAIL_GAP, 14),
                       GTextOverflowModeFill, GTextAlignmentLeft, NULL);
}
#endif

#if defined(PBL_ROUND)
/** @brief A font a round watch's panels use, with where its own pixels sit in its text box. */
typedef struct
{
    GFont       font;
    int8_t      ink_top; ///< the first line with ink on it, under the box's top
    int8_t      ink_h;   ///< how tall a capital or a digit is
    const char *glyphs;  ///< the only characters it has, or NULL for all of them
    uint8_t     teko;    ///< its size when it is Teko, whose characters each have their own blank edges, or 0
} InkFont;

// the blank edge a text starts or ends with. the small fonts are all near enough the same
static int text_side(const char *text, const InkFont *ink, bool right)
{
    if (!text[0])
    {
        return 0;
    }
    char character = right ? text[strlen(text) - 1] : text[0];
    if (!ink->teko)
    {
        return 1;
    }
    return value_side(character, ink->teko, right);
}

/**
 * @brief Where something starts so its own pixels end against the middle of the watch.
 *
 * @param gctx The grid context of a half width panel.
 * @param left The first pixel of the room it has.
 * @param right The pixel after the last.
 * @param width Its width, blank edges and all.
 * @param lead The blank edge it starts with.
 * @param trail The blank edge it ends with.
 * @return The x to start at.
 */
static int spine_x(const GridCtx *gctx, int left, int right, int width, int lead, int trail)
{
    return gctx->spine_right ? right - SPINE_PAD - width + trail : left + SPINE_PAD - lead;
}

/// the most sizes a row steps down through, which is a stacked number's in the middle of the watch
#define ROW_FONTS_MAX 9
#define ROW_GAP 4            ///< between two rows
#define ROW_EDGE 3           ///< the least between a row and the panel's edges
/// how much of its padding by the ring a reading may use, since the ring keeps its own gap
#define RING_SPARE 3
#define CORNER_SPARE 6       ///< the same for a small corner's reading, whose top line is the only one near the ring
#define ROW_NUMBERS "0123456789:.,'-@" ///< what a number is made of
#define ROW_SPANS ROW_NUMBERS "APMHhm " ///< and a length of time, such as 7H 17M
/// kept by the ring on top of its own gap, which makes it the same as by a straight border
#define RING_PAD 2
#define BAR_ENDS (RING_PAD + SPINE_PAD) ///< kept off the two ends of a bar
#define ROW_TAIL_MAX 3       ///< the longest sign or unit that comes off a number
#define MARK_GAP 4           ///< between a row and the mark at its end
#define UNIT_INK_TOP 4       ///< the empty lines over a unit's capitals in its text box
#define UNIT_INK_H 8         ///< how tall a unit's capitals are
/// more room after a unit that goes first, whose last letter is a straight stem against the number
#define FIRST_GAP 2

/**
 * @brief Whether a unit goes before its number. In a small panel of the left column it does, which puts it on
 * the ring's side as in the right column, and the number always ends by the middle of the watch.
 *
 * A total such as /365 and a degree sign only read after their number, so a small panel keeps those there.
 *
 * @param gctx The grid context.
 * @param unit The unit, or NULL for none.
 * @return True when the unit goes first. A panel in the left column that asks for UNIT_OUT puts any
 * unit first.
 */
static bool unit_first(const GridCtx *gctx, const char *unit)
{
    if (!gctx->spine_right || !unit || !unit[0])
    {
        return false;
    }
    bool follows = unit[0] == '/' || strncmp(unit, "°", 2) == 0;
    return gctx->unit_at == UNIT_OUT || (gctx->size == MSIZE_1x2 && !follows);
}

#define UNIT_PITCH 11 ///< from a unit's line to the one under it, which leaves 3 between their capitals

// the line a unit's capitals start on, or the first of a stack this tall. it stands on the number's bottom line,
// and at the bottom of the watch a small panel's hangs from the top one, which is the line along the border there
static int unit_top(const GridCtx *gctx, int number_top, int number_h, int unit_h)
{
    bool hangs = gctx->narrow && !gctx->level && !gctx->flat_below && (gctx->size == MSIZE_1x2 || gctx->unit_at == UNIT_OUT);
    return hangs ? number_top : number_top + number_h - unit_h;
}

// how wide a unit is beside its number, with the gap between them, or 0 for none
static int unit_room(const GridCtx *gctx, const char *unit)
{
    return trailing_width(unit) + (unit_first(gctx, unit) ? FIRST_GAP : 0);
}

static GSize icon_art(uint32_t res);
static void draw_art(GridCtx *gctx, uint32_t res, int x, int y);

// the room a row's mark takes at its end
static int mark_room(const GhRow *row)
{
    return row->mark ? icon_art(row->mark).w + MARK_GAP : 0;
}
#define ROW_ICON_OVER 6      ///< how much taller than its reading an icon beside it may be

/**
 * @brief A row as it is drawn: the number, the sign or unit that came off it, and the row's own unit. text
 * can point into number, so a copy only lasts as long as the one it came from.
 */
typedef struct
{
    char        number[16]; ///< the part in front of the tail, when there is one
    const char *text;       ///< what the row's font draws
    const char *tail;       ///< what came off the end, or NULL
    int         text_w;
    int         tail_w;
    int         unit_w;
} RowParts;

/** @brief One row with its size settled. */
typedef struct
{
    InkFont  ink;
    RowParts parts;
    int      left;  ///< the first pixel the ring leaves the row
    int      right; ///< the pixel after the last
    int      room;  ///< the width between them, with the panel's own padding off
} PickedRow;

// the fonts a row can draw in, biggest first. the two biggest are for the middle of the watch, where a
// panel is as wide at one end as the other
static int row_fonts(const GridCtx *gctx, const GhRow *row, InkFont tries[ROW_FONTS_MAX])
{
    int count = 0;

    switch (row->kind)
    {
        case GH_ROW_VALUE:
            if (gctx->level && (row->under || row->tall))
            {
                // with its captions beside it or no bar, the number has the height for it
                tries[count++] = (InkFont){ fonts_get(FONT_TEKO_80), 29, 51, "0123456789:", 80 };
            }
            if (gctx->level)
            {
                tries[count++] = (InkFont){ fonts_get(FONT_TEKO_72), 26, 46, ROW_NUMBERS, 72 };
                tries[count++] = (InkFont){ fonts_get(FONT_TEKO_64), 24, 40, ROW_NUMBERS, 64 };
            }
            tries[count++] = (InkFont){ fonts_get(FONT_TEKO_54), 20, 34, ROW_SPANS, 54 };
        // fall through
        case GH_ROW_CLOCK:
            if (row->kind == GH_ROW_CLOCK && gctx->level)
            {
                tries[count++] = (InkFont){ fonts_get(FONT_TEKO_54), 20, 34, ROW_SPANS, 54 };
            }
            tries[count++] = (InkFont){ fonts_get(FONT_TEKO_46), 17, 29, ROW_SPANS, 46 };
            tries[count++] = (InkFont){ fonts_get(FONT_TEKO_42), 16, 27, ROW_SPANS, 42 };
            tries[count++] = (InkFont){ fonts_get(FONT_TEKO_34), 12, 22, NULL, 34 };
            tries[count++] = (InkFont){ fonts_get(FONT_TEKO_26), 9, 17, NULL, 26 };
            tries[count++] = (InkFont){ fonts_get(FONT_TEKO_22), 8, 14, NULL, 22 };
            break;
        case GH_ROW_SMALL:
            if (gctx->level)
            {
                tries[count++] = (InkFont){ fonts_get(FONT_TEKO_26), 9, 17, NULL, 26 };
            }
            tries[count++] = (InkFont){ fonts_get(FONT_TEKO_22), 8, 14, NULL, 22 };
            tries[count++] = (InkFont){ fonts_get(FONT_TEKO_18), 7, 11, NULL, 18 };
            break;
        case GH_ROW_MONO:
            tries[count++] = (InkFont){ fonts_get(FONT_STM_14), 3, 10, NULL, 0 };
            tries[count++] = (InkFont){ fonts_get(FONT_STM_12), 3, 8, NULL, 0 };
            break;
        default:
            tries[count++] = (InkFont){ fonts_get_system_font(FONT_KEY_GOTHIC_14), 5, 9, NULL, 0 };
            break;
    }
    return count;
}

static int line_width(const char *text, GFont font)
{
    return graphics_text_layout_get_content_size(text, font, GRect(0, 0, 1000, 60), GTextOverflowModeFill,
                                                 GTextAlignmentLeft).w;
}

// splits a row up for a font and measures it. a sign or unit comes off a number the font has no letters for.
// false when the font still can't draw what is left
static bool row_parts(const GhRow *row, const InkFont *ink, RowParts *parts)
{
    int unit_w = trailing_width(row->unit);
    int under_w = trailing_width(row->under);
    *parts = (RowParts){ .text = row->text, .unit_w = unit_w > under_w ? unit_w : under_w };
    if (ink->glyphs)
    {
        size_t digits = strspn(row->text, ROW_NUMBERS);
        const char *tail = row->text + digits;
        tail += *tail == ' ' ? 1 : 0;
        bool splits = strlen(tail) <= ROW_TAIL_MAX && strcspn(tail, "0123456789") == strlen(tail);

        // the number itself has to draw whole too, since the biggest font has no minus
        if (strcspn(row->text, "0123456789") == strlen(row->text) || digits >= sizeof(parts->number) ||
            strspn(row->text, ink->glyphs) < (splits ? digits : strlen(row->text)))
        {
            return false;
        }
        if (splits && *tail)
        {
            memcpy(parts->number, row->text, digits);
            parts->text = parts->number;
            parts->tail = tail;
            parts->tail_w = line_width(tail, fonts_get(FONT_TEKO_26)) + TRAIL_GAP;
        }
    }
    parts->text_w = line_width(parts->text, ink->font);
    return true;
}

static bool row_shows(const GhRow *row)
{
    return row->text && row->text[0];
}

static bool row_is_reading(const GhRow *row)
{
    return row->kind == GH_ROW_VALUE || row->kind == GH_ROW_CLOCK;
}

// which row goes step places from the wide edge. a reading goes nearest it, where the panel is widest, and
// the captions past it still read downwards
static int row_at(const GridCtx *gctx, const GhRow *rows, int count, int step)
{
    if (!gctx->flat_below)
    {
        return step;
    }
    if (rows[0].kind == GH_ROW_VALUE)
    {
        return step == 0 ? 0 : count - step;
    }
    return count - 1 - step;
}

// the width the ring leaves a row, with the panel's own padding off it. a row past the panel's other edge has none
static int row_room(const GridCtx *gctx, int edge, int out, int height, int *left, int *right)
{
    int top = gctx->flat_below ? edge - out - height : edge + out;
    grid_span(gctx, top, top + height, left, right);
    if (top < ROW_EDGE || top + height > gctx->bounds.size.h - ROW_EDGE)
    {
        return 0;
    }
    return *right - *left - EDGE_PAD(gctx) * 2;
}

/**
 * @brief Picks the size of a quarter's reading: the biggest that fits and leaves every caption past it its
 * whole width. When no size does, such as with a long event title, it is the biggest that fits itself.
 *
 * @param gctx The grid context.
 * @param rows The rows.
 * @param count How many rows.
 * @param edge The line the panel's wide edge is on.
 * @param start How far from that edge the reading starts.
 * @return The size's place in the list row_fonts gives for the reading, or 0 with no reading.
 */
static int reading_size(const GridCtx *gctx, const GhRow *rows, int count, int edge, int start)
{
    const GhRow *reading = NULL;
    int first = 0;
    for (; first < count && !reading; first++)
    {
        const GhRow *row = &rows[row_at(gctx, rows, count, first)];
        reading = row->kind == GH_ROW_VALUE && row_shows(row) ? row : NULL;
    }
    if (!reading)
    {
        return 0;
    }

    InkFont tries[ROW_FONTS_MAX];
    int sizes = row_fonts(gctx, reading, tries);
    int fallback = -1;
    for (int size = 0; size < sizes; size++)
    {
        RowParts parts;
        int left = 0;
        int right = 0;
        if (!row_parts(reading, &tries[size], &parts) ||
            parts.text_w + parts.tail_w + parts.unit_w > row_room(gctx, edge, start, tries[size].ink_h, &left, &right))
        {
            continue;
        }
        fallback = fallback < 0 ? size : fallback;

        bool captions_fit = true;
        int out = start + tries[size].ink_h + ROW_GAP;
        for (int step = first; step < count && captions_fit; step++)
        {
            const GhRow *row = &rows[row_at(gctx, rows, count, step)];
            if (!row_shows(row))
            {
                continue;
            }
            InkFont caption[ROW_FONTS_MAX];
            int last = row_fonts(gctx, row, caption) - 1;
            captions_fit = line_width(row->text, caption[last].font) + row->beside + mark_room(row) <= row_room(gctx, edge, out, caption[last].ink_h, &left, &right);
            out += caption[last].ink_h + ROW_GAP;
        }
        if (captions_fit)
        {
            return size;
        }
    }
    return fallback < 0 ? sizes - 1 : fallback;
}

// the same, matched to the number in the panel beside this one
static int shared_reading_size(const GridCtx *gctx, const GhRow *rows, int count, int edge, int start, bool record)
{
    const GhRow *reading = &rows[0];
    for (int index = 0; index < count; index++)
    {
        reading = rows[index].kind == GH_ROW_VALUE ? &rows[index] : reading;
    }

    InkFont tries[ROW_FONTS_MAX];
    int sizes = row_fonts(gctx, reading, tries);
    int size = reading_size(gctx, rows, count, edge, start);
    int shared = grid_share_size(gctx, SHARE_BIG, tries[size].teko, record);
    while (tries[size].teko > shared && size < sizes - 1)
    {
        size++;
    }
    return size;
}

// settles a row's size for where it goes, from one size on, stepping down while it runs past the room there
static void pick_row(const GridCtx *gctx, const GhRow *row, int from, int edge, int out, PickedRow *pick)
{
    InkFont tries[ROW_FONTS_MAX];
    int sizes = row_fonts(gctx, row, tries);

    for (int size = from; size < sizes; size++)
    {
        pick->ink = tries[size];
        pick->room = row_room(gctx, edge, out, tries[size].ink_h, &pick->left, &pick->right);
        if (row_parts(row, &tries[size], &pick->parts) &&
            pick->parts.text_w + pick->parts.tail_w + pick->parts.unit_w + row->beside + mark_room(row) <= pick->room)
        {
            break;
        }
    }
}

/**
 * @brief Draws a row against the middle of the watch.
 *
 * @param gctx The grid context.
 * @param row The row.
 * @param pick The size settled for it and the room it has.
 * @param top The first line its own pixels touch.
 * @return The rect they take.
 */
static GRect draw_row(GridCtx *gctx, const GhRow *row, const PickedRow *pick, int top)
{
    const InkFont *ink = &pick->ink;
    const RowParts *parts = &pick->parts;
    int after = parts->tail_w + parts->unit_w;
    int text_w = parts->text_w + after > pick->room ? pick->room - after : parts->text_w;
    const InkFont tail = { .teko = 26 };
    bool first = parts->unit_w && unit_first(gctx, row->unit ? row->unit : row->under);
    int trail = parts->unit_w && !first ? 0 : parts->tail ? text_side(parts->tail, &tail, true) : text_side(parts->text, ink, true);
    int x = spine_x(gctx, pick->left, pick->right, text_w + after, text_side(parts->text, ink, false), trail);
    GRect box = GRect(x, top, text_w + after, ink->ink_h);
    int unit_x = x + text_w + parts->tail_w + TRAIL_GAP;
    if (first)
    {
        unit_x = x - FIRST_GAP;
        x += parts->unit_w;
        box = GRect(unit_x, top, text_w + after + FIRST_GAP, ink->ink_h);
    }

    // a caption cut short gets a box one line tall, so it ends in dots rather than wrapping
    bool reading = row_is_reading(row) || row->kind == GH_ROW_SMALL;
    graphics_context_set_text_color(gctx->ctx, row->color ? *row->color : reading ? gctx->color_value : gctx->color_subtitle);
    graphics_draw_text(gctx->ctx, parts->text, ink->font, GRect(x, top - ink->ink_top, text_w + 2, reading ? 100 : 16),
                       reading ? GTextOverflowModeFill : GTextOverflowModeTrailingEllipsis, GTextAlignmentLeft, NULL);
    x += text_w;
    if (parts->tail)
    {
        // Teko 26's capitals are 17 lines tall, 9 down its box, and stand on the number's own line
        graphics_draw_text(gctx->ctx, parts->tail, fonts_get(FONT_TEKO_26), GRect(x + TRAIL_GAP, top + ink->ink_h - 26, parts->tail_w + 2, 30),
                           GTextOverflowModeFill, GTextAlignmentLeft, NULL);
    }
    if (parts->unit_w)
    {
        // two lines keep the same side against the number, whichever is the longer
        const char *const lines[] = { row->unit, row->under };
        int unit_y = unit_top(gctx, top, ink->ink_h, row->unit && row->under ? UNIT_PITCH + UNIT_INK_H : UNIT_INK_H);
        graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
        for (size_t line = 0; line < ARRAY_LENGTH(lines); line++)
        {
            if (!lines[line])
            {
                continue;
            }
            int line_x = first ? unit_x + parts->unit_w - trailing_width(lines[line]) : unit_x;
            graphics_draw_text(gctx->ctx, lines[line], fonts_get(FONT_STM_12), GRect(line_x, unit_y - UNIT_INK_TOP, parts->unit_w, 14),
                               GTextOverflowModeFill, GTextAlignmentLeft, NULL);
            unit_y += UNIT_PITCH;
        }
    }
    if (row->mark)
    {
        // the row's outer end is its right in the right column and its left in the left one
        GSize art = icon_art(row->mark);
        int mark_x = gctx->spine_right ? box.origin.x - MARK_GAP - art.w : box.origin.x + box.size.w + MARK_GAP;
        draw_art(gctx, row->mark, mark_x, top + (ink->ink_h - art.h) / 2);
    }
    return box;
}

// an icon's own pixels, without the see-through margin
static GSize icon_art(uint32_t res)
{
    GSize is = icon_size(res);
    IconMargins trim = icon_margins(res);
    return is.w ? GSize(is.w - trim.e - trim.w, is.h - trim.n - trim.s) : GSizeZero;
}

// draws an icon with its own pixels starting at a point
static void draw_art(GridCtx *gctx, uint32_t res, int x, int y)
{
    GSize is = icon_size(res);
    IconMargins trim = icon_margins(res);
    icon_draw_rect(gctx, res, GRect(x - trim.w, y - trim.n, is.w, is.h));
}

// an icon's own pixels, or those of the letters in its place. Share Tech Mono 14's capitals are 10 lines tall,
// 4 down their box, and each letter ends with a blank edge
static GSize spec_art(uint32_t res, const char *letters)
{
    return letters ? GSize(letters_width(letters, FONT_STM_14) - LETTERS_SIDE, 10) : icon_art(res);
}

// draws an icon, or the letters in its place, with its own pixels starting at a point
static void draw_spec(GridCtx *gctx, uint32_t res, const char *letters, int x, int y)
{
    if (!letters)
    {
        draw_art(gctx, res, x, y);
        return;
    }
    graphics_context_set_text_color(gctx->ctx, gctx->color_icon);
    graphics_draw_text(gctx->ctx, letters, fonts_get(FONT_STM_14), GRect(x, y - 4, letters_width(letters, FONT_STM_14) + 2, 18),
                       GTextOverflowModeFill, GTextAlignmentLeft, NULL);
}

/**
 * @brief Draws an icon in the room between a reading and the ring, level with the reading.
 *
 * @param gctx The grid context.
 * @param res The icon.
 * @param letters Letters to draw in its place, or NULL.
 * @param reading The rect the reading's own pixels take.
 * @return False when it does not fit there, and nothing is drawn.
 */
static bool icon_beside(GridCtx *gctx, uint32_t res, const char *letters, GRect reading)
{
    int left = 0;
    int right = 0;
    grid_span(gctx, reading.origin.y, reading.origin.y + reading.size.h, &left, &right);
    int from = gctx->spine_right ? left + PANEL_PAD : reading.origin.x + reading.size.w + PANEL_PAD;
    int to = gctx->spine_right ? reading.origin.x - PANEL_PAD : right - PANEL_PAD;

    GSize art = spec_art(res, letters);
    if (art.w == 0 || art.w > to - from || art.h > reading.size.h + ROW_ICON_OVER)
    {
        return false;
    }

    draw_spec(gctx, res, letters, from + (to - from - art.w) / 2, reading.origin.y + (reading.size.h - art.h) / 2);
    return true;
}

// a bar along the panel's wide edge, as wide as the ring leaves it
static GRect edge_bar(const GridCtx *gctx, int edge, int out, int bar_h, int most)
{
    int left = 0;
    int right = 0;
    row_room(gctx, edge, out, bar_h, &left, &right);
    int width = right - left - BAR_ENDS;
    width = width > most ? most : width;
    return GRect(spine_x(gctx, left, right, width, 0, 0),
                 gctx->flat_below ? edge - out - bar_h : edge + out, width, bar_h);
}

/**
 * @brief Finds room for an icon in a middle panel's far corner by the ring, across from its captions.
 *
 * @param gctx The grid context.
 * @param art The icon's own size.
 * @param far The far border.
 * @param reading The reading's size.
 * @param captions_w The widest caption on the far edge.
 * @param start The nearest to the header the reading can go.
 * @param out How far from the header the reading is. It moves in towards start when that clears the icon.
 * @param spot Filled with the icon's top left.
 * @return False when the icon meets the reading or a caption wherever the reading goes.
 */
static bool corner_spot(const GridCtx *gctx, GSize art, int far, GSize reading, int captions_w, int start, int *out, GPoint *spot)
{
    const int clear_gap = 2; // between the icon and a reading under or over it
    int edge = gctx->flat_below ? gctx->body.origin.y + gctx->body.size.h : gctx->body.origin.y;
    int space = gctx->flat_below ? edge - far : far - edge;
    int top = gctx->flat_below ? far + ROW_EDGE : far - ROW_EDGE - art.h;
    int left = 0;
    int right = 0;
    grid_span(gctx, top, top + art.h, &left, &right);
    *spot = GPoint(gctx->spine_right ? left + RING_PAD : right - RING_PAD - art.w, top);

    int beside = right - left - BAR_ENDS - art.w - ROW_GAP; // the width the icon leaves its lines
    if (captions_w > beside)
    {
        return false;
    }
    if (reading.w <= beside)
    {
        return true;
    }

    int furthest = space - ROW_EDGE - art.h - clear_gap - reading.h;
    *out = *out > furthest ? furthest : *out;
    return furthest >= start;
}

/**
 * @brief Fills a big panel in the middle of the watch, where it is as wide at one end as the other.
 *
 * The bar goes tight against the header, and the captions along the far edge by the middle of the watch. The
 * reading gets everything between them, and stands on the bar. The icon goes across from the captions, out by
 * the ring, so the two columns mirror each other.
 *
 * @param gctx The grid context.
 * @param rows The rows, as gh_quarter takes them. One of them has to be a reading.
 * @param count How many rows.
 * @param bar_h The height to keep for a bar, or 0 for none.
 * @param icons Pictures to try, the first that fits being drawn.
 * @param icon_count How many pictures.
 * @return The bar's rect, for the caller to draw in, or an empty one with no bar.
 */
static GRect fill_middle(GridCtx *gctx, const GhRow *rows, int count, int bar_h, const uint32_t *icons, int icon_count)
{
    int edge = gctx->flat_below ? gctx->body.origin.y + gctx->body.size.h : gctx->body.origin.y;
    int far = gctx->flat_below ? 1 : gctx->bounds.size.h - 1;
    int space = gctx->flat_below ? edge - far : far - edge;
    int start = ROW_EDGE + (bar_h > 0 ? bar_h + ROW_GAP : 0);
    const GhRow *reading = NULL;
    int captions_h = 0;
    int captions_w = 0;

    for (int index = 0; index < count; index++)
    {
        const GhRow *row = &rows[index];
        if (row_is_reading(row))
        {
            reading = row;
        }
        else if (row_shows(row))
        {
            PickedRow pick;
            pick_row(gctx, row, 0, edge, start, &pick);
            captions_h += pick.ink.ink_h + ROW_GAP;
            int caption_w = pick.parts.text_w + mark_room(row);
            captions_w = caption_w > captions_w ? caption_w : captions_w;
        }
    }

    // an @ hangs under its line, which is into the bar or the header when that is below
    start += gctx->flat_below && strchr(reading->text, '@') ? 3 : 0;

    // the biggest size that leaves the icon its corner, or just the biggest that fits when none does. with
    // no bar to stand on it sits in the middle of the height it has, unless it asks for the header. under a bar, a number with its captions
    // beside it goes down to the far edge where they would be
    int height = space - start - captions_h - ROW_EDGE;
    InkFont tries[ROW_FONTS_MAX];
    int sizes = row_fonts(gctx, reading, tries);
    PickedRow pick;
    int out = start;
    int icon = -1;
    GPoint spot = GPointZero;
    bool fitted = false;
    int from = 0;
    for (bool matched = false; !matched;)
    {
        for (int size = from; size < sizes && icon < 0; size++)
        {
            PickedRow tried = { .ink = tries[size] };
            int spare = height - tried.ink.ink_h;
            int tried_out = start + (bar_h == 0 ? (reading->tall ? 0 : spare / 2) : reading->under && !gctx->flat_below ? spare : 0);
            tried.room = row_room(gctx, edge, tried_out, tried.ink.ink_h, &tried.left, &tried.right) + RING_SPARE;
            bool fits = tried.ink.ink_h <= height && row_parts(reading, &tried.ink, &tried.parts) &&
                        tried.parts.text_w + tried.parts.tail_w + tried.parts.unit_w <= tried.room;
            if (!fits && (fitted || size < sizes - 1))
            {
                continue;
            }

            GSize taken = GSize(tried.parts.text_w + tried.parts.tail_w + tried.parts.unit_w, tried.ink.ink_h);
            int moved = tried_out;
            for (int index = 0; index < icon_count && icon < 0; index++)
            {
                GSize art = icon_art(icons[index]);
                moved = tried_out;
                icon = art.w && corner_spot(gctx, art, far, taken, captions_w, start, &moved, &spot) ? index : -1;
            }
            if (icon >= 0 || !fitted)
            {
                out = icon >= 0 ? moved : tried_out;
                pick = tried;
                row_parts(reading, &pick.ink, &pick.parts); // its text can point into itself, so it is split again in place
            }
            fitted = true;
            if (icon_count == 0)
            {
                break;
            }
        }

        // a clock has no size to match, and the second time round has matched it already
        int shared = reading->kind == GH_ROW_VALUE && from == 0 ? grid_share_size(gctx, SHARE_BIG, pick.ink.teko, true) : pick.ink.teko;
        matched = shared >= pick.ink.teko;
        if (!matched)
        {
            for (from = 1; from < sizes - 1 && tries[from].teko > shared; from++)
            {
            }
            icon = -1;
            fitted = false;
        }
    }
    if (icon >= 0)
    {
        draw_art(gctx, icons[icon], spot.x, spot.y);
    }
    pick.room = row_room(gctx, edge, out, pick.ink.ink_h, &pick.left, &pick.right) + RING_SPARE;
    draw_row(gctx, reading, &pick, gctx->flat_below ? edge - out - pick.ink.ink_h : edge + out);

    // the captions read downwards from the far edge, or down to it
    int top = gctx->flat_below ? far + ROW_EDGE : far - ROW_EDGE - captions_h + ROW_GAP;
    for (int index = 0; index < count; index++)
    {
        const GhRow *row = &rows[index];
        if (!row_is_reading(row) && row_shows(row))
        {
            PickedRow caption;
            pick_row(gctx, row, 0, edge, start, &caption);
            grid_span(gctx, top, top + caption.ink.ink_h, &caption.left, &caption.right);
            caption.room = caption.right - caption.left - EDGE_PAD(gctx) * 2;
            draw_row(gctx, row, &caption, top);
            top += caption.ink.ink_h + ROW_GAP;
        }
    }
    return bar_h > 0 ? edge_bar(gctx, edge, ROW_EDGE, bar_h, gctx->bounds.size.w) : GRectZero;
}

// how far in a stack of rows starts in the middle of the watch, which leaves the same room at both ends
static int stack_start(const GridCtx *gctx, const GhRow *rows, int count, int edge)
{
    int out = ROW_EDGE;
    for (int step = 0; step < count; step++)
    {
        const GhRow *row = &rows[row_at(gctx, rows, count, step)];
        if (row_shows(row))
        {
            PickedRow pick;
            pick_row(gctx, row, row->kind == GH_ROW_VALUE ? shared_reading_size(gctx, rows, count, edge, out, false) : 0, edge, out, &pick);
            out += pick.ink.ink_h + ROW_GAP;
        }
    }

    int space = gctx->flat_below ? edge - 1 : gctx->bounds.size.h - 1 - edge;
    int spare = space - (out - ROW_GAP + ROW_EDGE);
    return ROW_EDGE + (spare > 0 ? spare / 2 : 0);
}

GRect gh_quarter(GridCtx *gctx, const GhRow *rows, int count, int bar_h, const uint32_t *icons, int icon_count,
                 GRect *placed)
{
    // a caller that asks where its rows went draws something beside them, so it keeps them stacked together
    if (gctx->level && !placed)
    {
        return fill_middle(gctx, rows, count, bar_h, icons, icon_count);
    }

    const int bar_most = 96; // the width a bar has on a square watch
    int edge = gctx->flat_below ? gctx->body.origin.y + gctx->body.size.h : gctx->body.origin.y;
    int out = gctx->level ? stack_start(gctx, rows, count, edge) : ROW_EDGE; // how far out from the wide edge the next thing goes
    if (gctx->flat_below && bar_h == 0 && row_shows(&rows[0]) && strchr(rows[0].text, '@'))
    {
        out += 3; // an @ hangs under its line, into the border
    }
    GRect reading_box = GRectZero;
    GRect bar = GRectZero;

    if (bar_h > 0)
    {
        bar = edge_bar(gctx, edge, out, bar_h, bar_most);
        out += bar_h + ROW_GAP;
    }

    for (int step = 0; step < count; step++)
    {
        int index = row_at(gctx, rows, count, step);
        const GhRow *row = &rows[index];
        if (!row_shows(row))
        {
            continue;
        }

        PickedRow pick;
        pick_row(gctx, row, row->kind == GH_ROW_VALUE ? shared_reading_size(gctx, rows, count, edge, out, true) : 0, edge, out, &pick);
        GRect box = draw_row(gctx, row, &pick, gctx->flat_below ? edge - out - pick.ink.ink_h : edge + out);
        if (placed)
        {
            placed[index] = box;
        }
        if (row->kind == GH_ROW_VALUE)
        {
            reading_box = box;
        }
        out += pick.ink.ink_h + ROW_GAP;
    }

    // a corner's icon goes past the last row, where it stays put however long the reading gets. beside the
    // reading is only for an icon with no room there. the bigger icons come first
    int from = gctx->flat_below ? edge - out + ROW_GAP : edge + out - ROW_GAP;
    for (int icon = 0; icon < icon_count && !gctx->level; icon++)
    {
        if (icon_past(gctx, icon_quarter_res(icons[icon]), NULL, from) || icon_past(gctx, icons[icon], NULL, from))
        {
            return bar;
        }
    }
    for (int icon = 0; icon < icon_count; icon++)
    {
        if ((reading_box.size.w > 0 && icon_beside(gctx, icons[icon], NULL, reading_box)) || icon_past(gctx, icons[icon], NULL, from))
        {
            break;
        }
    }
    return bar;
}

// the blank edge a value and its unit end with, by the middle of the watch
static int reading_trail(const GridCtx *gctx, const char *val, const InkFont *ink, const char *trailing)
{
    return trailing && trailing[0] && !unit_first(gctx, trailing) ? 0 : text_side(val, ink, true);
}

// a value with its unit after it, or before it when unit_first says so. ink_box is where the value's own
// pixels go with the unit after it, and the two swap places in the same span. unit_top says
// which line the unit is on
static void draw_value(GridCtx *gctx, const char *val, const InkFont *ink, const char *trailing, GRect ink_box)
{
    int value_x = ink_box.origin.x;
    int unit_x = ink_box.origin.x + ink_box.size.w + TRAIL_GAP;
    if (unit_first(gctx, trailing))
    {
        unit_x = ink_box.origin.x;
        value_x = ink_box.origin.x + unit_room(gctx, trailing);
    }
    int unit_y = unit_top(gctx, ink_box.origin.y, ink->ink_h, UNIT_INK_H) - UNIT_INK_TOP;

    graphics_context_set_text_color(gctx->ctx, gctx->color_value);
    graphics_draw_text(gctx->ctx, val, ink->font, GRect(value_x, ink_box.origin.y - ink->ink_top, ink_box.size.w + 2, 40),
                       GTextOverflowModeFill, GTextAlignmentLeft, NULL);
    if (trailing && trailing[0])
    {
        graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
        graphics_draw_text(gctx->ctx, trailing, fonts_get(FONT_STM_12),
                           GRect(unit_x, unit_y, trailing_width(trailing), 14),
                           GTextOverflowModeFill, GTextAlignmentLeft, NULL);
    }
}

#define CORNER_GAP 3  ///< from a corner's wide edge to its reading, and from that to whatever is past it

/**
 * @brief Draws a small panel's reading in a corner, along the panel's wide edge where the ring leaves the
 * most width, at the biggest size that fits.
 *
 * @param gctx The grid context.
 * @param val The reading.
 * @param trailing A small unit, or NULL.
 * @param big True to start at the size a corner with no header starts at, for a short word such as OFF.
 * @return The rect its own pixels take.
 */
static GRect corner_reading(GridCtx *gctx, const char *val, const char *trailing, bool big)
{
    InkFont tries[ROW_FONTS_MAX];
    int sizes = 0;
    if (gctx->headerless || big)
    {
        tries[sizes++] = (InkFont){ fonts_get(FONT_TEKO_34), 12, 22, NULL, 34 };
    }
    tries[sizes++] = (InkFont){ fonts_get(FONT_TEKO_26), 9, 17, NULL, 26 };
    tries[sizes++] = (InkFont){ fonts_get(FONT_TEKO_24), 9, 15, NULL, 24 };
    tries[sizes++] = (InkFont){ fonts_get(FONT_TEKO_22), 8, 14, NULL, 22 };
    tries[sizes++] = (InkFont){ fonts_get(FONT_TEKO_18), 7, 11, NULL, 18 };

    int edge = gctx->flat_below ? gctx->bounds.size.h - 1 : 1;
    // a straight header covers the wide edge
    if (!gctx->headerless && !gctx->rim)
    {
        edge = gctx->flat_below ? gctx->body.origin.y + gctx->body.size.h : gctx->body.origin.y;
    }
    edge -= gctx->flat_below && strchr(val, '@') ? 2 : 0; // which hangs under its line

    bool unit_past = gctx->unit_at == UNIT_PAST && trailing && trailing[0];
    // the size goes by the plain width. a unit that goes first lies along the wide edge, where the ring is
    // further out than beside the number, so the little more it takes never costs the number a size
    int fit_w = unit_past ? 0 : trailing_width(trailing);
    int trail_w = unit_past ? 0 : unit_room(gctx, trailing);
    int left = 0;
    int right = 0;
    int size = 0;
    int text_w = line_width(val, tries[0].font);
    while (text_w + fit_w > row_room(gctx, edge, CORNER_GAP, tries[size].ink_h, &left, &right) + CORNER_SPARE && size < sizes - 1)
    {
        text_w = line_width(val, tries[++size].font);
        row_room(gctx, edge, CORNER_GAP, tries[size].ink_h, &left, &right);
    }

    int shared = grid_share_size(gctx, gctx->rim_bar ? SHARE_SMALL_BAR : SHARE_SMALL, tries[size].teko, true);
    while (tries[size].teko > shared && size < sizes - 1)
    {
        text_w = line_width(val, tries[++size].font);
        row_room(gctx, edge, CORNER_GAP, tries[size].ink_h, &left, &right);
    }

    InkFont ink = tries[size];
    int top = gctx->flat_below ? edge - CORNER_GAP - ink.ink_h : edge + CORNER_GAP;
    int x = spine_x(gctx, left, right, text_w + trail_w, text_side(val, &ink, false), reading_trail(gctx, val, &ink, unit_past ? NULL : trailing));
    draw_value(gctx, val, &ink, unit_past ? NULL : trailing, GRect(x, top, text_w, ink.ink_h));
    if (!unit_past)
    {
        return GRect(x, top, text_w + trail_w, ink.ink_h);
    }

    // the unit's own line goes past the number, toward the ring, and against the middle of the watch as it does
    int unit_w = trailing_width(trailing) - TRAIL_GAP;
    int past_top = gctx->flat_below ? top - CORNER_GAP - UNIT_INK_H : top + ink.ink_h + CORNER_GAP;
    grid_span(gctx, past_top, past_top + UNIT_INK_H, &left, &right);
    int unit_x = spine_x(gctx, left, right, unit_w, 1, 1);
    graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
    graphics_draw_text(gctx->ctx, trailing, fonts_get(FONT_STM_12), GRect(unit_x, past_top - UNIT_INK_TOP, unit_w + 2, 14),
                       GTextOverflowModeFill, GTextAlignmentLeft, NULL);

    int from_x = x < unit_x ? x : unit_x;
    int to_x = x + text_w > unit_x + unit_w ? x + text_w : unit_x + unit_w;
    return GRect(from_x, gctx->flat_below ? past_top : top, to_x - from_x, ink.ink_h + CORNER_GAP + UNIT_INK_H);
}

#define SMALL_GAP 2 ///< around what a small tile in the middle of the watch holds, which is 27 lines under a header

/**
 * @brief Fills a small panel in the middle rows: the reading at the biggest size that fits, and its icon out
 * by the ring. With a bar, the bar goes tight against the header and the reading gets the rest.
 *
 * @param gctx The grid context.
 * @param val The reading.
 * @param trailing A small unit, or NULL.
 * @param icon The icon, or NULL.
 * @param bar_pct How full the bar is from 0 to 100, or below 0 for no bar.
 * @param beside Room to keep for something the caller draws beside the reading. It only counts when
 * no icon is drawn.
 * @return The rect the reading's own pixels take.
 */
static GRect fill_small(GridCtx *gctx, const char *val, const char *trailing, const IconSpec *icon, int bar_pct, int beside)
{
    const InkFont tries[] = {
        { fonts_get(FONT_TEKO_34), 12, 22, NULL, 34 }, { fonts_get(FONT_TEKO_26), 9, 17, NULL, 26 },
        { fonts_get(FONT_TEKO_24), 9, 15, NULL, 24 },  { fonts_get(FONT_TEKO_22), 8, 14, NULL, 22 },
    };
    // the lines between the header and the far border
    int from = 1;
    int to = gctx->bounds.size.h - 1;
    if (!gctx->headerless && gctx->flat_below)
    {
        to = gctx->body.origin.y + gctx->body.size.h - 1;
    }
    else if (!gctx->headerless)
    {
        from = gctx->body.origin.y;
    }

    if (bar_pct >= 0)
    {
        int bar_y = gctx->flat_below ? to - SMALL_GAP - BAR_1X2_H : from + SMALL_GAP;
        int left = 0;
        int right = 0;
        grid_span(gctx, bar_y, bar_y + BAR_1X2_H, &left, &right);
        int bar_w = right - left - BAR_ENDS;
        gh_progress_bar(gctx, GRect(spine_x(gctx, left, right, bar_w, 0, 0), bar_y, bar_w, BAR_1X2_H), bar_pct);
        from += gctx->flat_below ? 0 : SMALL_GAP + BAR_1X2_H;
        to -= gctx->flat_below ? SMALL_GAP + BAR_1X2_H : 0;
    }

    int height = to - from;
    uint32_t res = icon ? icon->res : 0;
    if (res && icon_art(res).h > height - SMALL_GAP)
    {
        res = icon_corner_res(res);
    }
    const char *letters = icon ? icon->letters : NULL;
    GSize art = res ? spec_art(res, letters) : GSizeZero;
    art = art.h > height - SMALL_GAP ? GSizeZero : art;

    // the little more a unit takes when it goes first comes out of the gap by the icon, so it never costs a size
    int fit_w = trailing_width(trailing);
    int trail_w = unit_room(gctx, trailing);
    int left = 0;
    int right = 0;
    int top = 0;
    int text_w = 0;
    // an @ hangs under its line, and at the biggest size that reaches the header
    int size = strchr(val, '@') ? 1 : 0;
    for (; size < (int)ARRAY_LENGTH(tries); size++)
    {
        top = from + (height - tries[size].ink_h) / 2;
        grid_span(gctx, top, top + tries[size].ink_h, &left, &right);
        text_w = line_width(val, tries[size].font);
        int taken = art.w ? art.w : beside;
        int room = right - left - BAR_ENDS - (taken ? taken + ROW_GAP : 0);
        if (size == (int)ARRAY_LENGTH(tries) - 1 || (tries[size].ink_h <= height - SMALL_GAP && text_w + fit_w <= room))
        {
            break;
        }
    }

    int shared = grid_share_size(gctx, bar_pct >= 0 ? SHARE_SMALL_BAR : SHARE_SMALL, tries[size].teko, true);
    while (tries[size].teko > shared && size < (int)ARRAY_LENGTH(tries) - 1)
    {
        size++;
        top = from + (height - tries[size].ink_h) / 2;
        grid_span(gctx, top, top + tries[size].ink_h, &left, &right);
        text_w = line_width(val, tries[size].font);
    }

    InkFont ink = tries[size];
    int x = spine_x(gctx, left, right, text_w + trail_w, text_side(val, &ink, false), reading_trail(gctx, val, &ink, trailing));
    draw_value(gctx, val, &ink, trailing, GRect(x, top, text_w, ink.ink_h));
    if (art.w)
    {
        // by its own lines, since a taller reading reaches where the ring is closer in
        int icon_top = from + (height - art.h) / 2;
        grid_span(gctx, icon_top, icon_top + art.h, &left, &right);
        draw_spec(gctx, res, letters, gctx->spine_right ? left + RING_PAD : right - RING_PAD - art.w, icon_top);
    }
    return GRect(x, top, text_w + trail_w, ink.ink_h);
}

GRect gh_reading_1x2(GridCtx *gctx, const char *val, int beside)
{
    return gctx->narrow ? corner_reading(gctx, val, NULL, false) : fill_small(gctx, val, NULL, NULL, -1, beside);
}

void gh_word_1x2(GridCtx *gctx, const char *word)
{
    if (gctx->narrow)
    {
        corner_reading(gctx, word, NULL, true);
        return;
    }
    fill_small(gctx, word, NULL, NULL, -1, 0);
}

int gh_out(const GridCtx *gctx, int out, int height)
{
    if (gctx->flat_below)
    {
        return gctx->body.origin.y + gctx->body.size.h - out - height;
    }
    return gctx->body.origin.y + out;
}

int gh_spine_x(const GridCtx *gctx, const char *text, int size, int width)
{
    const InkFont ink = { .teko = size };
    int left = gctx->bounds.origin.x;
    return spine_x(gctx, left, left + gctx->bounds.size.w, width, text_side(text, &ink, false), text_side(text, &ink, true));
}

void gh_centre_line(GridCtx *gctx, const char *text, GColor color, int top)
{
    const int cap_h = 8;
    int cap_top = 4; // the empty lines over a capital in its text box
    int left = 0;
    int right = 0;
    grid_span(gctx, top, top + cap_h, &left, &right);
    int room = right - left - PANEL_PAD * 2;

    // Gothic is narrower, so a line too long for Share Tech Mono keeps more of its words in that
    GFont font = fonts_get(FONT_STM_12);
    if (line_width(text, font) > room)
    {
        font = fonts_get_system_font(FONT_KEY_GOTHIC_14);
        cap_top = 5;
    }
    graphics_context_set_text_color(gctx->ctx, color);
    graphics_draw_text(gctx->ctx, text, font, GRect(left + PANEL_PAD, top - cap_top, room, 16),
                       GTextOverflowModeTrailingEllipsis, GTextAlignmentCenter, NULL);
}

// in the middle of the watch the two share the height, each in the middle of its half, at the biggest size they
// both fit, with their icons in one column out by the ring and a dotted line between them
void gh_quarter_pair(GridCtx *gctx, const GhPairRow rows[2])
{
    int first = gctx->flat_below ? 1 : gctx->body.origin.y;
    int last = gctx->flat_below ? gctx->body.origin.y + gctx->body.size.h : gctx->bounds.size.h - 1;
    int left = 0;
    int right = 0;
    grid_span(gctx, first, last, &left, &right);

    GSize upper = spec_art(rows[0].icon, rows[0].letters);
    GSize lower = spec_art(rows[1].icon, rows[1].letters);
    int column = upper.w > lower.w ? upper.w : lower.w;
    int room = right - left - BAR_ENDS - column - ROW_GAP;

    const InkFont tries[] = {
        { fonts_get(FONT_TEKO_46), 17, 29, ROW_SPANS, 46 }, { fonts_get(FONT_TEKO_42), 16, 27, ROW_SPANS, 42 },
        { fonts_get(FONT_TEKO_34), 12, 22, NULL, 34 },      { fonts_get(FONT_TEKO_26), 9, 17, NULL, 26 },
    };
    PickedRow picks[2];
    GhRow readings[2];
    bool fits = false;
    for (size_t size = 0; size < ARRAY_LENGTH(tries) && !fits; size++)
    {
        fits = true;
        for (int row = 0; row < 2; row++)
        {
            readings[row] = (GhRow){ .kind = GH_ROW_VALUE, .text = rows[row].value, .unit = rows[row].unit };
            picks[row] = (PickedRow){ .ink = tries[size], .left = left, .right = right, .room = room };
            fits = row_parts(&readings[row], &tries[size], &picks[row].parts) && fits;
            fits = fits && picks[row].parts.text_w + picks[row].parts.tail_w + picks[row].parts.unit_w <= room;
        }
    }

    int ink_h = picks[0].ink.ink_h;
    int line = (first + last) / 2;
    for (int row = 0; row < 2; row++)
    {
        // each in the middle of its side of the line. an odd pixel goes on the outside of both
        int top = row == 0 ? line - ink_h - (line - first - ink_h) / 2 : line + 1 + (last - line - 1 - ink_h) / 2;
        draw_row(gctx, &readings[row], &picks[row], top);

        GSize art = spec_art(rows[row].icon, rows[row].letters);
        int x = gctx->spine_right ? left + RING_PAD : right - RING_PAD - column;
        draw_spec(gctx, rows[row].icon, rows[row].letters, x + (column - art.w) / 2, top + (ink_h - art.h) / 2);
    }

    gh_dotted_across(gctx, line);
}

void gh_dotted_across(GridCtx *gctx, int y)
{
    if (gctx->borderless)
    {
        return;
    }

    // grid_span keeps clear of the ring by RING_CLEAR, so the border there is one more out
    int left = 0;
    int right = 0;
    grid_span(gctx, y, y + 1, &left, &right);
    int end = gctx->bounds.origin.x + gctx->bounds.size.w;
    int from = left > gctx->bounds.origin.x ? left - RING_CLEAR + 1 : gctx->bounds.origin.x + 1;
    int to = right < end ? right + RING_CLEAR - 1 : end - 1;
    graphics_context_set_stroke_color(gctx->ctx, gctx->color_accent);
    for (int x = from + 1; x < to; x += 2)
    {
        graphics_draw_pixel(gctx->ctx, GPoint(x, y));
    }
}

void gh_dotted_down(GridCtx *gctx, int x, int from, int to)
{
    if (gctx->borderless)
    {
        return;
    }

    graphics_context_set_stroke_color(gctx->ctx, gctx->color_accent);
    for (int y = from; y < to; y += 2)
    {
        int left = 0;
        int right = 0;
        grid_span(gctx, y, y + 1, &left, &right);
        if (x > left - RING_CLEAR && x < right + RING_CLEAR - 1)
        {
            graphics_draw_pixel(gctx->ctx, GPoint(x, y));
        }
    }
}

// halfway from one channel to another, with an odd step going toward the second
static int halfway(int from, int to)
{
    return (from + to + (to > from)) / 2;
}

static GColor halfway_to(GColor color, GColor end)
{
    color.r = halfway(color.r, end.r);
    color.g = halfway(color.g, end.g);
    color.b = halfway(color.b, end.b);
    return color;
}

GColor gh_lit(GColor color)
{
    return halfway_to(color, gcolor_legible_over(theme_background(settings_u8(SETTING_THEME))));
}

GColor gh_dimmed(GColor color)
{
    GColor under = theme_background(settings_u8(SETTING_THEME));
    color.r = (color.r * 2 + under.r) / 3;
    color.g = (color.g * 2 + under.g) / 3;
    color.b = (color.b * 2 + under.b) / 3;
    return color;
}

GColor gh_band(GColor color)
{
    GColor under = theme_background(settings_u8(SETTING_THEME));
    GColor band = gh_dimmed(color);

    // a pale colour is still too bright for words there, so it goes further
    bool reads = gcolor_equal(gcolor_legible_over(band), gcolor_legible_over(under));
    return reads ? band : halfway_to(color, under);
}

#define BLOCK_GAP 3     ///< between everything a corner stacks, and from its wide edge to the nearest
#define BLOCK_LABEL_H 8 ///< Share Tech Mono 12's capitals
#define BLOCK_VALUE_H 17 ///< Teko 26's digits
#define BLOCK_H (BLOCK_LABEL_H + BLOCK_GAP + BLOCK_VALUE_H)
#define BLOCK_RIM_CLEAR 3 ///< kept between the dotted line and what rides the ring, on top of the line's own gap

static void corner_block(GridCtx *gctx, const GhBlock *block, int top)
{
    const InkFont small = { .teko = 0 };
    const InkFont big = { .teko = 26 };
    int end = gctx->bounds.size.w;
    int label_w = trailing_width(block->label);
    int unit_w = block->unit ? TRAIL_GAP + trailing_width(block->unit) : 0;
    int value_w = graphics_text_layout_get_content_size(block->value, fonts_get(FONT_TEKO_26), GRect(0, 0, 1000, 30),
                                                        GTextOverflowModeFill, GTextAlignmentLeft).w;
    int label_y = top + (block->label_under ? BLOCK_VALUE_H + BLOCK_GAP : 0);
    int value_y = top + (block->label_under ? 0 : BLOCK_LABEL_H + BLOCK_GAP);

    // each box starts higher than its first line with ink on it
    int label_x = spine_x(gctx, 0, end, label_w, text_side(block->label, &small, false), text_side(block->label, &small, true));
    graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
    graphics_draw_text(gctx->ctx, block->label, fonts_get(FONT_STM_12), GRect(label_x, label_y - 4, label_w + 2, 16),
                       GTextOverflowModeFill, GTextAlignmentLeft, NULL);

    int value_x = spine_x(gctx, 0, end, value_w + unit_w, text_side(block->value, &big, false),
                          unit_w ? text_side(block->unit, &small, true) : text_side(block->value, &big, true));
    if (unit_w)
    {
        graphics_draw_text(gctx->ctx, block->unit, fonts_get(FONT_STM_12),
                           GRect(value_x + value_w + TRAIL_GAP, value_y + BLOCK_VALUE_H - 12, unit_w + 1, 14),
                           GTextOverflowModeFill, GTextAlignmentLeft, NULL);
    }
    graphics_context_set_text_color(gctx->ctx, gctx->color_value);
    graphics_draw_text(gctx->ctx, block->value, fonts_get(FONT_TEKO_26), GRect(value_x, value_y - 9, value_w + 2, 30),
                       GTextOverflowModeFill, GTextAlignmentLeft, NULL);

    if (block->icon)
    {
        uint32_t res = icon_corner_res(block->icon);
        GSize art = icon_size(res);
        int icon_x = gctx->spine_right ? value_x - ROW_GAP - art.w : value_x + value_w + unit_w + ROW_GAP;
        icon_draw_rect(gctx, res, GRect(icon_x, value_y + (BLOCK_VALUE_H - art.h) / 2, art.w, art.h));
    }
}

void gh_corner_blocks(GridCtx *gctx, const GhBlock blocks[2])
{
    // both are the same height, so the dotted line is in the middle of the stack
    int stack = BLOCK_H * 2 + BLOCK_GAP * 2 + 1;
    int top = gctx->flat_below ? gctx->bounds.size.h - 1 - BLOCK_GAP - stack : 1 + BLOCK_GAP;

    corner_block(gctx, &blocks[0], top);
    corner_block(gctx, &blocks[1], top + stack - BLOCK_H);

    gctx->rim += BLOCK_RIM_CLEAR;
    gh_dotted_across(gctx, top + BLOCK_H + BLOCK_GAP);
    gctx->rim -= BLOCK_RIM_CLEAR;
}

#define QUARTER_GAUGE_H 10 ///< a gauge's height where it lies flat

void gh_quarter_gauge(GridCtx *gctx, const GhRow *rows, int count, int segments, int level, const uint32_t *icon)
{
    if (!gctx->level)
    {
        grid_rim_bar(gctx, level > 0 ? level : 0, segments);
        gh_quarter(gctx, rows, count, 0, icon, 1, NULL);
        return;
    }

    GRect gauge = gh_quarter(gctx, rows, count, QUARTER_GAUGE_H, icon, 1, NULL);
    gh_gauge(gctx, gauge, segments, level);
}

// the stat panels' quarter: a reading, up to two captions, a progress bar, and an icon
static void stat_quarter(GridCtx *gctx, const char *val, const char *unit, const char *line1, const char *line2,
                         const IconSpec *icon, int progress_pct)
{
    const GhRow rows[] = { { .kind = GH_ROW_VALUE, .text = val, .unit = unit }, { .kind = GH_ROW_LINE, .text = line1 }, { .kind = GH_ROW_LINE, .text = line2 } };
    const uint32_t icons[] = { icon->res, icon_corner_res(icon->res) };
    if (progress_pct >= 0 && !gctx->level)
    {
        grid_rim_bar(gctx, progress_pct, 0);
        progress_pct = -1;
    }
    GRect bar = gh_quarter(gctx, rows, ARRAY_LENGTH(rows), progress_pct >= 0 ? 4 : 0, icons, ARRAY_LENGTH(icons), NULL);
    if (progress_pct >= 0)
    {
        gh_progress_bar(gctx, bar, progress_pct);
    }
}
#endif

void gh_progress_bar(GridCtx *gctx, GRect bar, int pct)
{
    graphics_context_set_stroke_color(gctx->ctx, gctx->color_accent);
    graphics_draw_rect(gctx->ctx, bar);
    int fill_w = (bar.size.w - 2) * pct / 100;
    if (fill_w > 0)
    {
        graphics_context_set_fill_color(gctx->ctx, gctx->color_accent);
        graphics_fill_rect(gctx->ctx, GRect(bar.origin.x + 1, bar.origin.y + 1, fill_w,
                                            bar.size.h - 2), 0, GCornerNone);
    }
}

void gh_bar_1x2(GridCtx *gctx, const char *val, const char *trailing, const IconSpec *icon, int pct)
{
#if defined(PBL_ROUND)
    if (gctx->narrow)
    {
        // the bar rides the ring, so the rest of the corner is the plain tile's
        grid_rim_bar(gctx, pct, 0);
        gh_stat_1x2(gctx, val, trailing, FONT_TEKO_26, icon);
        return;
    }
    fill_small(gctx, val, trailing, icon, pct, 0);
#else
    int icon_w = icon ? icon_size(icon->res).w : 0;
    int avail = gctx->body.size.w - icon_w - PANEL_PAD * 2;
    int trail_w = trailing_width(trailing);

    // a headed body is only about 25px tall, so the value tops out at Teko 22 to leave the bar
    // room. with no header the tile is taller, so it starts at Teko 26 and steps down to fit
    FontId rungs[3];
    int rung_count = 0;
    if (gctx->headerless)
    {
        rungs[rung_count++] = FONT_TEKO_26;
        rungs[rung_count++] = FONT_TEKO_24;
    }
    rungs[rung_count++] = FONT_TEKO_22;
    int text_w = 0;
    FontId font = fit_value_font(val, rungs, rung_count, avail, trail_w, icon_w != 0,
                                 gctx->headerless, rungs[0], &text_w);

    // a value that still crowds the icon on the smallest rung drops its unit. the number is what
    // the tile is for, and the unit would land on the icon. the ladder runs again without the
    // unit, so the value gets back whatever size it fits at on its own
    if (trail_w && text_w + trail_w > avail)
    {
        trail_w = 0;
        font = fit_value_font(val, rungs, rung_count, avail, 0, icon_w != 0, gctx->headerless,
                              rungs[0], &text_w);
    }

    // the value draws full width, the same as gh_stat_1x2. clipping it to avail would cut a
    // long value off rather than let it run to the icon's edge
    int value_dy = gctx->headerless ? BAR_VALUE_DY_HEADERLESS : BAR_VALUE_DY_HEADED;
    GRect box = grid_anchor(gctx, GSize(gctx->body.size.w - PANEL_PAD, BAR_VALUE_H), GAlignTopLeft,
                            EDGE_PAD(gctx), value_dy);
    box = metric_baseline(font, box);
    graphics_context_set_text_color(gctx->ctx, gctx->color_value);
    graphics_draw_text(gctx->ctx, val, fonts_get(font), box, GTextOverflowModeFill,
                       GTextAlignmentLeft, NULL);

    if (trail_w)
    {
        draw_trailing(gctx, trailing, trail_w, box, font, text_w);
    }

    if (icon)
    {
        gh_icon_bottom_of(gctx, icon, box, font);
    }

    // the bar stops short of the icon, the same as the 2x2 bar does
    int bar_w = gctx->body.size.w - EDGE_PAD(gctx) * 2 - icon_w - (icon ? BAR_ICON_GAP : 0);
    if (bar_w <= 0)
    {
        return;
    }
    GRect bar = grid_anchor(gctx, GSize(bar_w, BAR_1X2_H), GAlignBottomLeft,
                            EDGE_PAD(gctx), -2);
    gh_progress_bar(gctx, bar, pct);
#endif
}

#if defined(PBL_ROUND)
// the 1x4 bar at the top or bottom of the watch. the bar rides the ring from one side to the other, and the
// value sits under it along the wide edge, with its unit, in the middle of the watch
static void cap_bar(GridCtx *gctx, const char *val, const char *trailing, int pct)
{
    const InkFont tries[] = { { fonts_get(FONT_TEKO_34), 12, 22, NULL, 34 }, { fonts_get(FONT_TEKO_26), 9, 17, NULL, 26 } };
    grid_rim_bar(gctx, pct, 0);

    int after = trailing_width(trailing);
    int size = 0;
    int text_w = 0;
    int top = 0;
    for (; size < (int)ARRAY_LENGTH(tries); size++)
    {
        int left = 0;
        int right = 0;
        text_w = line_width(val, tries[size].font);
        top = gh_out(gctx, ROW_EDGE, tries[size].ink_h);
        grid_span(gctx, top, top + tries[size].ink_h, &left, &right);
        if (text_w + after <= right - left || size == (int)ARRAY_LENGTH(tries) - 1)
        {
            break;
        }
    }

    int x = (gctx->bounds.size.w - text_w - after) / 2;
    draw_value(gctx, val, &tries[size], trailing, GRect(x, top, text_w, tries[size].ink_h));
}
#endif

void gh_bar_1x4(GridCtx *gctx, const char *val, const char *trailing, const IconSpec *icon, int pct)
{
#if defined(PBL_ROUND)
    if (gctx->narrow)
    {
        cap_bar(gctx, val, trailing, pct);
        return;
    }

    // the whole row, out to the ring on both sides. the reading and the icon go at its ends
    const InkFont ink = { fonts_get(FONT_TEKO_34), 12, 22, NULL, 34 };
    int middle = gctx->body.origin.y + gctx->body.size.h / 2 - (gctx->flat_below ? 1 : 0);
    int top = middle - ink.ink_h / 2;
    int left = 0;
    int right = 0;
    grid_span(gctx, top, top + ink.ink_h, &left, &right);
    left += BAR_1X4_GAP;
    right -= BAR_1X4_GAP;

    int text_w = line_width(val, ink.font);
    draw_value(gctx, val, &ink, trailing, GRect(left, top, text_w, ink.ink_h));
    GSize art = icon ? icon_art(icon->res) : GSizeZero;
    if (art.w)
    {
        draw_art(gctx, icon->res, right - art.w, middle - art.h / 2);
    }

    int bar_x = left + text_w + trailing_width(trailing) + BAR_1X4_GAP;
    int bar_w = right - art.w - BAR_1X4_GAP - bar_x;
    gh_progress_bar(gctx, GRect(bar_x, middle - BAR_1X4_H / 2, bar_w, BAR_1X4_H), pct);
#else
    const int value_h = 30;

    int icon_w = icon ? icon_size(icon->res).w : 0;
    int trail_w = trailing_width(trailing);
    GSize text = graphics_text_layout_get_content_size(val, fonts_get(FONT_TEKO_26),
                     GRect(0, 0, 1000, value_h), GTextOverflowModeFill, GTextAlignmentLeft);

    GRect box = grid_anchor(gctx, GSize(text.w + 2, value_h), GAlignLeft, EDGE_PAD(gctx), 0);
    box = metric_baseline(FONT_TEKO_26, box);
    graphics_context_set_text_color(gctx->ctx, gctx->color_value);
    graphics_draw_text(gctx->ctx, val, fonts_get(FONT_TEKO_26), box, GTextOverflowModeFill,
                       GTextAlignmentLeft, NULL);

    if (trail_w)
    {
        draw_trailing(gctx, trailing, trail_w, box, FONT_TEKO_26, text.w);
    }

    if (icon)
    {
        icon_draw(gctx, icon, GAlignRight, -EDGE_PAD(gctx), 0);
    }

    // the bar fills whatever the value and the icon leave, centred on the row
    int left = gctx->body.origin.x + EDGE_PAD(gctx) + text.w + trail_w + BAR_1X4_GAP;
    int right = gctx->body.origin.x + gctx->body.size.w - EDGE_PAD(gctx) - icon_w
                - (icon ? BAR_1X4_GAP : 0);
    if (right - left < 8)
    {
        return;
    }
    GRect bar = GRect(left, gctx->body.origin.y + (gctx->body.size.h - BAR_1X4_H) / 2,
                      right - left, BAR_1X4_H);
    gh_progress_bar(gctx, bar, pct);
#endif
}

void gh_stat_1x2(GridCtx *gctx, const char *val, const char *trailing, FontId font,
                 const IconSpec *icon)
{
#if defined(PBL_ROUND)
    (void)font;
    if (!gctx->narrow)
    {
        fill_small(gctx, val, trailing, icon, -1, 0);
        return;
    }

    GRect reading = corner_reading(gctx, val, trailing, false);
    // the icon goes past where the tallest reading would end, so it stays put however long the reading gets.
    // beside the reading is only for an icon with no room there
    int tallest = gctx->headerless ? 22 : 17;
    if (gctx->unit_at == UNIT_PAST && trailing && trailing[0])
    {
        tallest += CORNER_GAP + UNIT_INK_H;
    }
    int past = gctx->flat_below ? reading.origin.y + reading.size.h - tallest : reading.origin.y + tallest;
    uint32_t res = icon ? icon_corner_res(icon->res) : 0;
    if (icon && !icon_past(gctx, res, icon->letters, past))
    {
        icon_beside(gctx, res, icon->letters, reading);
    }
#else
    // content budget: from the left pad across to the icon. PANEL_PAD*2 is the left pad
    // plus the icon's matching right inset (same as gh_mini_row)
    int icon_w = icon_room(icon);
    int avail  = gctx->body.size.w - icon_w - PANEL_PAD * 2;
    bool must_fit = icon_w != 0;

    // the trailing unit (AM/PM, MIN, ...) is pinned just past the value, so it slides left
    // when the value font shrinks. measure it once and fold it into the collision test
    int trail_w = trailing_width(trailing);

    // pick the largest value font that clears the icon, then step down: Teko 26 -> 24 -> 22,
    // mirroring the date ladder in time_date.c. no-header tiles are taller, so they get an
    // extra bigger rung on top (Teko 34). short values grow into the space and long ones fall
    // back to the same sizes as a headed tile so they still clear the icon
    FontId rungs[5];
    int rung_count = 0;
    if (gctx->headerless)
    {
        rungs[rung_count++] = FONT_TEKO_34;
    }
    rungs[rung_count++] = font;          // usually Teko 26
    rungs[rung_count++] = FONT_TEKO_24;
    rungs[rung_count++] = FONT_TEKO_22;

    int    text_w = 0;
    FontId draw_font = fit_value_font(val, rungs, rung_count, avail, trail_w,
                                      must_fit, gctx->headerless, font, &text_w);

    // the big rung is taller, so its box needs the taller height to centre right
    int value_h = (draw_font == FONT_TEKO_34) ? 38 : 30;

    // value still draws full width. the font choice (not truncation) keeps it off the icon
    int box_w = gctx->body.size.w - PANEL_PAD;
    int pad = PANEL_PAD;

    GRect r = gh_value_left(gctx, val, draw_font, box_w, value_h, pad);

    if (trail_w)
    {
        draw_trailing(gctx, trailing, trail_w, r, draw_font, text_w);
    }

    if (icon)
    {
        gh_icon_beside_value(gctx, icon, r, draw_font);
    }
#endif
}

void gh_mono_1x2(GridCtx *gctx, const char *val)
{
#if defined(PBL_ROUND)
    // ten digits only clear the ring in a corner right by its wide edge, and at the smaller size
    if (gctx->narrow)
    {
        const int cap_h = 8;
        const int cap_top = 4; // the empty lines over a capital in its text box
        int left = 0;
        int right = 0;
        int top = gctx->flat_below ? gctx->bounds.size.h - 1 - ROW_EDGE - cap_h : 1 + ROW_EDGE;
        // a straight header covers the wide edge
        if (!gctx->headerless && !gctx->rim)
        {
            top = gh_out(gctx, ROW_GAP, cap_h);
        }
        grid_span(gctx, top, top + cap_h, &left, &right);
        int text_w = line_width(val, fonts_get(FONT_STM_12));
        graphics_context_set_text_color(gctx->ctx, gctx->color_value);
        graphics_draw_text(gctx->ctx, val, fonts_get(FONT_STM_12),
                           GRect(spine_x(gctx, left, right, text_w, 1, 1), top - cap_top, text_w + 2, 14),
                           GTextOverflowModeFill, GTextAlignmentLeft, NULL);
        return;
    }
#endif

    FontId font = FONT_STM_14;
    int width = gctx->body.size.w - PANEL_PAD;
    int pad = PANEL_PAD;
#if defined(PBL_ROUND)
    width = graphics_text_layout_get_content_size(val, fonts_get(font), GRect(0, 0, 1000, 14),
                                                  GTextOverflowModeFill, GTextAlignmentLeft).w;
    pad = pad_from_spine(gctx, width, PANEL_PAD);
#endif

    // lifted 3px so it sits centred rather than low. gh_value_left pins its vertical nudge to 0, so
    // this draws it directly
    GRect box = grid_anchor(gctx, GSize(width, 14), GAlignLeft, pad, -3);
    box = metric_baseline(font, box);
    graphics_context_set_text_color(gctx->ctx, gctx->color_value);
    graphics_draw_text(gctx->ctx, val, fonts_get(font), box,
                       GTextOverflowModeFill, GTextAlignmentLeft, NULL);
}

void gh_mini_row(GridCtx *gctx, const char *label, const char *value, const char *trailing,
                 const IconSpec *icon, int top)
{
    int iw = icon_room(icon);

    // caption label in XS in the subtitle colour
    GRect label_r = grid_anchor(gctx, GSize(gctx->body.size.w, 14), GAlignTopLeft, PANEL_PAD, top);
    graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
    graphics_draw_text(gctx->ctx, label, fonts_get(FONT_STM_12), label_r,
                       GTextOverflowModeFill, GTextAlignmentLeft, NULL);

    // value in SM. leave room for the icon unless a unit follows the value
    GSize ts = graphics_text_layout_get_content_size(value, fonts_get(FONT_TEKO_26),
                   GRect(0, 0, gctx->body.size.w, 30), GTextOverflowModeFill, GTextAlignmentLeft);
    int box_w = (trailing && trailing[0]) ? ts.w + 2 : gctx->body.size.w - iw - PANEL_PAD * 2;

    GRect val_r = grid_anchor(gctx, GSize(box_w, 30), GAlignTopLeft, PANEL_PAD, top + 6);
    graphics_context_set_text_color(gctx->ctx, gctx->color_value);
    graphics_draw_text(gctx->ctx, value, fonts_get(FONT_TEKO_26), val_r,
                       GTextOverflowModeFill, GTextAlignmentLeft, NULL);

    int taken = val_r.origin.x + ts.w;
    if (trailing && trailing[0])
    {
        GFont unit_font = fonts_get_system_font(FONT_KEY_GOTHIC_14);
        taken += 2 + graphics_text_layout_get_content_size(trailing, unit_font, GRect(0, 0, 40, 14),
                                                           GTextOverflowModeFill, GTextAlignmentLeft).w;
        graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
        graphics_draw_text(gctx->ctx, trailing, unit_font,
                           GRect(val_r.origin.x + ts.w + 2, val_r.origin.y + 12, 40, 14),
                           GTextOverflowModeFill, GTextAlignmentLeft, NULL);
    }

    if (icon && icon->letters)
    {
        draw_letters(gctx, icon->letters, val_r, FONT_TEKO_26, taken);
    }
    else if (icon)
    {
        gh_icon_bottom_of(gctx, icon, val_r, FONT_TEKO_26);
    }
}

int gh_stat_row4(GridCtx *gctx, GRect area, const char *const labels[4], const int values[4])
{
    int col_w = area.size.w / 4;
    int caption_h = metric_for(FONT_STM_12)->line_h;
    int value_h = metric_for(FONT_TEKO_26)->line_h;

    for (int stat = 0; stat < 4; stat++)
    {
        char val[8];
        fmt_int_or_dash(val, sizeof(val), values[stat], "%d");
        GRect cap = GRect(area.origin.x + stat * col_w, area.origin.y, col_w, caption_h);
        // Teko's digits sit low in their line, so the value starts 4px into the caption's line
        GRect num = GRect(area.origin.x + stat * col_w, area.origin.y + caption_h - 4, col_w, value_h);

        graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
        graphics_draw_text(gctx->ctx, labels[stat], fonts_get(FONT_STM_12), cap, GTextOverflowModeFill,
                           GTextAlignmentCenter, NULL);
        graphics_context_set_text_color(gctx->ctx, gctx->color_value);
        graphics_draw_text(gctx->ctx, val, fonts_get(FONT_TEKO_26), num, GTextOverflowModeFill,
                           GTextAlignmentCenter, NULL);
    }

    return caption_h + value_h - 2;
}
