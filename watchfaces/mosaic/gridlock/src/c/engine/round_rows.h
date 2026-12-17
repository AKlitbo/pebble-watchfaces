/**
 * @file round_rows.h
 * @brief Where Gridlock's rows sit on a round screen, and how far the ring reaches on any line of it.
 *
 * Plain C with no SDK in it, so the sums have host tests beside them. Everything is in screen
 * pixels on the 260 by 260 round display. The middle falls between pixels 129 and 130, so a reach
 * counts pixels out from there and is the same on both sides.
 *
 * @ingroup gridlock_engine
 */
#pragma once
#include <stdbool.h>
#include <stdint.h>

/**
 * @addtogroup gridlock_engine
 * @{
 */

#define ROUND_MID 130       ///< The middle of the screen, both ways. The first pixel past it
#define ROUND_RING 127      ///< The ring's radius, which leaves 3px of black outside it
#define ROUND_ROWS 5        ///< How many rows fill the ring
#define ROUND_GAP 4         ///< The gap between two rows, and between the two columns

/**
 * @brief How many pixels the ring covers on each side of the middle, on one line of the screen.
 *
 * @param y The line, from 0 at the top.
 * @return The reach in pixels, or 0 above and below the ring.
 */
int round_reach(int y);

/**
 * @brief The same for a circle of any size around the middle, such as the inside edge of a header.
 *
 * @param radius The circle's radius.
 * @param y The line.
 * @return The reach in pixels, or 0 above and below the circle.
 */
int round_reach_at(int radius, int y);

/**
 * @brief The narrowest reach over a run of lines, which is what fits on all of them.
 *
 * The ring only narrows away from the middle, so the two ends of the run settle it.
 *
 * @param y0 The first line.
 * @param y1 The line after the last.
 * @return The smaller of the two ends' reaches.
 */
int round_reach_over(int y0, int y1);

/**
 * @brief Finds where a panel sits down the screen.
 *
 * All five rows fill the ring, the top and bottom ones taller than the rest. A reading in a top
 * corner then hangs lower, where the ring is wider. A layout using fewer rows gets even ones in the
 * middle of the screen, clear of the narrow ends.
 *
 * @param used How many rows the layout uses, counting any gap between them.
 * @param row The panel's first row, counted from the first one used.
 * @param rows How many rows the panel covers.
 * @param height Filled with the panel's height.
 * @return The panel's first line.
 */
int round_row_top(int used, int row, int rows, int *height);

/**
 * @brief Whether a panel's header runs along the ring rather than across the panel.
 *
 * Only a panel at the very top or bottom has enough of the ring for a label. The header goes where the
 * panel is too thin for a reading, which leaves the whole of its wide edge for one.
 *
 * @param used How many rows the layout uses.
 * @param row The panel's first row, counted from the first one used.
 * @param rows How many rows the panel covers.
 * @return True when the header follows the ring.
 */
bool round_header_curves(int used, int row, int rows);

/**
 * @brief Whether a panel with a straight header wears it along its bottom edge.
 *
 * Headers face the wide clock, so a panel above it has its header underneath. With no wide clock
 * they face the middle of the screen. Either way the strip lands on the panel's wider edge.
 *
 * @param used How many rows the layout uses.
 * @param row The panel's first row, counted from the first one used.
 * @param rows How many rows the panel covers.
 * @param clock_row The wide clock's row, or -1 when the layout has none.
 * @return True when the header goes at the bottom.
 */
bool round_header_below(int used, int row, int rows, int clock_row);

/** @} */
