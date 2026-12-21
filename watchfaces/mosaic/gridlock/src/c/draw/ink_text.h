/**
 * @file ink_text.h
 * @brief Text placed by its own pixels, for the full width panels that stack several lines of it.
 *
 * A font's text box starts a few empty lines over its capitals. These calls take the line the capitals
 * start on, so a panel can add up real heights and gaps.
 *
 * @ingroup gridlock_draw
 */
#pragma once
#include "mosaic/draw/grid_helpers.h"

/**
 * @addtogroup gridlock_draw
 * @{
 */

/**
 * @brief How tall a font's capitals and digits are.
 *
 * @param font The font, one of Teko 18 to 54 or Share Tech Mono 12.
 * @return The height in pixels.
 */
int ink_height(FontId font);

/**
 * @brief Draws a text with its capitals starting on a line.
 *
 * @param gctx The grid context.
 * @param text The text.
 * @param font The font.
 * @param color Its colour.
 * @param x The left of its box.
 * @param top The first line its capitals touch.
 * @return The x just past it.
 */
int ink_text(GridCtx *gctx, const char *text, FontId font, GColor color, int x, int top);

/**
 * @brief How wide a number and the small unit after it are together.
 *
 * @param text The number.
 * @param font Its font.
 * @param unit The unit, or NULL for none.
 * @return The width in pixels.
 */
int ink_number_width(const char *text, FontId font, const char *unit);

/**
 * @brief Draws a number with a small unit standing on its bottom line.
 *
 * @param gctx The grid context.
 * @param text The number.
 * @param font Its font.
 * @param unit The unit, or NULL for none.
 * @param x The left of the number's box.
 * @param top The first line the number touches.
 * @return The x just past the unit.
 */
int ink_number(GridCtx *gctx, const char *text, FontId font, const char *unit, int x, int top);

/**
 * @brief The lines a panel has between its header and its far border.
 *
 * @param gctx The grid context.
 * @param from Filled with the first one.
 * @param to Filled with the line after the last.
 */
void ink_lines(const GridCtx *gctx, int *from, int *to);

/**
 * @brief The stretch of a run of lines a panel can fill, clear of its borders and the ring.
 *
 * @param gctx The grid context.
 * @param from The first line.
 * @param to The line after the last.
 * @param left Filled with the first pixel.
 * @param right Filled with the pixel after the last.
 */
void ink_span(const GridCtx *gctx, int from, int to, int *left, int *right);

/**
 * @brief Draws a dotted line across part of a panel, or down it. A panel with no border gets none.
 *
 * @param gctx The grid context.
 * @param from Where it starts.
 * @param to Where it ends, on the same line or in the same column.
 */
void ink_dotted(GridCtx *gctx, GPoint from, GPoint to);

/** @} */
