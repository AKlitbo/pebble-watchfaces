/**
 * @file system_connection.c
 * @brief The Bluetooth panel, which reads LINKED or OFFLINE.
 * @ingroup gridlock_mod_system
 */
#include "engine/grid_engine.h"
#include "system_connection.h"
#include "mosaic/draw/grid_helpers.h"
#include "io/stores/system_store.h"

// TODO: re-tune for the taller body when gctx->headerless
static void system_connection_body(GridCtx *gctx)
{
    if (gctx->size != MSIZE_1x2)
    {
        return;
    }

    bool linked = system_store_bluetooth();

    // the icon carries the state too: a plain bluetooth glyph when linked, the
    // slashed one when the phone is away
    const IconSpec *icon = linked ? &ICON_BLUETOOTH : &ICON_BLUETOOTH_SLASH;

#if defined(PBL_ROUND)
    // the word says it, so a round watch leaves the glyph to the clock
    icon = NULL;
#endif

    gh_stat_1x2(gctx, linked ? "LINKED" : "OFFLINE", NULL, FONT_TEKO_26, icon);
}

const ModuleDef mod_system_connection_def = {
    .label = "BLUETOOTH",
    .sizes = SZ_1x2,
    .features = FEATURE_SYSTEM,
    .body = system_connection_body
};
