/**
 * @file catalog.c
 * @brief What both faces ask of their catalogue. Each one's own engine/catalog.c says which panels it carries.
 *
 * @ingroup mosaic_engine
 */
#include "mosaic/engine/catalog.h"

#include "mosaic/draw/icons.h"
#include "mosaic/draw/wx_icon.h"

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
