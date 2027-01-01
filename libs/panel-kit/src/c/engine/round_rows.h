/**
 * @file round_rows.h
 * @brief Where a face's rows sit on a round screen, and how far the ring reaches on any line of it.
 *
 * Plain C with no SDK in it, so the sums have host tests beside them. Everything is in screen
 * pixels on the 260 by 260 round display. The middle falls between pixels 129 and 130, so a reach
 * counts pixels out from there and is the same on both sides.
 *
 * Each face sets how big its ring is and where a panel's inner edge falls, in its own contract/ring.h. The
 * rows and everything drawn along the ring follow from those two.
 *
 * @ingroup lib-panel-kit
 */
#pragma once
#include <stdbool.h>
#include <stdint.h>

#include "contract/ring.h"

/**
 * @addtogroup lib-panel-kit
 * @{
 */

#define ROUND_MID 130       ///< the middle of the screen, both ways. the first pixel past it
#define ROUND_ROWS 5        ///< how many rows fill the ring
#define ROUND_GAP 4         ///< the gap between two rows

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
 * @brief The part of one line of a cell that is inside the ring, for a panel filling its own background.
 *
 * It runs from the ring's left edge to its right edge on that line, the same pixels the border's curve
 * starts and ends on, and is cut to the cell. Nothing past the ring is in it, so a fill never paints over
 * what lies outside.
 *
 * @param left The cell's left edge on the screen.
 * @param width The cell's width.
 * @param y The line on the screen.
 * @param from Filled with where the span starts, counted from the cell's left edge.
 * @return How wide the span is, or 0 when no part of the line is inside both the ring and the cell.
 */
int round_cell_span(int left, int width, int y, int *from);

/**
 * @brief Finds where a panel sits down the screen.
 *
 * The five rows fill the ring, the top and bottom ones taller than the rest. A reading in a top
 * corner then hangs lower, where the ring is wider. The middle row takes whatever the other four leave, so it
 * is shorter on a face with a smaller ring. A row left empty stays empty, so a panel is
 * always drawn for the spot it was placed in and the settings page can show it as it will look.
 *
 * @param row The panel's first row, from 0 at the top.
 * @param rows How many rows the panel covers.
 * @param height Filled with the panel's height.
 * @return The panel's first line.
 */
int round_row_top(int row, int rows, int *height);

/**
 * @brief Whether a panel's header runs along the ring rather than across the panel.
 *
 * Only a panel at the very top or bottom has enough of the ring for a label. The header goes where the
 * panel is too thin for a reading, which leaves the whole of its wide edge for one.
 *
 * @param row The panel's first row, from 0 at the top.
 * @param rows How many rows the panel covers.
 * @return True when the header follows the ring.
 */
bool round_header_curves(int row, int rows);

/**
 * @brief Whether a panel with a straight header wears it along its bottom edge.
 *
 * Headers face the bar that crosses the watch, such as the wide clock, so a panel above it has its header
 * underneath. With none they face the middle of the screen. Either way the strip lands on the panel's wider edge.
 *
 * @param row The panel's first row, from 0 at the top.
 * @param rows How many rows the panel covers.
 * @param bar_row The row the bar is on, or -1 when there is none.
 * @return True when the header goes at the bottom.
 */
bool round_header_below(int row, int rows, int bar_row);

/** @} */
