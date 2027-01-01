/**
 * @file time_moon.c
 * @brief The moon panel: the phase as a picture, with how lit it is. The 2x2 adds the phase's name.
 * @ingroup panel_kit_mod_time
 */
#include "engine/grid_engine.h"
#include "time_moon.h"
#include "panel-kit/draw/grid_helpers.h"
#include "panel-kit/draw/icons.h"
#include <time.h>
#include <stdio.h>
#include "clock/moon.h"

#define MOON_GLYPHS 28 ///< pictures round the cycle, from 0 at new through 14 at full and back

// pebble.appinfo.json lists the pictures in cycle order at both sizes, so a phase's is that many past the first
_Static_assert(RESOURCE_ID_ICON_TIME_MOON_27 - RESOURCE_ID_ICON_TIME_MOON_0 == MOON_GLYPHS - 1, "the moons are one run");
_Static_assert(RESOURCE_ID_ICON_TIME_MOON_LG_27 - RESOURCE_ID_ICON_TIME_MOON_LG_0 == MOON_GLYPHS - 1, "the big moons are one run");

// TODO: re-tune for the taller body when gctx->headerless
static void time_moon_body(GridCtx *gctx)
{
    time_t now = time(NULL);
    int idx = moon_glyph_index(now, MOON_GLYPHS);
    IconSpec glyph = { .res = RESOURCE_ID_ICON_TIME_MOON_0 + idx };

    char pct[8];
    snprintf(pct, sizeof(pct), "%d%%", moon_illumination_pct(now));

    if (gctx->size == MSIZE_1x2)
    {
        // the % on the left, the moon glyph vertically centred on the right. the full disc
        // reads better centred than pinned to the bottom like a normal stat icon
#if defined(PBL_ROUND)
        gh_stat_1x2(gctx, pct, NULL, &glyph);
#else
        gh_value_left(gctx, pct, FONT_TEKO_26, gctx->body.size.w - PANEL_PAD, 30, PANEL_PAD);

        GSize msz = icon_size(glyph.res);
        GRect mdst = grid_anchor(gctx, msz, GAlignRight, -EDGE_PAD(gctx) + 2, 0);
        icon_draw_rect(gctx, glyph.res, mdst);
#endif
    }
    else
    {
        uint32_t big = RESOURCE_ID_ICON_TIME_MOON_LG_0 + idx;
#if defined(PBL_ROUND)
        const GhRow rows[] = { { .kind = GH_ROW_VALUE, .text = pct }, { .kind = GH_ROW_LINE, .text = moon_phase_name(now) } };
        const uint32_t moons[] = { big, glyph.res };
        gh_quarter(gctx, rows, ARRAY_LENGTH(rows), 0, moons, ARRAY_LENGTH(moons), NULL);
#else
        // the big moon is the hero up top, with the phase name and illumination under it.
        // draw the full glyph frame (no trim) so a half-lit moon still centres like a whole
        // disc instead of shifting toward its lit side
        GSize msz = icon_size(big);
        GRect mdst = grid_anchor(gctx, msz, GAlignTop, 0, 3);
        icon_draw_rect(gctx, big, mdst);

        // one space (not two) so "WAN CRESC 2%" clears the caption's padded box, and sit it a
        // touch lower under the moon
        char caption[24];
        snprintf(caption, sizeof(caption), "%s %s", moon_phase_name(now), pct);
        gh_caption(gctx, caption, 3 + msz.h + 5);
#endif
    }
}

const ModuleDef mod_time_moon_def = {
    .label = "MOON PHASE",
    .sizes = SZ_1x2 | SZ_2x2,
    .features = FEATURE_TIME,
    .body = time_moon_body
};
