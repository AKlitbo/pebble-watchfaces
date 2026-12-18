/**
 * @file weather_forecast_common.c
 * @brief The shared forecast-strip drawer. See the header for the shape. The sky icons come
 * from the shared icon cache (icon_get), so nothing here owns a picture and modules_cleanup's
 * icons_cleanup frees them all.
 * @ingroup mosaic_mod_weather
 */
#include "engine/grid_engine.h"
#include "weather_forecast_common.h"
#include "mosaic/draw/grid_helpers.h"
#include "text/number_format.h"
#include "mosaic/draw/common.h"
#include "mosaic/draw/icons.h"
#include "io/stores/weather_store.h"
#include "ui/weather/icons.h"
#include "settings_schema.h"
#include <stdio.h>

// draws a dotted vertical divider between each column, matching the panel border. only
// when the panel is bordered so a borderless forecast stays clean
static void draw_dividers(GridCtx *gctx, GRect body, uint8_t count)
{
    if (gctx->borderless || count < 2)
    {
        return;
    }

    graphics_context_set_stroke_color(gctx->ctx, gctx->color_accent);
    int col_w = body.size.w / count;
    for (uint8_t i = 1; i < count; i++)
    {
        int x = body.origin.x + i * col_w;
        for (int y = body.origin.y + 1; y < body.origin.y + body.size.h - 1; y += 2)
        {
            graphics_draw_pixel(gctx->ctx, GPoint(x, y));
        }
    }
}

// writes a column's temperature text, or "--" when there is no reading
void weather_fmt_temp(char *buf, size_t n, int temp, const char *fmt)
{
    if (temp == WEATHER_NO_TEMP)
    {
        snprintf(buf, n, "--");
    }
    else
    {
        snprintf(buf, n, fmt, temp);
    }
}

void weather_temp_value(int temp, char *out, size_t n, const char **unit_out)
{
    // a temperature can be genuinely negative, so only the WEATHER_NO_TEMP sentinel is "--"
    if (temp == WEATHER_NO_TEMP)
    {
        snprintf(out, n, "--");
        return;
    }

    snprintf(out, n, "%d", temp);
    *unit_out = gridlock_temp_unit_label();
}

void weather_wind_value_str(char *buf, size_t n)
{
    // the kmh<0 sentinel must not be run through gridlock_wind_value or it prints a bogus number
    int kmh = weather_store_wind_kmh();
    fmt_int_or_dash(buf, n, kmh < 0 ? -1 : gridlock_wind_value(kmh), "%d");
}

// mirrors the shared vocabulary order. face-local because only this face ships the WF resources, so
// it stays out of the generated (shared) icon table that every face includes
uint32_t forecast_small_icon(uint8_t code)
{
    bool night = (code & WX_FORECAST_NIGHT_BIT) != 0;
    switch (code & ~WX_FORECAST_NIGHT_BIT)
    {
    case 0:  return night ? RESOURCE_ID_ICON_WEATHER_FC_NIGHT_CLEAR         : RESOURCE_ID_ICON_WEATHER_FC_CLEAR;
    case 1:  return night ? RESOURCE_ID_ICON_WEATHER_FC_NIGHT_PARTLY_CLOUDY : RESOURCE_ID_ICON_WEATHER_FC_PARTLY_CLOUDY;
    case 2:  return night ? RESOURCE_ID_ICON_WEATHER_FC_NIGHT_CLOUDY        : RESOURCE_ID_ICON_WEATHER_FC_CLOUDY;
    case 3:  return night ? RESOURCE_ID_ICON_WEATHER_FC_NIGHT_FOG           : RESOURCE_ID_ICON_WEATHER_FC_FOG;
    case 4:  return night ? RESOURCE_ID_ICON_WEATHER_FC_NIGHT_DRIZZLE       : RESOURCE_ID_ICON_WEATHER_FC_DRIZZLE;
    case 5:  return night ? RESOURCE_ID_ICON_WEATHER_FC_NIGHT_SLEET         : RESOURCE_ID_ICON_WEATHER_FC_SLEET;
    case 6:  return night ? RESOURCE_ID_ICON_WEATHER_FC_NIGHT_RAIN          : RESOURCE_ID_ICON_WEATHER_FC_RAIN;
    case 7:  return night ? RESOURCE_ID_ICON_WEATHER_FC_NIGHT_SLEET         : RESOURCE_ID_ICON_WEATHER_FC_SLEET;
    case 8:  return night ? RESOURCE_ID_ICON_WEATHER_FC_NIGHT_SNOW          : RESOURCE_ID_ICON_WEATHER_FC_SNOW;
    case 9:  return night ? RESOURCE_ID_ICON_WEATHER_FC_NIGHT_SHOWERS       : RESOURCE_ID_ICON_WEATHER_FC_SHOWERS;
    case 10: return night ? RESOURCE_ID_ICON_WEATHER_FC_NIGHT_SNOW_WIND     : RESOURCE_ID_ICON_WEATHER_FC_SNOW_WIND;
    case 11: return night ? RESOURCE_ID_ICON_WEATHER_FC_NIGHT_THUNDERSTORM  : RESOURCE_ID_ICON_WEATHER_FC_THUNDERSTORM;
    default: return RESOURCE_ID_ICON_WEATHER_FC_NA;
    }
}

// lays out one tight-layout day inside its own box: the label stacked over the temperature
// on the left, a small icon centred to their right. everything is placed relative to the box
static void draw_tight_box(GridCtx *gctx, GRect box, const char *label, const ForecastCell *cell)
{
    const int icon_w = 16;
    // pad the content in from the box edges so it clears the dotted dividers
    int icon_x = box.origin.x + box.size.w - icon_w - 3;
    int text_x = box.origin.x + 3;
    int text_w = icon_x - text_x;  // reaches the icon (its own margin keeps the gap) so the degree fits

    // the label sits directly over the temperature as one stack. it hugs the top in the short
    // headed body (its tuned spot) and drops toward the middle when the taller headerless body
    // gives extra room
    int extra = box.size.h > 26 ? (box.size.h - 26) / 2 : 0;
    int label_y = box.origin.y - 1 + extra;

    // day/time label on top
    graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
    graphics_draw_text(gctx->ctx, label, fonts_get(FONT_STM_12),
                       GRect(text_x, label_y, text_w, 12),
                       GTextOverflowModeFill, GTextAlignmentLeft, NULL);

    // temperature right under the label
    char buf[12];
    weather_fmt_temp(buf, sizeof(buf), cell->temp, "%d°");
    graphics_context_set_text_color(gctx->ctx, gctx->color_value);
    graphics_draw_text(gctx->ctx, buf, fonts_get(FONT_STM_12),
                       GRect(text_x, label_y + 12, text_w, 12),
                       GTextOverflowModeFill, GTextAlignmentLeft, NULL);

    // small icon centred vertically in the box, to the right of the text
    uint32_t res = forecast_small_icon(cell->code);
    GBitmap *bmp = icon_get(res);
    if (bmp)
    {
        GSize size = gbitmap_get_bounds(bmp).size;
        int trim_dx = 0, trim_dy = 0;
        icon_align_trim(GAlignCenter, icon_margins(res), &trim_dx, &trim_dy);
        int draw_x = icon_x + (icon_w - size.w) / 2 + trim_dx;
        int draw_y = box.origin.y + (box.size.h - size.h) / 2 + trim_dy;
        blit_tinted(gctx, bmp, GRect(draw_x, draw_y, size.w, size.h));
    }
}

// draws one row of up to four tight boxes across the given body, one column each, with the
// label stacked over the temperature on the left and a small icon to their right. used for the
// 1x4 (whole body) and for each half of the 2x4 stack
static void forecast_row_draw_tight(GridCtx *gctx, GRect body, const char labels[][FORECAST_LABEL_LEN],
                                    const ForecastCell *cells, uint8_t count)
{
    if (count > 4)
    {
        count = 4;
    }
    if (count == 0)
    {
        return;
    }

    int box_w = body.size.w / count;
    for (uint8_t i = 0; i < count; i++)
    {
        GRect box = GRect(body.origin.x + i * box_w, body.origin.y, box_w, body.size.h);
        draw_tight_box(gctx, box, labels[i], &cells[i]);
    }

    draw_dividers(gctx, body, count);
}

// the 2x4 layout: two tight four-box rows stacked, the first four columns on top and the next
// four below, so the roomier tile reads as a pair of 1x4 rows
static void forecast_row_draw_stacked(GridCtx *gctx, const char labels[][FORECAST_LABEL_LEN],
                                      const ForecastCell *cells, uint8_t count)
{
    if (count > 8)
    {
        count = 8;
    }

    GRect body = gctx->body;
    int top_h = body.size.h / 2;

    uint8_t top_count = count > 4 ? 4 : count;
    uint8_t bottom_count = count > 4 ? count - 4 : 0;

    // the bottom row only spans the width its own columns fill so a short one still lines up
    // under the top. forecast_row_draw keeps count off 0 so top_count is always at least 1
    int box_w = body.size.w / top_count;

    GRect top = GRect(body.origin.x, body.origin.y, body.size.w, top_h);
    GRect bottom = GRect(body.origin.x, body.origin.y + top_h, bottom_count * box_w,
                         body.size.h - top_h);

    forecast_row_draw_tight(gctx, top, labels, cells, top_count);
    forecast_row_draw_tight(gctx, bottom, labels + 4, cells + 4, bottom_count);

#if defined(PBL_ROUND)
    // the round rows stand well apart, so a dotted line parts them the same as the columns
    if (!gctx->borderless && bottom_count > 0)
    {
        gh_dotted_across(gctx, body.origin.y + top_h);
    }
#endif
}

#if defined(PBL_ROUND)
#define CAP_EDGE 3     ///< from the panel's wide edge to the first thing on it
#define CAP_PAD 4      ///< either side of a dotted line
#define CAP_ICON_GAP 3 ///< between a temperature and its sky
#define CAP_LABEL_H 8  ///< Share Tech Mono 12's capitals

/** @brief A font the caps use, with where its own pixels sit in its text box. */
typedef struct
{
    FontId font;
    int8_t ink_top; ///< the empty lines over a digit
    int8_t ink_h;   ///< how tall a digit is
} CapFont;

static const CapFont s_cap_label = { FONT_STM_12, 4, CAP_LABEL_H };

static int cap_text_w(const char *text, FontId font)
{
    return graphics_text_layout_get_content_size(text, fonts_get(font), GRect(0, 0, 1000, 40), GTextOverflowModeFill,
                                                 GTextAlignmentLeft).w;
}

// draws a word with its own pixels starting on a line
static void cap_text(GridCtx *gctx, const char *text, const CapFont *font, GColor color, int x, int top)
{
    graphics_context_set_text_color(gctx->ctx, color);
    graphics_draw_text(gctx->ctx, text, fonts_get(font->font), GRect(x, top - font->ink_top, 100, 40), GTextOverflowModeFill,
                       GTextAlignmentLeft, NULL);
}

static GSize cap_art(uint8_t code)
{
    uint32_t res = forecast_small_icon(code);
    GSize is = icon_size(res);
    IconMargins trim = icon_margins(res);
    return GSize(is.w - trim.e - trim.w, is.h - trim.n - trim.s);
}

static void cap_sky(GridCtx *gctx, uint8_t code, int x, int top)
{
    uint32_t res = forecast_small_icon(code);
    GSize is = icon_size(res);
    IconMargins trim = icon_margins(res);
    icon_draw_rect(gctx, res, GRect(x - trim.w, top - trim.n, is.w, is.h));
}

// whether something this wide clears the ring on its lines, with the 3 pixels everything keeps
static bool cap_clears(const GridCtx *gctx, int x, int width, int top, int height)
{
    int left = 0;
    int right = 0;
    grid_span(gctx, top, top + height, &left, &right);
    return x > left && x + width < right;
}

// how far out from the wide edge something in the middle of the watch can go before it meets the ring
static int cap_furthest(const GridCtx *gctx, int from, int width, int height)
{
    int x = (gctx->bounds.size.w - width) / 2;
    int out = from;
    while (cap_clears(gctx, x, width, gh_out(gctx, out + 1, height) - 2, height + 4))
    {
        out++;
    }
    return out;
}

#define CAP_COLUMNS 3 ///< how many columns a single row has there

/** @brief Where one column of a single row goes. */
typedef struct
{
    char  temp[12];
    int   temp_w;
    int   temp_x;
    GSize art;
    GPoint sky;
} CapColumn;

// places the three columns at one pair of sizes: the middle one centred on the watch, and the others against
// the dotted lines either side of it with their skies out by the ring. false when something meets the ring
static bool cap_place(GridCtx *gctx, CapColumn *columns, int count, const CapFont *middle, const CapFont *outer, int lines[2])
{
    int middle_w = 0;
    for (int index = 0; index < count; index++)
    {
        columns[index].temp_w = cap_text_w(columns[index].temp, index == 1 ? middle->font : outer->font);
        middle_w = index == 1 ? columns[index].temp_w + CAP_ICON_GAP + columns[index].art.w : middle_w;
    }
    int room = middle_w + CAP_PAD * 2;
    lines[0] = (gctx->bounds.size.w - room) / 2 - 1;
    lines[1] = lines[0] + room + 1;

    bool fits = true;
    for (int index = 0; index < count; index++)
    {
        CapColumn *column = &columns[index];
        const CapFont *font = index == 1 ? middle : outer;
        int top = gh_out(gctx, CAP_EDGE, font->ink_h);
        column->temp_x = index == 0 ? lines[0] - CAP_PAD - column->temp_w : lines[index - 1] + 1 + CAP_PAD;
        column->sky = GPoint(index == 0 ? column->temp_x - CAP_ICON_GAP - column->art.w : column->temp_x + column->temp_w + CAP_ICON_GAP,
                             top + (font->ink_h - column->art.h) / 2);
        if (!cap_clears(gctx, column->sky.x, column->art.w, column->sky.y, column->art.h))
        {
            // down on the edge the ring is at its furthest
            column->sky.y = gh_out(gctx, CAP_EDGE, column->art.h);
            fits = fits && cap_clears(gctx, column->sky.x, column->art.w, column->sky.y, column->art.h);
        }
    }
    return fits;
}

// the short panel: three columns parted by dotted lines, with their labels on one line
static void cap_single(GridCtx *gctx, const char labels[][FORECAST_LABEL_LEN], const ForecastCell *cells, int count)
{
    static const CapFont sizes[][2] = {
        { { FONT_TEKO_24, 9, 15 }, { FONT_TEKO_22, 8, 14 } },
        { { FONT_TEKO_22, 8, 14 }, { FONT_TEKO_18, 7, 11 } },
        { { FONT_TEKO_18, 7, 11 }, { FONT_TEKO_18, 7, 11 } },
    };
    CapColumn columns[CAP_COLUMNS];
    int lines[2] = { 0, 0 };
    count = count < CAP_COLUMNS ? count : CAP_COLUMNS;
    for (int index = 0; index < count; index++)
    {
        weather_fmt_temp(columns[index].temp, sizeof(columns[index].temp), cells[index].temp, "%d°");
        columns[index].art = cap_art(cells[index].code);
    }

    size_t size = 0;
    while (!cap_place(gctx, columns, count, &sizes[size][0], &sizes[size][1], lines) && size < ARRAY_LENGTH(sizes) - 1)
    {
        size++;
    }

    // the middle temperature is the tallest, so a line clear of it is clear of the others
    int label_top = gh_out(gctx, CAP_EDGE + sizes[size][0].ink_h + CAP_PAD, CAP_LABEL_H);
    for (int index = 0; index < count; index++)
    {
        const CapColumn *column = &columns[index];
        const CapFont *font = &sizes[size][index == 1 ? 0 : 1];
        cap_text(gctx, column->temp, font, gctx->color_value, column->temp_x, gh_out(gctx, CAP_EDGE, font->ink_h));
        cap_sky(gctx, cells[index].code, column->sky.x, column->sky.y);

        int label_w = cap_text_w(labels[index], s_cap_label.font);
        int x = lines[1] + 1 + CAP_PAD;
        if (index < 2)
        {
            x = index == 0 ? lines[0] - CAP_PAD - label_w + 1 : (gctx->bounds.size.w - label_w) / 2;
        }
        cap_text(gctx, labels[index], &s_cap_label, gctx->color_subtitle, x, label_top);
    }

    gh_dotted_down(gctx, lines[0], 1, gctx->bounds.size.h - 1);
    gh_dotted_down(gctx, lines[1], 1, gctx->bounds.size.h - 1);
}

#define CAP_NEAR 4        ///< how many columns the row by the wide edge has
#define CAP_FAR 3         ///< and the one past it
#define CAP_LABEL_PITCH 4 ///< between a label and its temperature
#define CAP_TIGHT 3       ///< either side of a dotted line, where the four columns need the room
#define CAP_ROW_IN 5      ///< over and under the near row

/** @brief One cell of the tall panel: a label over a temperature with the sky beside them. */
typedef struct
{
    char  temp[12];
    int   text_w; ///< the wider of the label and the temperature
    GSize art;
    int   width;  ///< the two with the gap between them
} CapCell;

// where one row's cells go. the dotted lines are even about the middle of the watch, and the end cells sit
// against theirs so they keep the furthest from the ring
typedef struct
{
    int columns;
    int first; ///< the first dotted line
    int pitch; ///< from one to the next
} CapRow;

static CapRow cap_row(const GridCtx *gctx, const CapCell *cells, int count, int columns)
{
    int inner = 0;
    for (int index = 1; index < columns - 1 && index < count; index++)
    {
        inner = cells[index].width > inner ? cells[index].width : inner;
    }
    int pitch = inner + CAP_TIGHT * 2 + 1;
    return (CapRow){ .columns = columns, .first = gctx->bounds.size.w / 2 - pitch * (columns - 2) / 2, .pitch = pitch };
}

static int cap_cell_x(const CapRow *row, const CapCell *cell, int column)
{
    if (column == 0)
    {
        return row->first - CAP_TIGHT - cell->width;
    }
    int left = row->first + row->pitch * (column - 1) + 1;
    bool last = column == row->columns - 1;
    return left + (last ? CAP_TIGHT : (row->pitch - 1 - cell->width) / 2);
}

// the tall panel: four columns along the wide edge and three past it, in a dotted grid
static void cap_stacked(GridCtx *gctx, const char labels[][FORECAST_LABEL_LEN], const ForecastCell *cells, int count)
{
    static const CapFont sizes[] = { { FONT_STM_14, 4, 10 }, { FONT_STM_12, 4, 8 } };
    CapCell drawn[CAP_NEAR + CAP_FAR];
    int shown = count < CAP_NEAR + CAP_FAR ? count : CAP_NEAR + CAP_FAR;
    int upper = gctx->flat_below ? CAP_FAR : CAP_NEAR; // the upper row's columns
    upper = shown < upper ? shown : upper;
    int near_from = gctx->flat_below ? upper : 0; // the near row's first cell, and how many it has
    int near_count = gctx->flat_below ? shown - upper : upper;

    // the bigger temperatures, unless a long one would put an end of the near row into the ring
    const CapFont *font = NULL;
    CapRow near = { 0 };
    int block_h = 0;
    bool fits = false;
    for (size_t size = 0; size < ARRAY_LENGTH(sizes) && !fits; size++)
    {
        font = &sizes[size];
        block_h = CAP_LABEL_H + CAP_LABEL_PITCH + font->ink_h;
        for (int index = 0; index < shown; index++)
        {
            CapCell *cell = &drawn[index];
            weather_fmt_temp(cell->temp, sizeof(cell->temp), cells[index].temp, "%d°");
            int temp_w = cap_text_w(cell->temp, font->font);
            int label_w = cap_text_w(labels[index], s_cap_label.font);
            cell->text_w = temp_w > label_w ? temp_w : label_w;
            cell->art = cap_art(cells[index].code);
            cell->width = cell->text_w + CAP_ICON_GAP + cell->art.w;
        }

        near = cap_row(gctx, drawn + near_from, near_count, CAP_NEAR);
        fits = true;
        for (int column = 0; column < near_count; column += CAP_NEAR - 1)
        {
            const CapCell *cell = &drawn[near_from + column];
            fits = fits && cap_clears(gctx, cap_cell_x(&near, cell, column), cell->width, gh_out(gctx, CAP_ROW_IN, block_h), block_h);
        }
    }
    CapRow far = cap_row(gctx, drawn + (gctx->flat_below ? 0 : upper), shown - near_count, CAP_FAR);

    int line_out = CAP_ROW_IN * 2 + block_h;
    for (int index = 0; index < shown; index++)
    {
        const CapCell *cell = &drawn[index];
        bool in_far = (index < upper) == gctx->flat_below;
        const CapRow *row = in_far ? &far : &near;
        int column = index < upper ? index : index - upper;
        int x = cap_cell_x(row, cell, column);
        int out = in_far ? line_out + 1 + CAP_PAD : CAP_ROW_IN;
        bool middle = in_far && column == 1;
        // the far row's end cells keep by the line, and the middle one goes halfway up to the ring
        out = middle ? (out + cap_furthest(gctx, out, cell->width, block_h)) / 2 : out;
        int top = gh_out(gctx, out, block_h);

        // the far row's left sky goes out by the ring. both its end ones move toward the line until they clear it
        bool sky_first = in_far && column == 0;
        int text_x = sky_first ? x + cell->art.w + CAP_ICON_GAP : x;
        int sky_x = sky_first ? x : x + cell->text_w + CAP_ICON_GAP;
        int sky_y = top + (block_h - cell->art.h) / 2;
        int moves = in_far && !middle ? (block_h - cell->art.h) / 2 : 0;
        for (; moves > 0 && !cap_clears(gctx, sky_x, cell->art.w, sky_y, cell->art.h); moves--)
        {
            sky_y += gctx->flat_below ? 1 : -1;
        }
        cap_text(gctx, labels[index], &s_cap_label, gctx->color_subtitle, text_x, top);
        cap_text(gctx, cell->temp, font, gctx->color_value, text_x, top + CAP_LABEL_H + CAP_LABEL_PITCH);
        cap_sky(gctx, cells[index].code, sky_x, sky_y);
    }

    int line = gh_out(gctx, line_out, 1);
    int bottom = gctx->bounds.size.h - 1;
    for (int column = 0; column < CAP_NEAR - 1; column++)
    {
        gh_dotted_down(gctx, near.first + near.pitch * column, gctx->flat_below ? line + 2 : 1, gctx->flat_below ? bottom : line);
    }
    for (int column = 0; column < CAP_FAR - 1; column++)
    {
        gh_dotted_down(gctx, far.first + far.pitch * column, gctx->flat_below ? 1 : line + 2, gctx->flat_below ? line : bottom);
    }
    gh_dotted_across(gctx, line);
}

// at the top or bottom of the watch the ring takes a column, so a tall forecast shows seven and a short one three
static void forecast_cap(GridCtx *gctx, const char labels[][FORECAST_LABEL_LEN], const ForecastCell *cells, uint8_t count)
{
    if (gctx->size == MSIZE_1x4)
    {
        cap_single(gctx, labels, cells, count);
        return;
    }
    cap_stacked(gctx, labels, cells, count);
}
#endif

void forecast_row_draw(GridCtx *gctx, const char labels[][FORECAST_LABEL_LEN],
                       const ForecastCell *cells, uint8_t count)
{
    if (count == 0)
    {
        // no reading yet so show one centred placeholder instead of a blank tile
        graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
        graphics_draw_text(gctx->ctx, "--", fonts_get(FONT_STM_14), gctx->body,
                           GTextOverflowModeFill, GTextAlignmentCenter, NULL);
        return;
    }

#if defined(PBL_ROUND)
    if (gctx->narrow)
    {
        forecast_cap(gctx, labels, cells, count);
        return;
    }
#endif

    // the 1x4 is a single tight four-box row. the taller 2x4 stacks two of them for eight columns
    if (gctx->size == MSIZE_1x4)
    {
        forecast_row_draw_tight(gctx, gctx->body, labels, cells, count);
        return;
    }

    forecast_row_draw_stacked(gctx, labels, cells, count);
}
