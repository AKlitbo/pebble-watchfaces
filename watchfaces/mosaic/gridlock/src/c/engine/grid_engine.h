/**
 * @file grid_engine.h
 * @brief The drawing engine. It gives every slot of the current layout its own clipped
 * layer so a module can only paint inside its own cell and never spills into the cells
 * next to it. Each layer paints the usual panel (border, header, value, subtitle, icon)
 * or hands the whole frame to the module when it sets a draw override. The hubs own the
 * readings. When a reading changes the engine just repaints.
 *
 * @ingroup gridlock_engine
 */
#pragma once
#include <pebble.h>

/**
 * @addtogroup gridlock_engine
 * @{
 */

#include "mosaic/engine/catalog.h"
#include "draw/fonts.h"   // the face's size-named font slots (FONT_TEKO_26, ...) for every module
#include "ui/engine/engine.h"  // the shared slot engine this grid sits on (EngineSlot/EngineBuild)

// shared content inset: how far panel text/icons sit in from the tile's left and right
// edges. one global knob so every standard panel keeps the same margins
#define PANEL_PAD 4

/**
 * @brief The bundle of stuff handed to a module when it draws. It carries the graphics
 * context, the worked-out rects (the whole cell and the body), the footprint size, and
 * the current theme colours.
 */
typedef struct GridCtx {
    GContext *ctx;
    GRect bounds;          ///< The whole area of the cell
    GRect body;            ///< The area under the header where modules draw
    ModuleSize size;       ///< The exact HxW footprint
    GColor color_value;    ///< The big readout colour
    GColor color_subtitle; ///< The caption line colour
    GColor color_accent;   ///< The header block and border colour
    GColor color_icon;     ///< Icon colour. White for mono, its own colour for vibrant
    GColor color_label;    ///< Header label text. Flips black or white to stay readable on the accent block
    bool   borderless;     ///< True when the outer border is skipped, so edge insets drop the border pixel
    bool   headerless;     ///< True when the header strip is dropped, so the module owns the taller tile
#if defined(PBL_ROUND)
    GPoint screen;         ///< Where the cell starts on the screen, for asking how far the ring reaches
    bool   spine_right;    ///< True in the left column, where a reading sits against the middle on its right
    bool   narrow;         ///< True where the ring leaves less width than the panel has on a square watch
    bool   flat_below;     ///< True where readings hang from the cell's bottom edge, which is its wide one above the middle
    bool   level;          ///< True in the middle of the watch, where a panel's top and bottom are about as wide
    uint8_t rim;           ///< How much of the ring's edge a curved header takes, or 0 without one
    uint8_t slot;          ///< Which of the layout's cells this is
    bool   rim_bar;        ///< True once a bar rides the ring in this panel, which an icon keeps a pixel more from
    uint8_t unit_at;       ///< Where a reading's unit goes when a panel wants it somewhere of its own, as a UnitAt
#endif
} GridCtx;

#if defined(PBL_ROUND)
/** @brief Where a small panel's unit goes against its number. */
typedef enum
{
    UNIT_AUTO, ///< on the ring's side of a small panel's number, and after a bigger one's
    UNIT_OUT,  ///< on the ring's side of the number at any size, so the number always ends by the middle of the watch
    UNIT_PAST, ///< in a corner, on its own line past the number toward the ring, which leaves the number the whole width
} UnitAt;
#endif

// pixel-exact content pinned to an edge (icons, gauges) sits one pixel further in than
// PANEL_PAD so it clears the border and lands the same visible gap the text gets (text
// carries its own font left-bearing). border-independent on purpose: toggling the border
// off must not shift the content, so borderless panels keep the same inset
#define EDGE_PAD(gctx) (PANEL_PAD + 1)

#if defined(PBL_ROUND)
#define RING_CLEAR 2 ///< what grid_span keeps between the ring's border and anything inside it
#endif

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

#if defined(PBL_ROUND)
/**
 * @brief The stretch of a cell the ring leaves on a run of its lines, with a little room kept clear
 * of the border.
 *
 * @param gctx The grid context.
 * @param y0 The first line, in the cell's own coordinates.
 * @param y1 The line after the last.
 * @param left Filled with the first pixel to draw on.
 * @param right Filled with the pixel after the last.
 */
void grid_span(const GridCtx *gctx, int y0, int y1, int *left, int *right);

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
    uint8_t from; ///< Where it starts
    uint8_t to;   ///< Where it ends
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
 */
void grid_rim_track(GridCtx *gctx, int pct, GColor dim, GColor dot);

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

/**
 * @brief Which readings are alike enough to draw at one size when their panels sit side by side.
 */
typedef enum {
    SHARE_NONE,
    SHARE_BIG,       ///< a big panel's number
    SHARE_SMALL,     ///< a small panel's reading
    SHARE_SMALL_BAR, ///< a small panel's reading with a bar, which has less room
} ShareKind;

/**
 * @brief Matches a reading's size to the one in the panel beside it, so two that come out nearly the same
 * size don't look like a mistake. The larger one comes down, and two far apart keep their own sizes.
 *
 * Each panel only knows what the other wanted the last time it drew, so a change asks for one more repaint.
 * A panel records its size once a draw. Asking more than once with different sizes would read as a change
 * every time and repaint for ever, so any earlier question only looks.
 *
 * @param gctx The grid context.
 * @param kind What sort of reading it is.
 * @param size The Teko size it would draw at on its own.
 * @param record False to only look, which leaves what the panel recorded alone.
 * @return The Teko size to draw at.
 */
int grid_share_size(const GridCtx *gctx, ShareKind kind, int size, bool record);
#endif

/**
 * @brief Sets a context's value, caption, accent, icon, and label colours to a panel's, as the
 * current theme paints that panel.
 *
 * The engine paints every cell's colours through it. A panel that shows two readings in one tile
 * calls it again on a copy to draw one half in the other reading's own colours, such as the phone's
 * half of the paired battery panel. The header and border are already painted by then, so they
 * keep the tile's own colours.
 *
 * @param gctx The context to set. A copy works, so the caller keeps the original for its own half.
 * @param module The panel whose colours to take. A grouped panel resolves to its group's colours.
 */
void grid_ctx_use_colors_of(GridCtx *gctx, ModuleType module);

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

/**
 * @brief Frees the engine's cached checker bitmaps (the header dither). Call from the face's
 * deinit for symmetric cleanup. The OS reclaims them on unload regardless.
 */
void gridlock_engine_cleanup(void);

/** @} */
