/**
 * @file theme.h
 * @brief The themes and the panel colours each one starts from.
 *
 * @ingroup lib-panel-kit
 */
#pragma once
#include <pebble.h>

/**
 * @addtogroup lib-panel-kit
 * @{
 */

/**
 * @brief The themes. The order is the number we save to settings so only ever
 * add to the end.
 *
 * MONO is white on black. MONO_INVERSE flips that to black on
 * white. VIBRANT starts from mono and lets each panel take its own colours from the
 * generated table. SIGNATURE takes the colours the face itself names, and only a face that defines
 * PANEL_KIT_SIGNATURE in its appinfo has it. The Look colours from the settings page go over any of them.
 */
typedef enum
{
    THEME_MONO = 0,
    THEME_VIBRANT,
    THEME_CUSTOM, ///< a layout carried over from Custom and drawn as MONO
    THEME_MONO_INVERSE,
#if defined(PANEL_KIT_SIGNATURE)
    THEME_SIGNATURE, ///< the face's own colours
#endif
    THEME_COUNT,
} PanelKitTheme;

/**
 * @brief The colours one theme paints with.
 */
typedef struct
{
    GColor accent;   ///< the panel chrome colour
    GColor value;    ///< the big number readout
    GColor subtitle; ///< the small line under a value (also the dim AM/PM label)
    GColor icon;     ///< the icon colour
} Palette;

#if defined(PANEL_KIT_SIGNATURE)
/**
 * @brief A panel's colours under SIGNATURE. The face answers this.
 *
 * @param features What the panel reads, its FEATURE_ bits, so a face can colour its weather panels apart
 *                 from its health ones. An empty cell passes 0.
 * @return The four colours.
 */
Palette panel_kit_signature_palette(uint32_t features);

/**
 * @brief The window background under SIGNATURE. The face answers this.
 *
 * @return The background colour.
 */
GColor panel_kit_signature_background(void);
#endif

/**
 * @brief The starting palette every theme builds on. The engine lays VIBRANT's table and then the
 * Look colours on top of this.
 *
 * @param theme The theme number from settings.
 * @return The starting palette.
 */
Palette palette_for_theme(uint8_t theme);

/**
 * @brief The window background colour for a theme.
 *
 * Every theme paints on black except MONO_INVERSE, which paints on white, and SIGNATURE, which asks the face.
 *
 * @param theme The theme number from settings.
 * @return The background colour.
 */
GColor theme_background(uint8_t theme);

/** @} */
