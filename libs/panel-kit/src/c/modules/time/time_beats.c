/**
 * @file time_beats.c
 * @brief The .beats panel. The 2x2 adds the ordinary time and a bar that fills through the day.
 * @ingroup panel_kit_mod_time
 */
#include "contract/contract.h"
#include "time_beats.h"
#include "panel-kit/draw/panel_body.h"
#include "panel-kit/draw/font_metrics.h"
#include "math/pct.h"
#include "panel-kit/draw/progress_bar.h"
#include "system/units/units.h"
#include "io/stores/time_store.h"
#include "settings_schema.h"
#include <stdio.h>

#define BEATS_PER_DAY 1000 ///< beats run 0 to 999 across the day so we treat 1000 as a full day for the progress bar

static void time_beats_1x2(GridCtx *gctx)
{
    char val[16];
    snprintf(val, sizeof(val), "@%03d", units_swatch_beats());

#if defined(PBL_ROUND)
    // the shared panel places the reading against the middle and fits it to a corner
    gh_stat_1x2(gctx, val, NULL, &ICON_GLOBE);
#else
    int value_h = 30;
    int iw = icon_size(ICON_GLOBE.res).w;
    int text_w = gctx->body.size.w - (iw ? iw + PANEL_PAD * 2 : PANEL_PAD * 2);

    GRect base = grid_anchor(gctx, GSize(text_w, value_h), GAlignLeft, PANEL_PAD, 0);
    base = metric_baseline(FONT_TEKO_26, base);

    // the '@' sits 1px higher than the numbers
    int at_w = gh_text_w("@", FONT_TEKO_26);
    GRect at_rect = base;
    at_rect.origin.y -= 1;
    gh_text(gctx, "@", FONT_TEKO_26, gctx->color_value, at_rect, GTextAlignmentLeft);

    GRect num_rect = base;
    num_rect.origin.x += at_w;
    num_rect.size.w -= at_w;
    gh_text(gctx, val + 1, FONT_TEKO_26, gctx->color_value, num_rect, GTextAlignmentLeft);

    gh_icon_beside_value(gctx, &ICON_GLOBE, base, FONT_TEKO_26);
#endif
}

#if !defined(PBL_ROUND)
// draws the big beats value centred up top with the '@' lifted a pixel like the 1x2 does.
// this is gh_value_top's placement but split in two so the '@' can ride a touch higher
static void beats_value_centered(GridCtx *gctx, const char *val)
{
    const int value_h = 38;
    GRect box = grid_anchor(gctx, GSize(gctx->body.size.w, value_h), GAlignTop, 0, -7);

    int full_w = gh_text_w(val, FONT_TEKO_34);
    int at_w = gh_text_w("@", FONT_TEKO_34);
    int left = box.origin.x + (box.size.w - full_w) / 2;

    GRect at_rect = GRect(left, box.origin.y - 2, at_w + 2, value_h);
    gh_text(gctx, "@", FONT_TEKO_34, gctx->color_value, at_rect, GTextAlignmentLeft);

    GRect num_rect = GRect(left + at_w, box.origin.y, full_w - at_w + 4, value_h);
    gh_text(gctx, val + 1, FONT_TEKO_34, gctx->color_value, num_rect, GTextAlignmentLeft);
}
#endif

// the 2x2 reads like a goal: big beats value on top then "OF 1000" and the real clock time.
// same pieces as gh_stat_goal_2x2 but the value is hand drawn so the '@' keeps its lift
static void time_beats_2x2(GridCtx *gctx)
{
    const struct tm *t = time_store_tm();
    char clock[16];
    const char *ampm = panel_kit_format_clock(clock, sizeof(clock), t->tm_hour, t->tm_min);

    // second caption is the wall clock time in brackets so beats sits next to normal time
    char caption[24];
    snprintf(caption, sizeof(caption), "(%s%s)", clock, ampm ? ampm : "");

    char val[16];
    snprintf(val, sizeof(val), "@%03d", units_swatch_beats());

#if defined(PBL_ROUND)
    gh_stat_2x2(gctx, val, "OF 1000", caption, &ICON_GLOBE, pct_of(units_swatch_beats(), BEATS_PER_DAY));
#else
    beats_value_centered(gctx, val);
    gh_caption(gctx, "OF 1000", 27);
    gh_caption(gctx, caption, 39);
    icon_draw(gctx, &ICON_GLOBE, GAlignBottomRight, -EDGE_PAD(gctx), -5);
    gh_body_progress_bar(gctx, pct_of(units_swatch_beats(), BEATS_PER_DAY), icon_size(ICON_GLOBE.res).w);
#endif
}

// TODO: re-tune the 1x2 for the taller body when gctx->headerless
static void time_beats_body(GridCtx *gctx)
{
    if (gctx->size == MSIZE_1x2)
    {
        time_beats_1x2(gctx);
    }
    else
    {
        time_beats_2x2(gctx);
    }
}

const ModuleDef mod_time_beats_def = {
    .label = "BEATS",
    .sizes = SZ_1x2 | SZ_2x2,
    .features = FEATURE_TIME,
    .body = time_beats_body
};
