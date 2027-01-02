/**
 * @file paint.h
 * @brief The small shapes the reel styles and the hour pointers are built from.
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
 * @brief Fills a plain rectangle.
 *
 * @param ctx The graphics context.
 * @param color The colour.
 * @param left Its left edge.
 * @param top Its top edge.
 * @param width How wide it is.
 * @param height How tall it is.
 */
void paint_box(GContext *ctx, GColor color, int left, int top, int width, int height);

/**
 * @brief Fills a rectangle with rounded corners.
 *
 * @param ctx The graphics context.
 * @param color The colour.
 * @param area Where it goes.
 * @param radius How round the corners are.
 * @param corners Which corners are rounded.
 */
void paint_rounded(GContext *ctx, GColor color, GRect area, int radius, GCornerMask corners);

/**
 * @brief Fills a circle.
 *
 * @param ctx The graphics context.
 * @param color The colour.
 * @param x Its middle, across.
 * @param y Its middle, down.
 * @param radius Its radius.
 */
void paint_dot(GContext *ctx, GColor color, int x, int y, int radius);

/**
 * @brief Draws a one pixel line.
 *
 * @param ctx The graphics context.
 * @param color The colour.
 * @param from Where it starts.
 * @param to Where it ends.
 */
void paint_line(GContext *ctx, GColor color, GPoint from, GPoint to);

/**
 * @brief Fills a shape given by its corners.
 *
 * @param ctx The graphics context.
 * @param color The colour.
 * @param points The corners, in order round the shape.
 * @param count How many there are.
 */
void paint_shape(GContext *ctx, GColor color, GPoint *points, int count);

/**
 * @brief Draws four corner brackets round a box, each two pixels thick.
 *
 * @param ctx The graphics context.
 * @param color The colour.
 * @param area The box they sit on the corners of.
 * @param arm How long each side of a bracket is.
 */
void paint_brackets(GContext *ctx, GColor color, GRect area, int arm);

/**
 * @brief Fills an area with the staggered dots of a printed comic.
 *
 * @param ctx The graphics context.
 * @param color The dots' colour.
 * @param area Where they go.
 */
void paint_halftone(GContext *ctx, GColor color, GRect area);

/** @} */
