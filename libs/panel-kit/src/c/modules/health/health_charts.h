/**
 * @file health_charts.h
 * @brief What the heart rate and the HRV panels both draw: an hour of beats as a line, and a day as a bar an hour
 * with its figures over it.
 * @ingroup panel_kit_mod_health
 */
#pragma once
#include "engine/grid_engine.h"

/**
 * @addtogroup panel_kit_mod_health
 * @{
 */

#define HEALTH_LINE_MINUTES 60 ///< how many readings the line covers, one a minute
#define HEALTH_DAY_HOURS 24    ///< how many bars a day has, from midnight

/**
 * @brief Draws the last hour of heart rate as a line across area. A minute with no reading breaks the line, and a
 * lone reading with gaps either side still gets a dot.
 *
 * @param gctx The grid context.
 * @param area Where the line goes.
 * @param history The last hour, a reading a minute, with 0 for none.
 * @param floor The reading the bottom of the area stands for. One outside the two is pinned to an edge.
 * @param top The reading the top of it stands for.
 * @param width How thick the line is.
 */
void health_draw_line(GridCtx *gctx, GRect area, const uint8_t history[HEALTH_LINE_MINUTES], int floor, int top, int width);

/**
 * @brief Lays out a panel that shows today by the hour. The 1x4 is the bars alone. The 2x4 puts four figures
 * across the top, so BPM Today and HRV Today read as a pair.
 *
 * @param gctx The grid context.
 * @param values The day's low, average, and high, and the latest reading, with -1 drawn as a dash.
 * @return Where the bars go.
 */
GRect health_day_area(GridCtx *gctx, const int values[4]);

/**
 * @brief Draws today's hours as bars on a baseline, midnight on the left. The hour now is in the icon colour, so it
 * stands out while it fills.
 *
 * @param gctx The grid context.
 * @param area Where the bars go, as health_day_area gives it.
 * @param heights How tall each hour's bar is in pixels, with 0 for an hour with no reading.
 */
void health_day_bars(GridCtx *gctx, GRect area, const int heights[HEALTH_DAY_HOURS]);

/**
 * @brief Writes a day's total with its thousands grouped, or -- before the first reading.
 *
 * @param out Where the text goes.
 * @param n The size of out.
 * @param total The total, or a negative number for no reading.
 */
void health_fmt_total(char *out, size_t n, int total);

/** @} */
