/**
 * @file dev.c
 * @brief The hooks the dev plugin's listed walks call, which only a dev build compiles. A panel
 * walk shows each panel on its own in the top cell, which is where the thumbnails tool crops the layout
 * builder's pictures from, and a layout walk shows each whole screen the config lists. panel-kit
 * defines dev_show_variant, which paints a panel for its mask shots.
 *
 * @ingroup watchface-sidereel
 */
#include "dev/dev.h"

#if DEV_MODE

#include <stdio.h>

#include "panel-kit/look/custom_colors.h"
#include "panel-kit/dev/mask_shot.h"
#include "panel-kit/engine/catalog.h"
#include "settings_schema.h"

void dev_show_panel(int panel, int size)
{
    // one block in the top cell above the pointer, one row high for a 1x2 and two for a 2x2. the
    // face reads no column or width, so both are written the way the layout builder writes them
    int height = size == MSIZE_2x2 ? 2 : 1;
    static char s_layout[24];

    snprintf(s_layout, sizeof(s_layout), "%d,0,0,2,%d", panel, height);
    sidereel_set_layout(s_layout);

    // the saved custom colours would carry their chrome into the picture, so the walk shows each
    // panel plain, the way the layout builder's pictures do
    panel_kit_set_custom_colors("0");
}

void dev_show_layout(const char *layout)
{
    panel_kit_dev_show_layout(layout, sidereel_set_layout);
}

#endif
