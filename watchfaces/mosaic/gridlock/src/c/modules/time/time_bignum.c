/**
 * @file time_bignum.c
 * @brief The big-digit night panels. One draw path centres a number in whatever box the
 * engine hands over and picks the biggest font that still fits, so the same code covers
 * the framed body and the taller headerless tile at both 2x2 and 2x4.
 * @ingroup gridlock_mod_time
 */
#include "engine/grid_engine.h"
#include "time_bignum.h"
#include "io/stores/time_store.h"
#include "settings_schema.h"
#include "ui/fonts.h"
#include "mosaic/draw/grid_helpers.h"
#include "mosaic/draw/metrics.h"
#include "system/settings/settings.h"
#include "system/settings/setting_values.h"
#include "text/text_case.h"
#include "draw/fonts.h"
#include <string.h>

#define BIGNUM_PAD 1 ///< fill the tile: only a hair of inset so the digits can run right to the border

// biggest first. the picker walks down until the number fits the box it was given. two glyphs
// in a 2x2 reach TEKO_96, but the five of "HH:MM" in a 2x4 only fit the narrower TEKO_88
static const FontId s_digit_ladder[] = { FONT_TEKO_96, FONT_TEKO_88, FONT_TEKO_72 };

#define BIGNUM_EDGE 0 ///< no extra width margin, since the fill is the point

// biggest ladder font whose digits fit box, by measured width and the font's cap height
static FontId pick_digit_font(const char *text, GRect box)
{
    for (unsigned int i = 0; i < ARRAY_LENGTH(s_digit_ladder); i++)
    {
        FontId font = s_digit_ladder[i];
        // measure in a box wide enough that a big "HH:MM" never wraps, or the wrapped width
        // reads short and we would wrongly pick a font that then overflows the tile
        GSize size = graphics_text_layout_get_content_size(text, fonts_get(font),
                         GRect(0, 0, 1000, 200), GTextOverflowModeFill, GTextAlignmentCenter);
        if (size.w + BIGNUM_EDGE * 2 <= box.size.w && metric_for(font)->cap_h <= box.size.h)
        {
            return font;
        }
    }
    // nothing fit cleanly, fall back to the smallest so it at least draws
    return s_digit_ladder[ARRAY_LENGTH(s_digit_ladder) - 1];
}

// shrinks the box in from every edge so the ink breathes
static GRect inset_box(GRect box)
{
    return GRect(box.origin.x + BIGNUM_PAD, box.origin.y + BIGNUM_PAD,
                 box.size.w - BIGNUM_PAD * 2, box.size.h - BIGNUM_PAD * 2);
}

// centres text in box with the biggest fitting font, ink centred on the cap height
static void draw_digits(GridCtx *gctx, const char *text, GRect box)
{
    FontId font = pick_digit_font(text, box);
    const FontMetric *metric = metric_for(font);

    int y = box.origin.y + (box.size.h - metric->cap_h) / 2 - metric->top_pad;
    // headerless hands over the whole tile, where the digits centre 2px high, so seat them down
    if (gctx->headerless)
    {
        y += 2;
    }
    GRect rect = GRect(box.origin.x, y, box.size.w, metric->line_h);

    graphics_context_set_text_color(gctx->ctx, gctx->color_value);
    graphics_draw_text(gctx->ctx, text, fonts_get(font), rect,
                       GTextOverflowModeFill, GTextAlignmentCenter, NULL);
}

// formats the clock the same way the main readout does (12/24h, leading zero) then splits
// "HH:MM" into its two halves. minutes are always two digits, and the hour may be one or two
static void split_clock(char *hour_out, size_t hour_n, char *min_out, size_t min_n)
{
    char buf[8] = "--:--";
    const struct tm *tick = time_store_tm();
    gridlock_format_clock(buf, sizeof(buf), tick->tm_hour, tick->tm_min);

    char *colon = strchr(buf, ':');
    if (colon)
    {
        *colon = '\0';
        strncpy(hour_out, buf, hour_n - 1);
        hour_out[hour_n - 1] = '\0';
        strncpy(min_out, colon + 1, min_n - 1);
        min_out[min_n - 1] = '\0';
    }
    else
    {
        strncpy(hour_out, "--", hour_n - 1);
        hour_out[hour_n - 1] = '\0';
        strncpy(min_out, "--", min_n - 1);
        min_out[min_n - 1] = '\0';
    }
}

#if defined(PBL_ROUND)
#define CAP_INK_TOP 26     ///< Teko 72's first line with ink on it
#define CAP_INK_H 46       ///< how tall its digits are
#define QUARTER_INK_TOP 29 ///< the same two for Teko 80
#define QUARTER_INK_H 51
#define QUARTER_EDGE 3     ///< kept between the digits and the panel's two straight borders

// a quarter's two digits, in the corner by the middle of the watch. this is the biggest size whose widest
// pair keeps clear of the ring there
static void draw_quarter_digits(GridCtx *gctx, const char *text)
{
    GFont font = fonts_get(FONT_TEKO_80);
    int width = graphics_text_layout_get_content_size(text, font, GRect(0, 0, 1000, 200), GTextOverflowModeFill,
                                                      GTextAlignmentLeft).w;
    int top = gh_out(gctx, QUARTER_EDGE, QUARTER_INK_H);
    int x = gh_spine_x(gctx, text, 80, width);
    graphics_context_set_text_color(gctx->ctx, gctx->color_value);
    graphics_draw_text(gctx->ctx, text, font, GRect(x, top - QUARTER_INK_TOP, width + 4, 120), GTextOverflowModeFill,
                       GTextAlignmentLeft, NULL);
}
#endif

// one half of the clock, filling its panel
static void draw_half(GridCtx *gctx, const char *text)
{
#if defined(PBL_ROUND)
    if (gctx->narrow)
    {
        draw_quarter_digits(gctx, text);
        return;
    }
#endif
    draw_digits(gctx, text, inset_box(gctx->body));
}

static void hour_big_body(GridCtx *gctx)
{
    char hour[6], min[6];
    split_clock(hour, sizeof(hour), min, sizeof(min));
    draw_half(gctx, hour);
}

static void min_big_body(GridCtx *gctx)
{
    char hour[6], min[6];
    split_clock(hour, sizeof(hour), min, sizeof(min));
    draw_half(gctx, min);
}

#if defined(PBL_ROUND)
#define CAP_LINE_GAP 6 ///< between the digits and the date's two lines, and between those

// the date's second line, the month and the day of the month, whichever way round the date format has them
static void month_line(char *out, size_t n, const struct tm *tick)
{
    const char *format = settings_str(SETTING_DATE_FORMAT);
    const char *day = strstr(format, "%d");
    day = day ? day : strstr(format, "%e");
    const char *month = strstr(format, "%b");
    month = month ? month : strstr(format, "%m");

    char name[16];
    strftime(name, sizeof(name), "%B", tick);
    if (day && month && day < month)
    {
        snprintf(out, n, "%d %s", tick->tm_mday, name);
    }
    else
    {
        snprintf(out, n, "%s %d", name, tick->tm_mday);
    }
    text_to_upper(out);
}

// the full clock at the top or bottom of the watch. the digits take the wide edge, and the ring leaves
// room past them for the day over the date, both written out
static void draw_cap_clock(GridCtx *gctx, const char *text, const struct tm *tick)
{
    // the header on the ring takes the room the bigger digits need
    bool big = gctx->headerless;
    int ink_h = big ? QUARTER_INK_H : CAP_INK_H;
    int top = gh_out(gctx, QUARTER_EDGE, ink_h);
    graphics_context_set_text_color(gctx->ctx, gctx->color_value);
    graphics_draw_text(gctx->ctx, text, fonts_get(big ? FONT_TEKO_80 : FONT_TEKO_72),
                       GRect(0, top - (big ? QUARTER_INK_TOP : CAP_INK_TOP), gctx->bounds.size.w, 120),
                       GTextOverflowModeFill, GTextAlignmentCenter, NULL);

    char weekday[16] = "";
    strftime(weekday, sizeof(weekday), "%A", tick);
    text_to_upper(weekday);
    char date[24];
    month_line(date, sizeof(date), tick);

    const int cap_h = 8;
    int near_line = gh_out(gctx, QUARTER_EDGE + ink_h + CAP_LINE_GAP, cap_h);
    int far_line = gh_out(gctx, QUARTER_EDGE + ink_h + CAP_LINE_GAP * 2 + cap_h, cap_h);
    gh_centre_line(gctx, weekday, gctx->color_value, gctx->flat_below ? far_line : near_line);
    gh_centre_line(gctx, date, gctx->color_subtitle, gctx->flat_below ? near_line : far_line);
}
#endif

// the full clock as one big number, colon and all, centred across the whole tile
static void bigclock_body(GridCtx *gctx)
{
    char buf[8] = "--:--";
    const struct tm *tick = time_store_tm();
    gridlock_format_clock(buf, sizeof(buf), tick->tm_hour, tick->tm_min);
#if defined(PBL_ROUND)
    if (gctx->narrow)
    {
        draw_cap_clock(gctx, buf, tick);
        return;
    }
#endif
    draw_digits(gctx, buf, inset_box(gctx->body));
}

// all three ride under the Digital Clock's colours (see themeHidden in config.ts), so the
// whole big-digit set themes as one under the Digital Clock swatch
const ModuleDef mod_time_hour_big_def = {
    .label = "HOUR",
    .sizes = SZ_2x2,
    .features = FEATURE_TIME,
    .theme_alias = MOD_COMPOSITE_DATETIME,
    .body = hour_big_body,
    .own_quarter = true,
};

const ModuleDef mod_time_min_big_def = {
    .label = "MINUTE",
    .sizes = SZ_2x2,
    .features = FEATURE_TIME,
    .theme_alias = MOD_COMPOSITE_DATETIME,
    .body = min_big_body,
    .own_quarter = true,
};

const ModuleDef mod_time_bigclock_def = {
    .label = "BIG TIME",
    .sizes = SZ_2x4,
    .features = FEATURE_TIME,
    .theme_alias = MOD_COMPOSITE_DATETIME,
    .body = bigclock_body,
};
