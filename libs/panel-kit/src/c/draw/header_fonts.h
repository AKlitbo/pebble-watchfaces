/**
 * @file header_fonts.h
 * @brief The user-selectable header fonts. One table maps the Header Font setting to the font
 * resource plus the pixel nudge that seats it in the 14px header strip. The chosen resource
 * is loaded here under FONT_HEADER, and the panel engine reads the nudge.
 *
 * @ingroup panel_kit_draw
 */
#pragma once
#include <pebble.h>

/**
 * @addtogroup panel_kit_draw
 * @{
 */

/// how many header fonts the picker offers. feeds the settings enum_count and the Clay select
#define HEADER_FONT_COUNT 8

/**
 * @brief One header font: the resource to load and the nudge that seats it in the header strip.
 */
typedef struct
{
    uint32_t resource; ///< the FONT_* resource id
    int8_t   dx;       ///< header label nudge right, to line the font up in the block
    int8_t   dy;       ///< header label nudge down, to seat the font in the 14px strip
    int8_t   t_dx;     ///< extra nudge right for a label that starts with T, which reads as pushed in otherwise
#if defined(PBL_ROUND)
    uint32_t letters;  ///< the font's packed outlines, for a header that follows the ring
    uint8_t  curved;   ///< the size it is drawn at there
#endif
} HeaderFontSpec;

/**
 * @brief Looks up a header font by its setting value.
 *
 * @param choice The Header Font setting value. Out of range falls back to the default (0).
 * @return The chosen font's spec.
 */
const HeaderFontSpec *header_font_spec(uint8_t choice);

/**
 * @brief How far right to nudge one header label in a header font.
 *
 * A T leaves open space under its bar, so in some fonts it reads as pushed in from the edge
 * where a straight-sided letter does not. Those fonts pull a leading T back with t_dx.
 *
 * @param spec The header font.
 * @param label The label as it will be drawn.
 * @return The nudge in pixels, the font's dx plus t_dx for a label that starts with T.
 */
int header_label_dx(const HeaderFontSpec *spec, const char *label);

/**
 * @brief Loads the user's Header Font pick under FONT_HEADER and frees the one it replaces.
 *
 * Cheap to call on any settings push, since it only loads when the pick changed. The face's
 * fonts_unload_all frees the last one.
 */
void panel_kit_apply_header_font(void);

/** @} */
