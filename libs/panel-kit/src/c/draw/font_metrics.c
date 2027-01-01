/**
 * @file font_metrics.c
 * @brief The font facts table, looked up by FontId. Each face registers its own fonts under the
 * slots its contract/fonts.h names. cap_h is approximate on the slots nobody has measured. top_pad and line_h are the
 * ones that really matter.
 * @ingroup panel_kit_draw
 */
#include "panel-kit/draw/font_metrics.h"
#include "contract/fonts.h"

// looked up by font slot. a slot with no row gets an all-zero record. from Teko 54 down cap_h runs
// from top_pad to about the digits' foot, so it is close to the point size
static const FontMetric s_metrics[FONT_COUNT] = {
    // the big-digit night fonts. Teko renders its glyph well below the text box top (about
    // 0.36 of the point size) and the digit caps are about half the point size. measured in
    // the emulator so draw_digits can centre them properly
    [FONT_TEKO_96] = { .top_pad = 43, .cap_h = 46, .line_h = 96 },
    [FONT_TEKO_88] = { .top_pad = 40, .cap_h = 42, .line_h = 88 },
    [FONT_TEKO_72] = { .top_pad = 26, .cap_h = 36, .line_h = 72 },
    [FONT_TEKO_54] = { .top_pad = 3, .cap_h = 50, .line_h = 54 },
    [FONT_TEKO_46] = { .top_pad = 3, .cap_h = 42, .line_h = 46 },
    [FONT_STM_14]  = { .top_pad = 0, .cap_h = 10, .line_h = 14 },
    [FONT_TEKO_26] = { .top_pad = 3, .cap_h = 24, .line_h = 26 }, // left values use -3
#if defined(PBL_ROUND)
    [FONT_TEKO_22] = { .top_pad = 0, .cap_h = 24, .line_h = 22 }, // puts a unit after it on its line
#else
    [FONT_TEKO_22] = { .top_pad = 0, .cap_h = 20, .line_h = 22 }, // shrink fallback draws at 0
#endif
    [FONT_TEKO_24] = { .top_pad = 2, .cap_h = 22, .line_h = 24 }, // verify in emulator
    [FONT_TEKO_18] = { .top_pad = -2, .cap_h = 21, .line_h = 18 }, // the last rung a long value shrinks to
    [FONT_TEKO_34] = { .top_pad = 3, .cap_h = 30, .line_h = 34 }, // big values add design lift
    [FONT_STM_12]  = { .top_pad = 1, .cap_h = 9,  .line_h = 12 }, // header/date use -1
};

static const FontMetric s_zero = { 0 };

const FontMetric *metric_for(FontId id)
{
    if (id >= FONT_COUNT)
    {
        return &s_zero;
    }

    return &s_metrics[id];
}

GRect metric_baseline(FontId id, GRect anchored)
{
    anchored.origin.y -= metric_for(id)->top_pad;
    return anchored;
}
