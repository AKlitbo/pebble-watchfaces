/**
 * @file clock_text.h
 * @brief Draws the clock digits on the reel and the pointer.
 *
 * @ingroup watchface-sidereel
 */
#pragma once
#include <pebble.h>

/**
 * @addtogroup watchface-sidereel
 * @{
 */

/**
 * @brief Draw a number in the clock font, centred in a box on its digits rather than on its line box.
 *
 * Centring on what graphics_draw_text hands back puts the digits high, because a font's line box
 * carries descender room they never use. This measures from their own height instead, so a row of
 * numbers sits where the eye expects it.
 *
 * @param ctx The graphics context.
 * @param text The digits to draw.
 * @param box The area to centre in.
 */
void side_draw_centred(GContext *ctx, const char *text, GRect box);

/** @} */
