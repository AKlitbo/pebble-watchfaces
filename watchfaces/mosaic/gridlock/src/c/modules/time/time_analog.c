/**
 * @file time_analog.c
 * @brief The analog clock. A square watch lays the hands over a baked plate in the style the wearer
 * picked. A round watch draws its own dial, whose marks run along the panel's edges.
 * @ingroup gridlock_mod_time
 */
#include "engine/grid_engine.h"
#include "time_analog.h"
#include "io/stores/time_store.h"
#include "mosaic/draw/grid_helpers.h"
#include "settings_schema.h"
#include "theme/theme.h"
#include "ui/fonts.h"
#include "ui/icon_cache.h"
#include <pebble.h>

#if defined(PBL_ROUND)
// ---------------------------------------------------------------------------
// the round watch's dial
//
// no panel there is close to square, so the dial has no case of its own. its marks run along the panel's edges
// instead, each where the line from the hands' centre meets them, so a hand always points straight at its mark.
// ---------------------------------------------------------------------------

#define HEADER_STRIP_H 14 ///< a straight header, in the middle of the watch
#define EDGE_CLEAR 2      ///< the empty lines between an edge and the marks
#define HOUR_MARK 5       ///< an hour mark's length
#define QUARTER_MARK 3    ///< the length of one with a number
#define NUMBER_GAP 2      ///< between one of those and its number, and between the number and the hands
#define NUMBER_H 8        ///< Share Tech Mono 12's digits
#define NUMBER_DROP 4     ///< the empty lines over them in their text box
#define DIGIT_W 6         ///< one digit, which sits in the middle of a 7 pixel box
#define CORNER_ACROSS 38  ///< how far the hands' centre is from the middle border at the top or bottom of the watch
#define CORNER_UP 37      ///< and from the panel's wide edge
#define MIDDLE_ACROSS 60  ///< how far it is from the middle border in the middle of the watch
#define HAND_TAIL 3       ///< how far the minute hand reaches back past the centre

/** @brief The dial's centre and the lines it has to itself. */
typedef struct
{
    GPoint centre;
    int top;    ///< the first line under the header or the border
    int bottom; ///< the line after the last
} EdgeDial;

static GPoint dial_point(const EdgeDial *dial, int32_t angle, int reach)
{
    const int half = TRIG_MAX_RATIO / 2;
    int across = sin_lookup(angle) * reach;
    int up = cos_lookup(angle) * reach;
    return GPoint(dial->centre.x + (across + (across < 0 ? -half : half)) / TRIG_MAX_RATIO,
                  dial->centre.y - (up + (up < 0 ? -half : half)) / TRIG_MAX_RATIO);
}

static bool dial_holds(const GridCtx *gctx, const EdgeDial *dial, GPoint point)
{
    int left = 0;
    int right = 0;
    int end = gctx->bounds.size.w - 1 - EDGE_CLEAR;
    if (point.y < dial->top + EDGE_CLEAR || point.y >= dial->bottom - EDGE_CLEAR || point.x <= EDGE_CLEAR || point.x >= end)
    {
        return false;
    }
    // the ring is nearly flat at the watch's top and bottom, so the lines either side of this one count too
    grid_span(gctx, point.y - EDGE_CLEAR, point.y + EDGE_CLEAR + 1, &left, &right);
    return point.x > left && point.x < right - 1;
}

// how far from the centre the last pixel is that keeps clear of the panel's edge, along one direction
static int edge_reach(const GridCtx *gctx, const EdgeDial *dial, int32_t angle)
{
    int reach = HOUR_MARK;
    while (dial_holds(gctx, dial, dial_point(dial, angle, reach + 1)))
    {
        reach++;
    }
    return reach;
}

// puts the number for a quarter of the dial inside its mark. returns how far the hands can go toward it
static int draw_number(GridCtx *gctx, const EdgeDial *dial, int quarter, int reach)
{
    static const char *const numbers[] = { "12", "3", "6", "9" };
    int near = reach - QUARTER_MARK - NUMBER_GAP; // the number's side by the mark
    int deep = quarter % 2 ? DIGIT_W : NUMBER_H;
    int middle = near - deep / 2;
    GPoint at = dial_point(dial, quarter * (TRIG_MAX_ANGLE / 4), middle);

    graphics_context_set_text_color(gctx->ctx, gctx->color_value);
    graphics_draw_text(gctx->ctx, numbers[quarter], fonts_get(FONT_STM_12),
                       GRect(at.x - 10, at.y - NUMBER_H / 2 - NUMBER_DROP, 21, NUMBER_H + NUMBER_DROP * 2), GTextOverflowModeFill,
                       GTextAlignmentCenter, NULL);
    return near - deep - NUMBER_GAP;
}

static void draw_hands(GridCtx *gctx, const EdgeDial *dial, int reach)
{
    const struct tm *now = time_store_tm();
    int32_t minute = now->tm_min * TRIG_MAX_ANGLE / 60;
    int32_t hour = ((now->tm_hour % 12) * 60 + now->tm_min) * TRIG_MAX_ANGLE / (12 * 60);
    GColor under = theme_background(settings_u8(SETTING_THEME));

    // the minute hand is white or black, so the two still read apart when they cross
    graphics_context_set_stroke_color(gctx->ctx, gcolor_legible_over(under));
    graphics_context_set_stroke_width(gctx->ctx, 2);
    graphics_draw_line(gctx->ctx, dial_point(dial, minute, -HAND_TAIL), dial_point(dial, minute, reach));

    graphics_context_set_stroke_color(gctx->ctx, gctx->color_value);
    graphics_context_set_stroke_width(gctx->ctx, 3);
    graphics_draw_line(gctx->ctx, dial->centre, dial_point(dial, hour, reach * 7 / 10));
    graphics_context_set_stroke_width(gctx->ctx, 1);

    graphics_context_set_fill_color(gctx->ctx, gctx->color_value);
    graphics_fill_circle(gctx->ctx, dial->centre, 2);
    graphics_context_set_stroke_color(gctx->ctx, under);
    graphics_draw_pixel(gctx->ctx, dial->centre);
}

static void time_analog_body(GridCtx *gctx)
{
    EdgeDial dial = { .top = 1, .bottom = gctx->bounds.size.h - 1 };
    int across = CORNER_ACROSS;
    if (gctx->level)
    {
        across = MIDDLE_ACROSS;
        dial.bottom = gctx->headerless || !gctx->flat_below ? dial.bottom : gctx->bounds.size.h - HEADER_STRIP_H;
        dial.top = gctx->headerless || gctx->flat_below ? dial.top : HEADER_STRIP_H;
        dial.centre.y = (dial.top + dial.bottom - 1) / 2;
    }
    else
    {
        dial.centre.y = gctx->flat_below ? gctx->bounds.size.h - 1 - CORNER_UP : CORNER_UP;
    }
    dial.centre.x = gctx->spine_right ? gctx->bounds.size.w - 1 - across : across;

    GColor dim = gh_dimmed(gctx->color_accent);
    int hands = gctx->bounds.size.w;
    for (int minute = 0; minute < 60; minute++)
    {
        int32_t angle = minute * TRIG_MAX_ANGLE / 60;
        int reach = edge_reach(gctx, &dial, angle);
        bool quarter = minute % 15 == 0;
        if (minute % 5 != 0)
        {
            graphics_context_set_stroke_color(gctx->ctx, dim);
            graphics_draw_pixel(gctx->ctx, dial_point(&dial, angle, reach));
            continue;
        }

        graphics_context_set_stroke_color(gctx->ctx, gctx->color_accent);
        graphics_context_set_stroke_width(gctx->ctx, quarter ? 1 : 2);
        graphics_draw_line(gctx->ctx, dial_point(&dial, angle, reach - (quarter ? QUARTER_MARK : HOUR_MARK) + 1),
                           dial_point(&dial, angle, reach));
        graphics_context_set_stroke_width(gctx->ctx, 1);
        if (quarter)
        {
            int room = draw_number(gctx, &dial, minute / 15, reach);
            hands = room < hands ? room : hands;
        }
    }
    draw_hands(gctx, &dial, hands);
}
#else
// ---------------------------------------------------------------------------
// analog clock
//
// the dial is a baked plate, one per style and tile height, with every plate in one pack so they count as a
// single resource. draw_analog puts the plate down, recolours it to the theme by swapping its colour table, then
// draws the hands over it. a plate has nothing, the accent, the subtitle, and the value in table slots 0 to 3,
// so one plate follows mono, vibrant, and custom, the same trick the header checker uses.
// ---------------------------------------------------------------------------

/**
 * @brief The hour and minute hands plus the centre hub in the value colour. The hour hand is 6/10
 * of the minute hand, the same on every plate.
 *
 * @param gctx The grid context.
 * @param c The centre of the plate.
 * @param reach The minute hand's length.
 */
static void analog_hands(GridCtx *gctx, GPoint c, int reach)
{
    const struct tm *t = time_store_tm();
    int32_t min_a = (t->tm_min * TRIG_MAX_ANGLE) / 60;
    int32_t hour_a = (((t->tm_hour % 12) * 60 + t->tm_min) * TRIG_MAX_ANGLE) / (12 * 60);

    graphics_context_set_stroke_color(gctx->ctx, gctx->color_value);

    // minute hand: long and thin
    graphics_context_set_stroke_width(gctx->ctx, 2);
    graphics_draw_line(gctx->ctx, c,
        (GPoint){ c.x + sin_lookup(min_a) * reach / TRIG_MAX_RATIO, c.y - cos_lookup(min_a) * reach / TRIG_MAX_RATIO });

    // hour hand: short and thick
    graphics_context_set_stroke_width(gctx->ctx, 3);
    int hl = reach * 6 / 10;
    graphics_draw_line(gctx->ctx, c,
        (GPoint){ c.x + sin_lookup(hour_a) * hl / TRIG_MAX_RATIO, c.y - cos_lookup(hour_a) * hl / TRIG_MAX_RATIO });

    graphics_context_set_fill_color(gctx->ctx, gctx->color_value);
    graphics_fill_circle(gctx->ctx, c, 2);

    // reset so a later slot painted with this context is not left thick
    graphics_context_set_stroke_width(gctx->ctx, 1);
}

/**
 * @brief Draws the analog face by blitting its baked plate and laying the hands over it. The plate
 * is recoloured to the theme through its palette, so the panel follows mono, vibrant, and custom.
 *
 * @param gctx The grid context.
 * @param area Where the plate goes.
 * @param tall True for the full-tile plate with no header, false for the shorter one under a
 * header.
 */
static void draw_analog(GridCtx *gctx, GRect area, bool tall)
{
    // the pack has each style's tall plate and then its short one
    GBitmap *plate = icon_get(ICON_IN_PACK(RESOURCE_ID_ANALOG_DIALS, gridlock_analog_style() * 2 + (tall ? 0 : 1)));
    if (plate)
    {
        GColor *pal = gbitmap_get_palette(plate);
        if (pal)
        {
            // slot 0 stays transparent (GCompOpSet leaves it see-through)
            // so we only recolour the three inks
            pal[1] = gctx->color_accent;
            pal[2] = gctx->color_subtitle;
            pal[3] = gctx->color_value;
        }
        graphics_context_set_compositing_mode(gctx->ctx, GCompOpSet);
        graphics_draw_bitmap_in_rect(gctx->ctx, plate, area);
    }

    // the same hands sit on every plate: centred, length taken from the tile's short side
    GPoint c = GPoint(area.origin.x + area.size.w / 2, area.origin.y + area.size.h / 2);
    int reach = (area.size.h < area.size.w ? area.size.h : area.size.w) / 2 - 5;
    analog_hands(gctx, c, reach);
}

// the engine widens gctx->body to the whole tile when the header is dropped, so the same rect
// serves both looks and only the plate has to change
static void time_analog_body(GridCtx *gctx)
{
    draw_analog(gctx, gctx->body, gctx->headerless);
}
#endif

const ModuleDef mod_time_analog_def = {
    .label = "CLOCK",
    .sizes = SZ_2x2,
    .features = FEATURE_TIME,
    .body = time_analog_body,
    .own_quarter = true,
};
