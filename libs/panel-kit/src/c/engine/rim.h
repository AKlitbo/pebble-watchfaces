/**
 * @file rim.h
 * @brief What rides the ring inside a round panel's header: bars, strips, marks, a track with a dot, and a word.
 * panel_engine.h includes it, so a panel body gets these with the rest of the engine.
 *
 * Each one takes its piece of the ring and grows the context's rim by it, so whatever is drawn after keeps inside.
 *
 * @ingroup lib-panel-kit
 */
#pragma once
#include "panel-kit/engine/panel_engine.h"

#if defined(PBL_ROUND)

/**
 * @addtogroup lib-panel-kit
 * @{
 */

/**
 * @brief Draws a bar that rides the ring in a panel at the top or bottom of the watch, inside its header or
 * on the ring itself when the header is off. It fills from left to right.
 *
 * Draw it before anything else in the body, since the panel's readings then keep inside it.
 *
 * @param gctx The grid context. Its rim grows by what the bar takes.
 * @param pct How full it is, from 0 to 100.
 * @param segments How many cells it is cut into, or 0 for one unbroken bar.
 */
void grid_rim_bar(GridCtx *gctx, int pct, int segments);

/** @brief The shaded piece of one cell of a strip, in sixtieths of it from its left. None when they match. */
typedef struct
{
    uint8_t from; ///< where it starts
    uint8_t to;   ///< where it ends
} RimSpan;

/**
 * @brief Draws a strip of cells that rides the ring as grid_rim_bar does, each outlined in the caption colour
 * with its own piece shaded.
 *
 * @param gctx The grid context. Its rim grows by what the strip takes.
 * @param spans The shaded piece of each cell, from the left.
 * @param cells How many cells there are.
 */
void grid_rim_strip(GridCtx *gctx, const RimSpan *spans, int cells);

/**
 * @brief Draws two bars end to end along the ring, each filling from its own left, for a panel with two levels.
 *
 * @param gctx The grid context, whose accent the left one wears. Its rim grows by what the bars take.
 * @param other The context whose accent the right one wears.
 * @param pct How full the left one is, from 0 to 100.
 * @param other_pct How full the right one is.
 */
void grid_rim_pair(GridCtx *gctx, const GridCtx *other, int pct, int other_pct);

/**
 * @brief Finds evenly spaced points along the ring in a corner of the watch, for a row of marks that rides it
 * the way a bar does. The rim grows by what the marks take, so a reading drawn after keeps inside them.
 *
 * @param gctx The grid context.
 * @param points Filled with the middle of each mark, from the left.
 * @param count How many there are, at least two.
 * @param radius How far a mark reaches from its middle.
 */
void grid_rim_points(GridCtx *gctx, GPoint *points, int count, int radius);

/**
 * @brief Draws a thin line along the ring at the top or bottom of the watch with a dot part way round it, from
 * the left. The line is bright up to the dot and dim past it. The rim grows by what they take.
 *
 * @param gctx The grid context.
 * @param pct How far round the dot is, from 0 to 100, or -1 for a dim line with no dot.
 * @param dim The colour past the dot.
 * @param dot The dot's colour.
 * @param mark The radius of what the panel draws over the dot, so the line's ends leave room for it, or 0 when
 * it draws nothing there.
 * @return The middle of the dot.
 */
GPoint grid_rim_track(GridCtx *gctx, int pct, GColor dim, GColor dot, int mark);

/**
 * @brief Draws a word along the ring, inside the header, in a full width panel at the top or bottom of the
 * watch. Only one a panel, since its picture is kept for the next repaint.
 *
 * @param gctx The grid context.
 * @param text What it says, in capitals.
 * @param along How far round from the middle of the watch its middle goes, in pixels. Below zero is left.
 * @param lead Room kept before it for a mark, which counts as part of the word.
 * @param ink Its colour.
 * @return Where the mark starts, in the same pixels.
 */
int grid_rim_word(GridCtx *gctx, const char *text, int along, int lead, GColor ink);

/**
 * @brief Draws blocks standing along the same line as grid_rim_word, each turned to face the way a letter there
 * would.
 *
 * @param gctx The grid context.
 * @param blocks The blocks, with x along the line from the start and y up from the letters' feet.
 * @param count How many there are.
 * @param along Where the first one's x of 0 is, as grid_rim_word counts it.
 * @param ink Their colour.
 */
void grid_rim_blocks(GridCtx *gctx, const GRect *blocks, int count, int along, GColor ink);

/** @} */

#endif
