#include "engine/grid_engine.h"
#include "time_analog.h"
#include "io/stores/time_store.h"
#include "settings_schema.h"
#include "ui/icon_cache.h"
#include <pebble.h>

// ---------------------------------------------------------------------------
// analog clock
//
// the dial chrome is a baked plate: one 2-bit palettized png per style and tile height, kept in
// the resource pack (free) instead of drawn live in code. draw_analog blits the plate, recolours
// it to the theme by swapping the palette, then draws the hands over it. the plates carry
// transparent, accent, subtitle, and value in palette slots 0..3, so one plate follows mono
// vibrant and custom just by rewriting slots 1..3, the same trick the header checker uses.
// ---------------------------------------------------------------------------

// the plate resource ids run contiguously in pebble.appinfo.json media order, TALL then SHORT for
// each style, so the id is plain arithmetic and needs no lookup table (a table would cost bytes)
_Static_assert(RESOURCE_ID_ANALOG_S8_SHORT - RESOURCE_ID_ANALOG_S0_TALL == 17,
               "analog plates must stay contiguous, TALL then SHORT per style");

/**
 * @brief The hour and minute hands plus the centre hub in the value colour. reach is the
 * minute-hand length. The hour hand is 6/10 of it, the same proportion every dial uses.
 */
static void analog_hands(GridCtx *gctx, GPoint c, int reach, int tail)
{
    const struct tm *t = time_store_tm();
    int32_t min_a = (t->tm_min * TRIG_MAX_ANGLE) / 60;
    int32_t hour_a = (((t->tm_hour % 12) * 60 + t->tm_min) * TRIG_MAX_ANGLE) / (12 * 60);

    graphics_context_set_stroke_color(gctx->ctx, gctx->color_value);

    // minute hand: long and thin. tail is a counterweight behind the centre (0 for no tail)
    graphics_context_set_stroke_width(gctx->ctx, 2);
    graphics_draw_line(gctx->ctx,
        (GPoint){ c.x - sin_lookup(min_a) * tail / TRIG_MAX_RATIO, c.y + cos_lookup(min_a) * tail / TRIG_MAX_RATIO },
        (GPoint){ c.x + sin_lookup(min_a) * reach / TRIG_MAX_RATIO, c.y - cos_lookup(min_a) * reach / TRIG_MAX_RATIO });

    // hour hand: short and thick
    graphics_context_set_stroke_width(gctx->ctx, 3);
    int hl = reach * 6 / 10;
    graphics_draw_line(gctx->ctx,
        (GPoint){ c.x - sin_lookup(hour_a) * tail / TRIG_MAX_RATIO, c.y + cos_lookup(hour_a) * tail / TRIG_MAX_RATIO },
        (GPoint){ c.x + sin_lookup(hour_a) * hl / TRIG_MAX_RATIO, c.y - cos_lookup(hour_a) * hl / TRIG_MAX_RATIO });

    graphics_context_set_fill_color(gctx->ctx, gctx->color_value);
    graphics_fill_circle(gctx->ctx, c, 2);

    // reset so a later slot painted with this context is not left thick
    graphics_context_set_stroke_width(gctx->ctx, 1);
}

/**
 * @brief Draws the analog face by blitting its baked plate and laying the hands over it. tall
 * picks the full-tile plate (headerless) or the shorter body plate (under a header). The plate is
 * recoloured to the theme through its palette, so the panel follows mono, vibrant, and custom.
 */
static void draw_analog(GridCtx *gctx, GRect area, bool tall)
{
    uint32_t res = RESOURCE_ID_ANALOG_S0_TALL + gridlock_analog_style() * 2 + (tall ? 0 : 1);
    GBitmap *plate = icon_get(res);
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
    analog_hands(gctx, c, reach, 0);
}

#if defined(PBL_ROUND)
#define EDGE_MARK_IN 4      ///< how far the marks start in from the panel's edges
#define PLATE_W 94          ///< the baked plates' width
#define PLATE_H 69          ///< the plate that goes under a header
#define PLATE_TALL_H 83     ///< the plate for a panel with no header
#define HOUR_MARK 7         ///< an hour mark's length
#define MINUTE_MARK 2       ///< a minute mark's length
#define DIAL_CENTRE 40      ///< how far in from the middle of the watch the hands turn
#define DIAL_REACH 30       ///< the minute hand's length, which clears every mark

// how far it is from the hands' centre to the panel's edge, along one direction
static int mark_distance(GridCtx *gctx, GPoint c, int32_t angle, GRect area)
{
    int32_t dx = sin_lookup(angle);
    int32_t dy = -cos_lookup(angle);
    int reach = 0;
    for (;; reach++)
    {
        int x = c.x + dx * reach / TRIG_MAX_RATIO;
        int y = c.y + dy * reach / TRIG_MAX_RATIO;
        int left = 0;
        int right = 0;
        if (y < area.origin.y + EDGE_MARK_IN || y >= area.origin.y + area.size.h - EDGE_MARK_IN)
        {
            return reach;
        }
        // the ring is nearly flat at the watch's top and bottom, so the lines past this one count too
        grid_span(gctx, y - 2, y + 3, &left, &right);
        if (x < left + EDGE_MARK_IN - 1 || x >= right - EDGE_MARK_IN + 1)
        {
            return reach;
        }
    }
}

/**
 * @brief The dial in a quarter of a round watch. No round or square plate fits one, so the marks follow
 * the quarter's own edges and every Analog Clock Style shows this.
 */
static void draw_edge_dial(GridCtx *gctx)
{
    // the body is a block by the wide edge. the marks want everything under the header
    int wide_end = gctx->flat_below ? gctx->body.origin.y + gctx->body.size.h : gctx->body.origin.y;
    GRect area = gctx->flat_below ? GRect(0, 0, gctx->bounds.size.w, wide_end)
                                  : GRect(0, wide_end, gctx->bounds.size.w, gctx->bounds.size.h - wide_end);
    GPoint c = GPoint(gctx->spine_right ? gctx->bounds.size.w - DIAL_CENTRE : DIAL_CENTRE,
                      gctx->flat_below ? wide_end - DIAL_CENTRE : wide_end + DIAL_CENTRE);

    for (int minute = 0; minute < 60; minute++)
    {
        int32_t angle = minute * TRIG_MAX_ANGLE / 60;
        int out = mark_distance(gctx, c, angle, area);
        bool hour = minute % 5 == 0;
        int in = out - (hour ? HOUR_MARK : MINUTE_MARK);
        graphics_context_set_stroke_color(gctx->ctx, hour ? gctx->color_accent : gctx->color_subtitle);
        graphics_context_set_stroke_width(gctx->ctx, minute % 15 == 0 ? 2 : 1);
        graphics_draw_line(gctx->ctx,
            GPoint(c.x + sin_lookup(angle) * in / TRIG_MAX_RATIO, c.y - cos_lookup(angle) * in / TRIG_MAX_RATIO),
            GPoint(c.x + sin_lookup(angle) * out / TRIG_MAX_RATIO, c.y - cos_lookup(angle) * out / TRIG_MAX_RATIO));
    }
    analog_hands(gctx, c, DIAL_REACH, 0);
}
#endif

// the engine widens gctx->body to the whole tile when the header is dropped, so the same rect
// serves both looks and only the plate has to change
static void time_analog_body(GridCtx *gctx)
{
    if (gctx->size == MSIZE_2x2)
    {
#if defined(PBL_ROUND)
        if (gctx->narrow)
        {
            draw_edge_dial(gctx);
            return;
        }
        // the plate is made for a square watch's panel, so it goes in the middle of the larger body
        bool tall = gctx->headerless;
        GRect plate = GRect(0, 0, PLATE_W, tall ? PLATE_TALL_H : PLATE_H);
        grect_align(&plate, &gctx->body, GAlignCenter, false);
        draw_analog(gctx, plate, tall);
        return;
#endif
        draw_analog(gctx, gctx->body, gctx->headerless);
    }
}

const ModuleDef mod_time_analog_def = {
    .label = "CLOCK",
    .sizes = SZ_2x2,
    .features = FEATURE_TIME,
    .body = time_analog_body,
};
