/**
 * @file theme.h
 * @brief Theme to background-resource and editor text-colour mapping.
 *
 * @ingroup watchface-vscode
 */
#pragma once
#include <pebble.h>

/**
 * @addtogroup watchface-vscode
 * @{
 */

/**
 * @brief Maps the Theme setting (0 is Dark) to its baked background resource.
 *
 * @param theme The theme setting value.
 * @return The background resource ID.
 */
uint32_t bg_resource_for_theme(uint8_t theme);

/**
 * @brief The clock colour for a theme (VS Code's keyword blue, Terminal's phosphor green).
 *
 * @param theme The theme setting value.
 * @return The time text colour.
 */
GColor time_color_for_theme(uint8_t theme);

/**
 * @brief The day/date line colour for a theme (VS Code's string orange/red, Terminal green).
 *
 * @param theme The theme setting value.
 * @return The date text colour.
 */
GColor date_color_for_theme(uint8_t theme);

/**
 * @brief The stats colour for a theme, used for the battery percentage and the terminal temp.
 *
 * @param theme The theme setting value.
 * @return The stats text colour.
 */
GColor stats_color_for_theme(uint8_t theme);

/**
 * @brief The steps colour for a theme (VS Code's light-blue variable, Terminal green).
 *
 * @param theme The theme setting value.
 * @return The steps text colour.
 */
GColor steps_color_for_theme(uint8_t theme);

/**
 * @brief The heart-rate colour for a theme (a red bpm tone, green on Terminal, white on Mono).
 *
 * @param theme The theme setting value.
 * @return The heart-rate text colour.
 */
GColor hr_color_for_theme(uint8_t theme);

/**
 * @brief The colour of the text and glyphs on the status bar for a theme, matching its baked ones.
 *
 * @param theme The theme setting value.
 * @return The status bar's text colour.
 */
GColor status_color_for_theme(uint8_t theme);

/** @} */
