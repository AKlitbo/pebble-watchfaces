/**
 * @file weather_uv.c
 * @brief The UV index panel. The 1x2 puts the risk band after the number, and the 2x2 adds a gauge
 * that is full at 11.
 * @ingroup panel_kit_mod_weather
 */
#include "weather_uv.h"
#include "panel-kit/draw/stat_panel.h"
#include "io/stores/weather_store.h"
#include "math/scale.h"
#include "text/number_format.h"
#include "ui/fonts.h"
#include "weather/uv_band.h"

#define UV_SCALE_MAX 11 ///< the gauge scales a reading over a fixed 0 to 11 so an 11 or higher fills the whole bar

// the framework's band words, with the top band spelt out since the panel has room for it
static const char *uv_risk(int uv)
{
    UvBand band = uv_band(uv);
    return band == UV_BAND_EXTREME ? "EXTREME" : uv_band_short_name(band);
}

// the 1x2 is a plain stat panel with the risk band as its trailing unit
static void uv_value(char *out, size_t n, const char **unit_out)
{
    int uv = weather_store_uv();
    fmt_int_or_dash(out, n, uv, "%d");
    if (uv >= 0)
    {
        *unit_out = uv_risk(uv);
    }
}

static const StatPanel1x2 uv_desc = {
    .value_1x2 = uv_value,
    .icon = &ICON_UV,
};

// the 2x2 is the battery panel's shape: big number, a caption, then a segmented low to high bar
static void weather_uv_2x2(GridCtx *gctx, int uv, const char *val)
{
    int level = 0;
    if (uv > 0)
    {
        level = clamp_int(uv * 100 / UV_SCALE_MAX, 0, 100);
    }

#if defined(PBL_ROUND)
    // the band goes beside the number as it does in the small panel, over the scale. an empty reading leaves it out
    gctx->unit_at = UNIT_OUT;
    const GhRow rows[] = { { .kind = GH_ROW_VALUE, .text = val, .unit = uv >= 0 ? uv_risk(uv) : NULL, .under = "OF 11+" } };
    gh_quarter_gauge(gctx, rows, ARRAY_LENGTH(rows), UV_SCALE_MAX, level, &ICON_UV.res);
#else
    gh_value_top(gctx, val, FONT_TEKO_34, 38, 0, -7);

    gh_caption(gctx, "OF A MAX OF 11+", 27);

    GRect gauge_rect = grid_anchor(gctx, GSize(gctx->body.size.w - 16, 9), GAlignTop, 0, 44);
    gh_gauge(gctx, gauge_rect, UV_SCALE_MAX, level);

    // low and high sit under the two ends of the bar
    GRect ends = grid_anchor(gctx, GSize(gctx->body.size.w - PANEL_PAD * 2, 14), GAlignBottomLeft,
                             PANEL_PAD, -EDGE_PAD(gctx) + 2);
    gh_text(gctx, "LOW", FONT_STM_12, gctx->color_subtitle, ends, GTextAlignmentLeft);
    gh_text(gctx, "HIGH", FONT_STM_12, gctx->color_subtitle, ends, GTextAlignmentRight);
#endif
}

static void weather_uv_body(GridCtx *gctx)
{
    if (gctx->size == MSIZE_1x2)
    {
        stat_panel_draw_1x2(gctx, &uv_desc);
    }
    else
    {
        int uv = weather_store_uv();
        char val[12];
        fmt_int_or_dash(val, sizeof(val), uv, "%d");
        weather_uv_2x2(gctx, uv, val);
    }
}

const ModuleDef mod_weather_uv_def = {
    .label = "UV INDEX",
    .sizes = SZ_1x2 | SZ_2x2,
    .features = FEATURE_WEATHER,
    .body = weather_uv_body
};
