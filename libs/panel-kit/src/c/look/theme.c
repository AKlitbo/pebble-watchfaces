/**
 * @file theme.c
 * @brief The palette each theme starts from. It is white on black for all but MONO_INVERSE, and
 * the panel engine paints the VIBRANT and CUSTOM colours on top.
 * @ingroup lib-panel-kit
 */
#include "panel-kit/look/theme.h"

Palette palette_for_theme(uint8_t theme)
{
#if defined(PANEL_KIT_SIGNATURE)
    if (theme == THEME_SIGNATURE)
    {
        return panel_kit_signature_palette(0);
    }
#endif

    if (theme == THEME_MONO_INVERSE)
    {
        // the flip side. black on white with a darker grey for the dim caption line
        return (Palette){
            .accent = GColorBlack,
            .value = GColorBlack,
            .subtitle = GColorDarkGray,
            .icon = GColorBlack,
        };
    }

    // every other theme starts out mono. the colour comes from the panel overrides
    // that the engine only paints on under VIBRANT and CUSTOM
    return (Palette){
        .accent = GColorWhite,
        .value = GColorWhite,
        .subtitle = GColorLightGray,
        .icon = GColorWhite,
    };
}

GColor theme_background(uint8_t theme)
{
#if defined(PANEL_KIT_SIGNATURE)
    if (theme == THEME_SIGNATURE)
    {
        return panel_kit_signature_background();
    }
#endif

    return theme == THEME_MONO_INVERSE ? GColorWhite : GColorBlack;
}
