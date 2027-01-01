/**
 * @file system_battery.h
 * @brief The battery panel, plus the drawing it shares with the other battery panels.
 * @ingroup panel_kit_mod_system
 */
#pragma once
#include "panel-kit/draw/icons.h" // IconSpec for the device glyph
#include "panel-kit/engine/catalog.h"
#include "ui/fonts.h"

/**
 * @addtogroup panel_kit_mod_system
 * @{
 */

/**
 * @brief Draws the battery panel. The charge percent sits next to a little gauge
 * made of segments.
 */
extern const ModuleDef mod_system_battery_def;

/**
 * @brief Draws a battery panel's body for any battery. At 1x2 the level sits on the left with a
 * five segment gauge beside it, and at 2x2 it sits over an OF 100% LEFT line and a ten segment gauge.
 *
 * With no reading it shows -- over an empty gauge, and the 2x2 line reads NO READING.
 *
 * @param gctx The grid context.
 * @param level The level from 0 to 100, or -1 for no reading.
 * @param device The watch or phone glyph, which a round watch's big panel shows by the number.
 */
void battery_body(GridCtx *gctx, int level, const IconSpec *device);

/**
 * @brief Draws a battery panel's body for a phone with nothing on it serving the battery, so it has no
 * level to show. At 1x2 it reads NO SOURCE across the row, and at 2x2 it keeps the dashes and the empty
 * gauge with NO SOURCE under the dashes. A round watch's corner only has room for OFF.
 *
 * @param gctx The grid context.
 */
void battery_body_no_source(GridCtx *gctx);

#define BATTERY_VALUE_H 30 ///< the height of the box a 1x2 battery number draws in, as the other 1x2 values use

/** @} */
