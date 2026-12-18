/**
 * @file system_battery.c
 * @brief The watch's battery panel, and the body the phone battery panel draws through too.
 * @ingroup mosaic_mod_system
 */
#include "engine/grid_engine.h"
#include "system_battery.h"
#include "mosaic/draw/grid_helpers.h"
#include "math/scale.h"
#include "text/number_format.h"

#include "io/stores/system_store.h"
#include "ui/fonts.h"

#define PLUGINS_OFF_LINE_H 18 ///< one line of Share Tech Mono 14, centred in the 1x2 the way the 1x4 lines sit

int battery_text_w(const char *text, FontId font)
{
    GSize ts = graphics_text_layout_get_content_size(text, fonts_get(font),
                   GRect(0, 0, 1000, BATTERY_VALUE_H), GTextOverflowModeFill, GTextAlignmentLeft);
    return ts.w;
}

#if defined(PBL_ROUND)
#define BOX_SIDE 5 ///< one of the ten squares beside a small panel's number, the same in every row
#define BOX_GAP 2  ///< between two of them, which is the gap gh_gauge keeps

/**
 * @brief The 1x2 on a round watch: the number against the middle of the watch, and ten squares in two rows out
 * by the ring. A corner has no width for those, so there the ten ride the ring.
 *
 * @param gctx The grid context.
 * @param level The level from 0 to 100, or -1 for an empty gauge.
 * @param text The number to show.
 */
static void battery_row(GridCtx *gctx, int level, const char *text)
{
    level = level > 0 ? level : 0;
    if (gctx->narrow)
    {
        grid_rim_bar(gctx, level, 10);
        gh_reading_1x2(gctx, text, 0);
        return;
    }

    int width = BOX_SIDE * 5 + BOX_GAP * 4;
    int height = BOX_SIDE * 2 + BOX_GAP;
    GRect reading = gh_reading_1x2(gctx, text, width);
    GRect row = GRect(0, reading.origin.y + (reading.size.h - height) / 2, width, BOX_SIDE);
    int left = 0;
    int right = 0;
    grid_span(gctx, reading.origin.y, reading.origin.y + reading.size.h, &left, &right);
    row.origin.x = gctx->spine_right ? left + BOX_GAP : right - BOX_GAP - width;

    gh_gauge(gctx, row, 5, level > 50 ? 100 : level * 2);
    row.origin.y += BOX_SIDE + BOX_GAP;
    gh_gauge(gctx, row, 5, level > 50 ? level * 2 - 100 : 0);
}
#else
/**
 * @brief The 1x2: the number on the left and a five segment gauge filling the room to its right,
 * flush with the right edge.
 *
 * @param gctx The grid context.
 * @param level The level from 0 to 100, or -1 for an empty gauge.
 * @param text The number to show.
 */
static void battery_row(GridCtx *gctx, int level, const char *text)
{
    int value_w = battery_text_w(text, FONT_TEKO_26) + 2;
    gh_value_left(gctx, text, FONT_TEKO_26, value_w, BATTERY_VALUE_H, PANEL_PAD);

    // gauge takes up the room to the right of the number
    // size it to how wide it really draws so the chopped-up
    // segments sit flush against the right edge
    int max_gauge_w = gctx->body.size.w - PANEL_PAD - value_w - 6 - EDGE_PAD(gctx);
    int segments = 5;
    int gap = 2;
    int seg_w = segment_width(max_gauge_w, gap, segments);
    int actual_gauge_w = segments * seg_w + gap * (segments - 1);

    GRect gauge_rect = grid_anchor(gctx, GSize(actual_gauge_w, 17), GAlignRight, -EDGE_PAD(gctx), 0);
    gh_gauge(gctx, gauge_rect, segments, level);
}
#endif

/**
 * @brief The 2x2: the number up top, a caption under it, and a ten segment gauge below.
 *
 * @param gctx The grid context.
 * @param level The level from 0 to 100, or -1 for an empty gauge.
 * @param text The number to show.
 * @param caption The line under the number.
 * @param device The watch or phone glyph. Only a round watch draws it.
 */
static void battery_inner_2x2(GridCtx *gctx, int level, const char *text, const char *caption, const IconSpec *device)
{
#if defined(PBL_ROUND)
    if (gctx->narrow)
    {
        const GhRow rows[] = { { .kind = GH_ROW_VALUE, .text = text }, { .kind = GH_ROW_LINE, .text = caption } };
        gh_quarter_gauge(gctx, rows, ARRAY_LENGTH(rows), 10, level, &device->res);
        return;
    }
#else
    (void)device;
#endif

    // number sits up top in the middle
    // a reading is shoved right 4px so the % sign doesn't look left-heavy. the dashes have no sign
    gh_value_top(gctx, text, FONT_TEKO_34, 38, level < 0 ? 0 : 4, -7);

    gh_caption(gctx, caption, 27);

    GRect gauge_rect = grid_anchor(gctx, GSize(gctx->body.size.w - 16, 16), GAlignTop, 0, 46);
    gh_gauge(gctx, gauge_rect, 10, level);
}

// TODO: re-tune for the taller body when gctx->headerless
void battery_body(GridCtx *gctx, int level, const IconSpec *device)
{
    char text[8];
    fmt_int_or_dash(text, sizeof(text), level, "%d%%");

    if (gctx->size == MSIZE_1x2)
    {
        battery_row(gctx, level, text);
    }
    else if (gctx->size == MSIZE_2x2)
    {
        const char *caption = "OF 100% LEFT";
#if defined(PBL_ROUND)
        // a shorter caption leaves the ring room for a bigger number
        caption = gctx->narrow ? "OF 100%" : caption;
#endif
        battery_inner_2x2(gctx, level, text, level < 0 ? "NO READING" : caption, device);
    }
}

// TODO: re-tune for the taller body when gctx->headerless
void battery_body_plugins_off(GridCtx *gctx)
{
    static const IconSpec phone = { .res = RESOURCE_ID_ICON_SYSTEM_PHONE_CHARGE };

#if defined(PBL_ROUND)
    if (gctx->narrow && gctx->size == MSIZE_1x2)
    {
        gh_stat_1x2(gctx, "OFF", NULL, FONT_TEKO_26, &phone);
        return;
    }
#endif

    if (gctx->size == MSIZE_1x2)
    {
        // the words take the whole row, since an empty gauge beside them would read as a flat battery
        GRect line = grid_anchor(gctx, GSize(gctx->body.size.w - PANEL_PAD * 2, PLUGINS_OFF_LINE_H), GAlignCenter, 0, 0);
        graphics_context_set_text_color(gctx->ctx, gctx->color_subtitle);
        graphics_draw_text(gctx->ctx, "PLUGINS OFF", fonts_get(FONT_STM_14), line, GTextOverflowModeTrailingEllipsis,
                           GTextAlignmentCenter, NULL);
    }
    else if (gctx->size == MSIZE_2x2)
    {
        battery_inner_2x2(gctx, -1, "--", "PLUGINS OFF", &phone);
    }
}

static void system_battery_body(GridCtx *gctx)
{
    static const IconSpec watch = { .res = RESOURCE_ID_ICON_SYSTEM_WATCH_CHARGE };
    battery_body(gctx, clamp_int(system_store_battery(), 0, 100), &watch);
}

const ModuleDef mod_system_battery_def = {
    .label = "BATTERY",
    .sizes = SZ_1x2 | SZ_2x2,
    .features = FEATURE_SYSTEM,
    .body = system_battery_body
};
