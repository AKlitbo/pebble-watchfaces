/**
 * @file time_julian.c
 * @brief The Julian Date, as a whole number of days.
 * @ingroup mosaic_mod_time
 */
#include "engine/grid_engine.h"
#include "time_julian.h"
#include "mosaic/draw/grid_helpers.h"
#include "io/stores/time_store.h"
#include "clock/astro.h"
#include <time.h>
#include <stdio.h>

static void julian_body(GridCtx *gctx)
{
    if (gctx->size != MSIZE_1x2)
    {
        return;
    }

    // read the epoch off the time store so it freezes with the dev clock. a copy so mktime can
    // take a non-const pointer
    struct tm now = *time_store_tm();
    int32_t jd = astro_jd_centi(mktime(&now)) / 100; // the whole Julian Date

    char val[16];
    snprintf(val, sizeof(val), "%ld", (long)jd);

#if defined(PBL_ROUND)
    // seven digits fit a round row at the size of the other small readings
    gh_stat_1x2(gctx, val, NULL, FONT_TEKO_26, NULL);
#else
    gh_mono_1x2(gctx, val);
#endif
}

const ModuleDef mod_time_julian_def = {
    .label = "JULIAN",
    .sizes = SZ_1x2,
    .features = FEATURE_TIME,
    // share the Epoch tile's colour, both being raw running time counts
    .theme_alias = MOD_TIME_EPOCH,
    .body = julian_body,
};
