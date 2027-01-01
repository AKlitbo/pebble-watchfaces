/**
 * @file weather_now.c
 * @brief The Weather Now panel: all of the current weather in one 2x4. At the top or bottom of a round watch
 * the UV index rides the ring.
 * @ingroup gridlock_mod_weather
 */
#include "weather_now.h"
#include "contract/fonts.h"
#include "panel-kit/draw/ink_text.h"
#include "contract/contract.h"
#include "io/stores/weather_store.h"
#include "math/scale.h"
#include "panel-kit/draw/icons.h"
#include "panel-kit/modules/weather/weather_forecast_common.h"
#include "settings_schema.h"
#include "text/number_format.h"
#include "ui/weather/icons.h"
#include "weather/wx_label.h"
#include <stdio.h>

#define UV_FULL 11 ///< the bar is full at 11, as on the UV panel
#define LINE_GAP 3 ///< between two lines, and from the panel's edges to the first and last

/** @brief Every reading the panel shows, as text. */
typedef struct
{
    char temp[12];
    const char *temp_unit; ///< NULL when there is no reading
    uint32_t sky;          ///< the sky's picture, or 0 for none
    char word[16];         ///< the sky in a short word, such as PCLDY
    char feels[12];
    char high[8];
    char low[8];
    char humidity[8];
    char wind[12];
    char wind_label[12];
    IconSpec wind_mark;    ///< the arrow, unless the letters are in the label
    char uv[8];
    int  uv_pct;
} Now;

static void read_now(Now *now)
{
    *now = (Now){ .temp_unit = NULL };
    weather_temp_value(weather_store_temp(), now->temp, sizeof(now->temp), &now->temp_unit);

    const char *cond = weather_store_cond();
    if (cond[0])
    {
        now->sky = wx_resource_for(cond);
        wx_label_short(now->word, sizeof(now->word), cond);
    }
    weather_fmt_temp(now->feels, sizeof(now->feels), weather_store_feels_like(), "FL %d°");
    weather_fmt_temp(now->high, sizeof(now->high), weather_store_temp_max(), "%d");
    weather_fmt_temp(now->low, sizeof(now->low), weather_store_temp_min(), "%d");
    fmt_int_or_dash(now->humidity, sizeof(now->humidity), weather_store_humidity(), "%d%%");

    weather_wind_value_str(now->wind, sizeof(now->wind));
    now->wind_mark = icon_wind_spec(weather_store_wind_dir(), panel_kit_wind_show());
    snprintf(now->wind_label, sizeof(now->wind_label), now->wind_mark.letters ? "WIND %s" : "WIND", now->wind_mark.letters);

    int uv = weather_store_uv();
    fmt_int_or_dash(now->uv, sizeof(now->uv), uv, "%d");
    now->uv_pct = uv > 0 ? clamp_int(uv * 100 / UV_FULL, 0, 100) : 0;
}

#define WIND_GAP 3  ///< between the wind's unit and its arrow
#define ARROW_GAP 2 ///< between an arrow and its number
#define HILO_SEP 6  ///< between the high and the low

// today's high and low with their arrows, or only how wide they are when draw is false
static int hilo_row(GridCtx *gctx, const Now *now, FontId font, int x, int top, bool draw)
{
    const uint32_t arrows[] = { RESOURCE_ID_ICON_WEATHER_HILO_UP, RESOURCE_ID_ICON_WEATHER_HILO_DOWN };
    const char *const texts[] = { now->high, now->low };
    int start = x;
    for (int index = 0; index < 2; index++)
    {
        GSize art = icon_art(arrows[index]);
        x += index > 0 ? HILO_SEP : 0;
        if (draw)
        {
            icon_draw_art(gctx, arrows[index], x, top + (ink_height(font) - art.h) / 2);
            ink_text(gctx, texts[index], font, gctx->color_value, x + art.w + ARROW_GAP, top);
        }
        x += art.w + ARROW_GAP + gh_text_w(texts[index], font);
    }
    return x - start;
}

#if defined(PBL_ROUND)
#define CAP_COL_PAD 6 ///< either side of a line between two columns
#define CAP_WORDS_GAP 7 ///< between the temperature and the lines beside it
#define CAP_ICON_GAP 4  ///< and between the sky and the temperature
#define CAP_LINE_PITCH 11 ///< from one of those lines to the next
#define CAP_ARROW_W 5   ///< the arrows by the small high and low
#define CAP_ARROW_H 8
#define CAP_HILO_SEP 4  ///< between the two

// today's high and low in small text. their usual arrows are twice its height, so these are drawn
static int cap_hilo(GridCtx *gctx, const Now *now, int x, int top, bool draw)
{
    const char *const texts[] = { now->high, now->low };
    int start = x;
    graphics_context_set_stroke_color(gctx->ctx, gctx->color_icon);
    for (int index = 0; index < 2; index++)
    {
        x += index > 0 ? CAP_HILO_SEP : 0;
        if (draw)
        {
            int middle = x + CAP_ARROW_W / 2;
            int tip = index == 0 ? top : top + CAP_ARROW_H - 1;
            int into = index == 0 ? 1 : -1;
            graphics_draw_line(gctx->ctx, GPoint(middle, top), GPoint(middle, top + CAP_ARROW_H - 1));
            for (int side = 1; side <= CAP_ARROW_W / 2; side++)
            {
                graphics_draw_pixel(gctx->ctx, GPoint(middle - side, tip + side * into));
                graphics_draw_pixel(gctx->ctx, GPoint(middle + side, tip + side * into));
            }
            ink_text(gctx, texts[index], FONT_STM_12, gctx->color_value, x + CAP_ARROW_W + 1, top);
        }
        x += CAP_ARROW_W + 1 + gh_text_w(texts[index], FONT_STM_12);
    }
    return x - start;
}

// the humidity, the wind, and the UV index side by side on the wide edge, each with its label past it
static int draw_cap_columns(GridCtx *gctx, GridCtx *uv, const Now *now)
{
    const FontId font = FONT_TEKO_26;
    int height = ink_height(font);
    int label_h = ink_height(FONT_STM_12);
    int top = gh_out(gctx, LINE_GAP, height);
    int label_top = gh_out(gctx, LINE_GAP * 2 + height, label_h);
    int rule_out = LINE_GAP * 3 + height + label_h;

    uint32_t arrow = now->wind_mark.letters ? 0 : icon_corner_res(now->wind_mark.res);
    GSize art = arrow ? icon_art(arrow) : GSizeZero;
    int arrow_w = arrow ? WIND_GAP + art.w : 0;
    const struct
    {
        GridCtx *gctx;
        const char *label;
        const char *value;
        const char *unit;
        int extra;
    } columns[] = {
        { gctx, "HUM", now->humidity, NULL, 0 },
        { gctx, now->wind_label, now->wind, panel_kit_wind_unit_label(), arrow_w },
        { uv, "UV", now->uv, NULL, 0 },
    };

    int widths[ARRAY_LENGTH(columns)];
    int total = 0;
    for (size_t index = 0; index < ARRAY_LENGTH(columns); index++)
    {
        int value_w = ink_number_width(columns[index].value, font, columns[index].unit) + columns[index].extra;
        int label_w = gh_text_w(columns[index].label, FONT_STM_12);
        widths[index] = value_w > label_w ? value_w : label_w;
        total += widths[index] + (index > 0 ? CAP_COL_PAD * 2 + 1 : 0);
    }

    int rule = gh_out(gctx, rule_out, 1);
    int edge = gctx->flat_below ? gctx->bounds.size.h - 2 : 1;
    int x = (gctx->bounds.size.w - total) / 2;
    for (size_t index = 0; index < ARRAY_LENGTH(columns); index++)
    {
        int value_w = ink_number_width(columns[index].value, font, columns[index].unit) + columns[index].extra;
        int label_w = gh_text_w(columns[index].label, FONT_STM_12);
        int end = ink_number(columns[index].gctx, columns[index].value, font, columns[index].unit,
                             x + (widths[index] - value_w) / 2, top);
        if (columns[index].extra)
        {
            icon_draw_art(gctx, arrow, end + WIND_GAP, top + (height - art.h) / 2);
        }
        ink_text(gctx, columns[index].label, FONT_STM_12, gctx->color_subtitle, x + (widths[index] - label_w) / 2, label_top);
        x += widths[index] + CAP_COL_PAD;
        if (index < ARRAY_LENGTH(columns) - 1)
        {
            gh_dotted_down(gctx, x, rule < edge ? rule : edge, rule < edge ? edge : rule);
        }
        x += 1 + CAP_COL_PAD;
    }
    gh_dotted_across(gctx, rule);
    return rule_out + 1 + LINE_GAP;
}

// whether something this big is clear of the ring
static bool clears_ring(const GridCtx *gctx, int x, int width, int top, int height)
{
    int left = 0;
    int right = 0;
    grid_span(gctx, top, top + height, &left, &right);
    return x >= left && x + width <= right;
}

// the sky, the temperature, and three lines about today, in the dome past the columns
static void draw_cap_hero(GridCtx *gctx, const Now *now, int out)
{
    static const uint8_t sizes[] = { FONT_TEKO_54, FONT_TEKO_46, FONT_TEKO_42, FONT_TEKO_34 };
    int label_h = ink_height(FONT_STM_12);
    int block_h = CAP_LINE_PITCH * 2 + label_h;
    GSize art = now->sky ? icon_art(now->sky) : GSizeZero;
    int sky_w = art.w ? art.w + CAP_ICON_GAP : 0;
    int hilo_w = cap_hilo(gctx, now, 0, 0, false);
    int feels_w = gh_text_w(now->feels, FONT_STM_12);
    int words_w = hilo_w > feels_w ? hilo_w : feels_w;

    // the widest line goes by the wide edge
    int line_top = gh_out(gctx, out, block_h);
    int hilo_top = gctx->flat_below ? line_top + CAP_LINE_PITCH * 2 : line_top;
    int feels_top = line_top + CAP_LINE_PITCH;
    int word_top = gctx->flat_below ? line_top : line_top + CAP_LINE_PITCH * 2;

    for (size_t index = 0; index < ARRAY_LENGTH(sizes); index++)
    {
        int height = ink_height(sizes[index]);
        int temp_w = ink_number_width(now->temp, sizes[index], now->temp_unit);
        int top = gh_out(gctx, out, height);
        int x = (gctx->bounds.size.w - sky_w - temp_w - CAP_WORDS_GAP - words_w) / 2;
        int sky_top = gh_out(gctx, out, art.h);
        int words_x = x + sky_w + temp_w + CAP_WORDS_GAP;
        bool fits = clears_ring(gctx, x, sky_w, sky_top, art.h) &&
                    clears_ring(gctx, x + sky_w, temp_w, top, height) &&
                    clears_ring(gctx, words_x, hilo_w, hilo_top, label_h) &&
                    clears_ring(gctx, words_x, feels_w, feels_top, label_h) &&
                    clears_ring(gctx, words_x, gh_text_w(now->word, FONT_STM_12), word_top, label_h);
        if (fits || index == ARRAY_LENGTH(sizes) - 1)
        {
            if (art.w)
            {
                icon_draw_art(gctx, now->sky, x, sky_top);
            }
            ink_number(gctx, now->temp, sizes[index], now->temp_unit, x + sky_w, top);
            ink_text(gctx, now->word, FONT_STM_12, gctx->color_value, words_x, word_top);
            ink_text(gctx, now->feels, FONT_STM_12, gctx->color_subtitle, words_x, feels_top);
            cap_hilo(gctx, now, words_x, hilo_top, true);
            return;
        }
    }
}
#endif

#define COL_PAD 5   ///< either side of the line between the two halves
#define UV_BAR_H 6  ///< how thick the UV bar is
#define UV_GAP 3    ///< between the UV label and its number
#define ROWS 4      ///< the right half's gaps between its rows, with one more shared by its two ends

// the temperature and the sky on the left, and everything else in rows on the right
static void draw_halves(GridCtx *gctx, GridCtx *uv, const Now *now)
{
    static const uint8_t sizes[] = { FONT_TEKO_54, FONT_TEKO_46, FONT_TEKO_34 };
    int from = 0;
    int to = 0;
    int left = 0;
    int right = 0;
    ink_lines(gctx, &from, &to);
    ink_span(gctx, from + LINE_GAP, to - LINE_GAP, &left, &right);
    int label_h = ink_height(FONT_STM_12);
    int split = left + (right - left) * 2 / 5;

    // the sky and its words go along the foot, and the temperature gets the rest
    GSize art = now->sky ? icon_art(now->sky) : GSizeZero;
    int foot_h = art.h > label_h * 2 + LINE_GAP ? art.h : label_h * 2 + LINE_GAP;
    int foot = to - LINE_GAP - foot_h;
    size_t size = 0;
    while (size < ARRAY_LENGTH(sizes) - 1 &&
           (ink_height(sizes[size]) > foot - from - LINE_GAP * 2 ||
            ink_number_width(now->temp, sizes[size], now->temp_unit) > split - COL_PAD - left))
    {
        size++;
    }
    int temp_h = ink_height(sizes[size]);
    ink_number(gctx, now->temp, sizes[size], now->temp_unit, left, from + (foot - from - temp_h + 1) / 2);
    if (art.w)
    {
        icon_draw_art(gctx, now->sky, left, foot + (foot_h - art.h) / 2);
    }
    int words_x = left + (art.w ? art.w + LINE_GAP + 1 : 0);
    int words_top = foot + (foot_h - label_h * 2 - LINE_GAP) / 2;
    ink_text(gctx, now->word, FONT_STM_12, gctx->color_value, words_x, words_top);
    ink_text(gctx, now->feels, FONT_STM_12, gctx->color_subtitle, words_x, words_top + label_h + LINE_GAP);
    ink_dotted(gctx, GPoint(split, from + 1), GPoint(split, to - 2));

    // whatever height the rows leave goes between them
    const FontId number = FONT_TEKO_22;
    int number_h = ink_height(number);
    int start = split + COL_PAD + 1;
    int spare = to - from - number_h * 2 - UV_BAR_H - label_h - LINE_GAP - 1;
    int gap = spare / ROWS;
    int top = from + (spare - gap * (ROWS - 1) + 1) / 2;

    // two long temperatures leave the UV index no room at the size of the other numbers
    int uv_label_w = gh_text_w("UV", FONT_STM_12) + UV_GAP;
    FontId first = hilo_row(gctx, now, number, 0, 0, false) + HILO_SEP + uv_label_w + gh_text_w(now->uv, number) > right - start
                       ? FONT_TEKO_18 : number;
    int first_top = top + (number_h - ink_height(first)) / 2;
    hilo_row(gctx, now, first, start, first_top, true);
    int uv_x = right - gh_text_w(now->uv, first);
    ink_text(uv, now->uv, first, uv->color_value, uv_x, first_top);
    ink_text(uv, "UV", FONT_STM_12, gctx->color_subtitle, uv_x - uv_label_w, first_top + ink_height(first) - label_h);

    top += number_h + gap;
    gh_progress_bar(uv, GRect(start, top, right - start, UV_BAR_H), now->uv_pct);

    top += UV_BAR_H + gap;
    int rule_left = 0;
    int rule_right = 0;
    ink_span(gctx, top, top + 1, &rule_left, &rule_right);
    ink_dotted(gctx, GPoint(split, top), GPoint(rule_right + PANEL_PAD - 1, top));

    top += 1 + gap;
    int wind_x = start + gh_text_w("100%", number) + COL_PAD;
    int number_top = top + label_h + LINE_GAP;
    ink_text(gctx, "HUM", FONT_STM_12, gctx->color_subtitle, start, top);
    ink_text(gctx, now->wind_label, FONT_STM_12, gctx->color_subtitle, wind_x, top);
    ink_number(gctx, now->humidity, number, NULL, start, number_top);
    int wind_end = ink_number(gctx, now->wind, number, panel_kit_wind_unit_label(), wind_x, number_top) + WIND_GAP;
    if (!now->wind_mark.letters)
    {
        GSize arrow = icon_art(now->wind_mark.res);
        int mark_x = wind_end;
        int mark_y = top + (label_h + LINE_GAP + number_h - arrow.h) / 2;
        if (wind_end + arrow.w > right)
        {
            // a long speed takes the room past the unit, so the arrow goes over the unit
            mark_x = right - arrow.w;
            mark_y = number_top + number_h - label_h - 1 - arrow.h;
        }
        icon_draw_art(gctx, now->wind_mark.res, mark_x, mark_y);
    }
}

static void weather_now_body(GridCtx *gctx)
{
    Now now;
    read_now(&now);
    GridCtx uv = *gctx;
    grid_ctx_use_colors_of(&uv, MOD_WEATHER_UV);
#if defined(PBL_ROUND)
    if (gctx->narrow)
    {
        grid_rim_bar(&uv, now.uv_pct, UV_FULL);
        gctx->rim = uv.rim;
        gctx->rim_bar = true;
        draw_cap_hero(gctx, &now, draw_cap_columns(gctx, &uv, &now));
        return;
    }
#endif
    draw_halves(gctx, &uv, &now);
}

const ModuleDef mod_weather_now_def = {
    .label = "WEATHER",
    .sizes = SZ_2x4,
    .features = FEATURE_WEATHER,
    .theme_alias = MOD_WEATHER_CURRENT,
    .body = weather_now_body,
};
