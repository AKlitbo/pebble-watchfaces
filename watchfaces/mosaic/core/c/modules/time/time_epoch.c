/**
 * @file time_epoch.c
 * @brief The Unix time, read off the time store so it moves on the minute.
 * @ingroup mosaic_mod_time
 */
#include "engine/grid_engine.h"
#include "time_epoch.h"
#include "mosaic/draw/grid_helpers.h"
#include "io/stores/time_store.h"
#include <time.h>
#include <stdio.h>

static void epoch_body(GridCtx *gctx)
{
    if (gctx->size != MSIZE_1x2)
    {
        return;
    }

    // read the epoch off the time store so it tracks the minute tick like the other panels
    // and freezes with the dev clock for deterministic screenshots. a copy so mktime can take
    // a non-const pointer
    struct tm now = *time_store_tm();
    char val[16];
    snprintf(val, sizeof(val), "%ld", (long)mktime(&now));

    gh_mono_1x2(gctx, val);
}

const ModuleDef mod_time_epoch_def = {
    .label = "EPOCH",
    .sizes = SZ_1x2,
    .features = FEATURE_TIME,
    .body = epoch_body,
};
