/**
 * @file system_status.c
 * @brief The battery, the Bluetooth link, and Quiet Time as three glyphs in one 1x2. In a corner of
 * a round watch the battery is a gauge along the ring.
 * @ingroup gridlock_mod_system
 */
#include "engine/grid_engine.h"
#include "system_status.h"
#include "mosaic/draw/grid_helpers.h"
#include "io/stores/system_store.h"
#include "math/scale.h"

// a little battery glyph: an accent-outlined casing with a nub on the right and five segments
// inside that light up with the charge. there is no battery icon in resources so this stands in
// for one, matching the bluetooth and quiet glyphs beside it
static void battery_glyph(GridCtx *gctx, GRect area, int level)
{
    level = clamp_int(level, 0, 100);

    GContext *ctx = gctx->ctx;
    GRect nub = GRect(area.origin.x + area.size.w, area.origin.y + area.size.h / 4 + 1, 2, area.size.h / 2);

    graphics_context_set_stroke_color(ctx, gctx->color_accent);
    graphics_draw_round_rect(ctx, area, 2);
    graphics_context_set_fill_color(ctx, gctx->color_accent);
    graphics_fill_rect(ctx, nub, 1, GCornersRight);

    GRect inner = GRect(area.origin.x + 2, area.origin.y + 2, area.size.w - 4, area.size.h - 4);
    const int segments = 5, gap = 1;
    int seg_w = segment_width(inner.size.w, gap, segments);
    if (seg_w < 1)
    {
        seg_w = 1;
    }

    // round to nearest so a middling charge lights the fair number of cells, but never zero
    // while there is still some charge left
    int lit = (level * segments + 50) / 100;
    if (lit == 0 && level > 0)
    {
        lit = 1;
    }

    graphics_context_set_fill_color(ctx, gctx->color_icon);
    for (int i = 0; i < lit; i++)
    {
        GRect cell = GRect(inner.origin.x + i * (seg_w + gap), inner.origin.y, seg_w, inner.size.h);
        graphics_fill_rect(ctx, cell, 0, GCornerNone);
    }
}

#if defined(PBL_ROUND)
#define CORNER_CELLS 5     ///< the battery's, as in the usual glyph
#define CORNER_GLYPH_GAP 8 ///< between the two glyphs
#define CORNER_PAD 4       ///< from the panel's edges, 3 clear of its border

// a corner has no width for three glyphs, so the battery rides the ring as a gauge and the other two sit by the
// wide edge, against the middle of the watch
static void status_corner(GridCtx *gctx, uint32_t link, uint32_t volume)
{
    grid_rim_bar(gctx, clamp_int(system_store_battery(), 0, 100), CORNER_CELLS);

    const uint32_t glyphs[] = { link, volume };
    int width = CORNER_GLYPH_GAP;
    int tallest = 0;
    for (size_t i = 0; i < ARRAY_LENGTH(glyphs); i++)
    {
        GSize is = icon_size(glyphs[i]);
        IconMargins trim = icon_margins(glyphs[i]);
        int height = is.h - trim.n - trim.s;
        width += is.w - trim.e - trim.w;
        tallest = height > tallest ? height : tallest;
    }

    int x = gctx->spine_right ? gctx->bounds.size.w - CORNER_PAD - width : CORNER_PAD;
    int top = gctx->flat_below ? gctx->bounds.size.h - CORNER_PAD - tallest : CORNER_PAD;
    for (size_t i = 0; i < ARRAY_LENGTH(glyphs); i++)
    {
        GSize is = icon_size(glyphs[i]);
        IconMargins trim = icon_margins(glyphs[i]);
        int height = is.h - trim.n - trim.s;
        icon_draw_rect(gctx, glyphs[i], GRect(x - trim.w, top + (tallest - height) / 2 - trim.n, is.w, is.h));
        x += is.w - trim.e - trim.w + CORNER_GLYPH_GAP;
    }
}
#endif

// the combined 1x2 device panel: battery, bluetooth, and quiet time share the tight body, one
// indicator per third, each as its own glyph. the last pixel tweaks happen in the emulator
// TODO: re-tune for the taller body when gctx->headerless
static void system_status_body(GridCtx *gctx)
{
    if (gctx->size != MSIZE_1x2)
    {
        return;
    }

    bool linked = system_store_bluetooth();
    uint32_t vol = quiet_time_is_active() ? RESOURCE_ID_ICON_SYSTEM_VOLUME_MUTED
                                          : RESOURCE_ID_ICON_SYSTEM_VOLUME_FULL;
#if defined(PBL_ROUND)
    if (gctx->narrow)
    {
        status_corner(gctx, linked ? ICON_BLUETOOTH.res : ICON_BLUETOOTH_SLASH.res, vol);
        return;
    }
#endif

    GRect body = gctx->body;
    int colw = body.size.w / 3;

    // left third: the battery gauge, centred in its column with a touch of room for the nub. 23
    // wide leaves 19 inside, which five 3px cells and their four gaps fill exactly, so a full
    // battery reads full rather than leaving a strip of empty casing at the end
    int bw = 23, bh = 11;
    GRect batt = GRect(body.origin.x + (colw - bw) / 2 + 2,
                       body.origin.y + (body.size.h - bh) / 2, bw, bh);
    battery_glyph(gctx, batt, system_store_battery());

    // middle third: bluetooth, the plain glyph when linked and the slashed one when away
    icon_draw(gctx, linked ? &ICON_BLUETOOTH : &ICON_BLUETOOTH_SLASH, GAlignCenter, 0, 0);

    // right third: quiet time, a muted speaker while it holds and a full one otherwise
    icon_draw_res(gctx, vol, GAlignCenter, colw + 1, 0);
}

const ModuleDef mod_system_status_def = {
    .label = "STATUS",
    .sizes = SZ_1x2,
    .features = FEATURE_SYSTEM,
    // rides under the battery module's colours for customization
    .theme_alias = MOD_SYSTEM_BATTERY,
    .body = system_status_body
};
