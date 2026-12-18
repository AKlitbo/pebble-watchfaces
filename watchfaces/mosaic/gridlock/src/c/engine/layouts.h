/**
 * @file layouts.h
 * @brief The layout is a free grid the wearer fills with panels in four sizes. This turns the
 * placed blocks into per-cell slots with real pixel positions.
 *
 * @ingroup gridlock_engine
 */
#pragma once
#include <pebble.h>

#include "mosaic/engine/catalog.h"

/**
 * @addtogroup gridlock_engine
 * @{
 */

#define GRIDLOCK_ROWS 5 ///< how many rows the grid has

#define GRIDLOCK_MAX_CELLS (GRIDLOCK_ROWS * 2) ///< the most panels that fit, which is two half width ones in every row

/**
 * @brief One placed panel: which module and where it sits on the grid.
 *
 * The layout is a free grid, GRIDLOCK_ROWS rows tall by two half-width columns. A block picks
 * a top-left cell (row, col) and a size (w by h), so any edge-touching arrangement works and
 * nothing is locked to a fixed row shape. col is 0 (left) or 2 (right). w is 2 (half width)
 * or 4 (full width). h is 1 (short) or 2 (tall).
 */
typedef struct
{
    uint8_t module; ///< which module sits here (a ModuleType)
    uint8_t row;    ///< top-left grid row, 0 to GRIDLOCK_ROWS-1
    uint8_t col;    ///< 0 (left) or 2 (right)
    uint8_t w;      ///< 2 half width, 4 full width
    uint8_t h;      ///< 1 short, 2 tall
} GridlockBlock;

/**
 * @brief One worked-out cell. Where it sits, how it draws, and what it shows.
 */
typedef struct
{
    GRect      frame;  ///< where the cell sits in pixels
    ModuleSize msize;  ///< exact HxW footprint. used for size rules and pixel tweaks
    ModuleType module; ///< which module the cell shows
#if defined(PBL_ROUND)
    bool       header_below; ///< the header runs along the bottom edge, so it faces the clock
    bool       header_curves; ///< the header follows the ring, over the top or under the bottom of the watch
#endif
} ResolvedSlot;

/**
 * @brief Builds the list of worked-out cells from the placed blocks, one ResolvedSlot each.
 *
 * The rows in use are centred up and down. On a round watch each panel stays in the row it was
 * placed in. A block whose module does not come in its size is dropped.
 *
 * @param out The array to fill in.
 * @param max How many cells out can hold.
 * @return How many cells got written.
 */
uint8_t layouts_build(ResolvedSlot *out, uint8_t max);

/** @} */
