/**
 * @file grid_engine.h
 * @brief Gridlock's drawing engine. It gives every slot of the current layout its own clipped
 * layer so a module can only paint inside its own cell and never spills into the cells
 * next to it. The shared panel engine paints each one. The stores own the readings. When one changes, only the
 * cells that read it repaint.
 *
 * @ingroup gridlock_engine
 */
#pragma once
#include <pebble.h>

#include "contract/contract.h"  // the context the panels draw into, and the shared slot engine

/**
 * @addtogroup gridlock_engine
 * @{
 */

/**
 * @brief Builds the Gridlock grid as draw-slots on the shared engine: one slot per layout
 * cell, each painting its module's panel. Handed to engine_init as the EngineBuild callback,
 * so engine_init/deinit/rebuild/mark_dirty all come from the shared engine (ui/engine/engine.h).
 *
 * @param out The slot list to fill.
 * @param max The most slots it may write.
 * @param bounds The window's root bounds (unused: the layout works in absolute cell rects).
 * @return The number of slots written.
 */
uint8_t gridlock_build(EngineSlot *out, uint8_t max, GRect bounds);

/** @} */
