/**
 * @file grid_engine.h
 * @brief The context a panel body draws into.
 *
 * It holds every field the shared module bodies touch on a square watch, under the same names as
 * gridlock's, so one body builds for both faces.
 *
 * @ingroup watchface-sidereel
 */
#pragma once
#include <pebble.h>

/**
 * @addtogroup watchface-sidereel
 * @{
 */

#include "mosaic/engine/catalog.h"
#include "draw/fonts.h"   // the face's size-named font slots (FONT_TEKO_26, ...) for every module
#include "ui/engine/engine.h"  // the shared slot engine this sits on (EngineSlot/EngineBuild)

/// shared content inset: how far panel text/icons sit in from the tile's left and right
/// edges. one global knob so every standard panel keeps the same margins
#define PANEL_PAD 4

/**
 * @brief The bundle of stuff handed to a module when it draws. It carries the graphics
 * context, the worked-out rects (the whole cell and the body), the footprint size, and
 * the current theme colours.
 */
typedef struct GridCtx
{
    GContext *ctx;
    GRect bounds;          ///< the whole area of the cell
    GRect body;            ///< the area under the header where modules draw
    ModuleSize size;       ///< the exact HxW footprint
    GColor color_value;    ///< the big readout colour
    GColor color_subtitle; ///< the caption line colour
    GColor color_accent;   ///< the header block and border colour
    GColor color_icon;     ///< icon colour
    GColor color_label;    ///< header label text. flips black or white to stay readable on the accent block
    bool   borderless;     ///< true when the outer border is skipped, so edge insets drop the border pixel
    bool   headerless;     ///< true when the header strip is dropped, so the module owns the taller tile
} GridCtx;

/// pixel-exact content pinned to an edge (icons, gauges) sits one pixel further in than
/// PANEL_PAD so it clears the border and lands the same visible gap the text gets (text
/// carries its own font left-bearing). it ignores whether the border is on, so borderless
/// panels keep the same inset and toggling the border never shifts the content
#define EDGE_PAD(gctx) (PANEL_PAD + 1)

/**
 * @brief Works out where to put a box inside the cell's body.
 *
 * @param gctx The grid context. It carries the body size.
 * @param size How big the thing you want to place is.
 * @param anchor Which corner or edge to line it up with (e.g. GAlignBottomRight, GAlignCenter).
 * @param dx Nudge left or right. Positive goes right and negative goes left.
 * @param dy Nudge up or down. Positive goes down and negative goes up.
 * @return The box position it landed on.
 */
GRect grid_anchor(GridCtx *gctx, GSize size, GAlign anchor, int dx, int dy);

/**
 * @brief Sets a context's value, caption, accent, icon, and label colours to a panel's, as the
 * current theme paints that panel.
 *
 * The panel chrome paints every cell's colours through it. A panel that shows two readings in one
 * tile calls it again on a copy to draw one half in the other reading's own colours, such as the
 * phone's half of the paired battery panel. The header and border are already painted by then, so
 * they keep the tile's own colours.
 *
 * @param gctx The context to set. A copy works, so the caller keeps the original for its own half.
 * @param module The panel whose colours to take. A grouped panel resolves to its group's colours.
 */
void grid_ctx_use_colors_of(GridCtx *gctx, ModuleType module);

/** @} */
