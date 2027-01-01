/**
 * @file catalog.c
 * @brief What both faces ask of their catalogue. Each one's own contract/catalog.c says which panels it carries.
 *
 * @ingroup panel_kit_engine
 */
#include "panel-kit/engine/catalog.h"

#include "panel-kit/draw/icons.h"
#include "panel-kit/draw/wx_icon.h"

static const ModuleDef s_empty_def = {.label = "EMPTY", .sizes = 0};

const ModuleDef *module_def(ModuleType type)
{
    const ModuleDef *def = type < MOD_TYPE_COUNT ? panel_kit_module_defs[module_row(type)] : NULL;
    return def ? def : &s_empty_def;
}

bool module_allows_size(ModuleType type, ModuleSize size)
{
    return size < MSIZE_COUNT && (module_def(type)->sizes & (1 << size)) != 0;
}

void modules_cleanup(void)
{
    // the current weather's picture is kept apart from the shared icon cache
    wx_icon_cleanup();
    icons_cleanup();
}
