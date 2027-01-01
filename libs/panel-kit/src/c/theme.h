/**
 * @file theme.h
 * @brief The four themes and the panel colours each one starts from.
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
 * @brief The four themes. The order is the number we save to settings so only ever
 * add to the end.
 *
 * MONO is white on black. MONO_INVERSE flips that to black on
 * white. VIBRANT starts from mono and lets each panel take its own colours from the
 * generated table. The Look colours from the settings page go over any of them.
 */
typedef enum
{
    THEME_MONO = 0,
    THEME_VIBRANT,
    THEME_CUSTOM, ///< a layout carried over from Custom and drawn as MONO
    THEME_MONO_INVERSE,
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
 * Every theme paints on black except MONO_INVERSE which paints on white.
 *
 * @param theme The theme number from settings.
 * @return The background colour.
 */
GColor theme_background(uint8_t theme);

/** @} */
