/**
 * @file time_clock.c
 * @brief The 1x2 digital clock.
 * @ingroup gridlock_mod_time
 */
#include "engine/grid_engine.h"
#include "time_clock.h"
#include "panel-kit/draw/grid_helpers.h"
#include "io/stores/time_store.h"
#include "settings_schema.h"

// TODO: re-tune for the taller body when gctx->headerless
static void time_clock_body(GridCtx *gctx)
{
    char val[16] = "--:--";
    const struct tm *t = time_store_tm();
    const char *ampm = panel_kit_format_clock(val, sizeof(val), t->tm_hour, t->tm_min);

    gh_stat_1x2(gctx, val, ampm, &ICON_CLOCK);
}

const ModuleDef mod_time_clock_def = {
    .label = "TIME",
    .sizes = SZ_1x2,
    .features = FEATURE_TIME,
    .body = time_clock_body
};
