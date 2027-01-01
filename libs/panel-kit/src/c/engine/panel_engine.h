/**
 * @file panel_engine.h
 * @brief Draws one panel: its border, its header, and the module's own body inside them. Every panel-kit face
 * lays out its own cells and hands each one here.
 *
 * On a round screen a cell is the box around its slice of the ring. The slice's border and header follow the
 * curve, and the module gets a body that fits inside it. A face says how big its ring is in its contract/ring.h.
 *
 * The face answers the two questions at the foot of this file. The themes are in panel-kit/look/theme.h.
 *
 * @ingroup lib-panel-kit
 */
#pragma once
#include <pebble.h>

#include "panel-kit/engine/catalog.h"

/**
 * @addtogroup lib-panel-kit
 * @{
 */

#define HEADER_H 14 ///< header strip height

#define PANEL_SLOTS_MAX 10 ///< the most panels a layout holds, which is two half width ones in every row

/**
 * @brief One panel where it is drawn: which module, how big, and where.
 */
typedef struct
{
    GRect      frame;  ///< where the cell sits on the screen
    ModuleSize msize;  ///< exact HxW footprint. used for size rules and pixel tweaks
    ModuleType module; ///< which module the cell shows
#if defined(PBL_ROUND)
    bool       header_below; ///< the header runs along the bottom edge, so it faces the bar across the watch
    bool       header_curves; ///< the header follows the ring, over the top or under the bottom of the watch
#endif
} PanelSlot;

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
    ModuleType module;     ///< which module the cell shows, for a panel that draws one of several ids
    GColor color_value;    ///< the big readout colour
    GColor color_subtitle; ///< the caption line colour
    GColor color_accent;   ///< the header block and border colour
    GColor color_icon;     ///< icon colour. white for mono, its own colour for vibrant
    GColor color_label;    ///< header label text. flips black or white to stay readable on the accent block
    bool   borderless;     ///< true when the outer border is skipped, so edge insets drop the border pixel
    bool   headerless;     ///< true when the header strip is dropped, so the module owns the taller tile
#if defined(PBL_ROUND)
    GPoint screen;         ///< where the cell starts on the screen, for asking how far the ring reaches
    bool   spine_right;    ///< true in the left column, where a reading sits against the middle on its right
    bool   narrow;         ///< true where the ring leaves less width than the panel has on a square watch
    /// true where readings hang from the cell's bottom edge, which is its wide one above the middle
    bool   flat_below;
    bool   level;          ///< true in the middle of the watch, where a panel's top and bottom are about as wide
    uint8_t rim;           ///< how much of the ring's edge a curved header takes, or 0 without one
    uint8_t slot;          ///< which of the layout's cells this is
    bool   rim_bar;        ///< true once a bar rides the ring in this panel, which an icon keeps a pixel more from
    uint8_t unit_at;       ///< where a reading's unit goes when a panel wants it somewhere of its own, as a UnitAt
#endif
} GridCtx;

#if defined(PBL_ROUND)
/** @brief Where a small panel's unit goes against its number. */
typedef enum
{
    UNIT_AUTO, ///< on the ring's side of a small panel's number, and after a bigger one's
    UNIT_OUT,  ///< on the ring's side of the number at any size, so the number always ends by the middle of the watch
    /// in a corner, on its own line past the number toward the ring, which leaves the number the whole width
    UNIT_PAST,
} UnitAt;
#endif

/// pixel-exact content pinned to an edge (icons, gauges) sits one pixel further in than
/// PANEL_PAD so it clears the border and lands the same visible gap the text gets (text
/// carries its own font left-bearing). it ignores whether the border is on, so borderless
/// panels keep the same inset and toggling the border never shifts the content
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

// the bars, strips, marks, and words that ride the ring inside a header
#include "panel-kit/engine/rim.h"

/**
 * @brief Which readings are alike enough to draw at one size when their panels sit side by side.
 */
typedef enum
{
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
 * current theme and the Look colours paint that panel.
 *
 * panel_draw paints every cell's colours through it. A panel that shows two readings in one tile
 * calls it again on a copy to draw one half in the other reading's own colours, such as the phone's
 * half of the paired battery panel. The header and border are already painted by then, so they
 * keep the tile's own colours.
 *
 * @param gctx The context to set. A copy works, so the caller keeps the original for its own half.
 * @param module The panel whose colours to take. Its Look colours are its own, and under VIBRANT a
 *               grouped panel takes its group's table colours.
 */
void grid_ctx_use_colors_of(GridCtx *gctx, ModuleType module);

/**
 * @brief Fills a rect with the 50% checker the headers are screened with, for a face's own chrome to match.
 *
 * @param ctx The graphics context.
 * @param area The rect to fill, in the layer's own coordinates.
 * @param color The pixel colour.
 */
void panel_checker(GContext *ctx, GRect area, GColor color);

/**
 * @brief Gets ready to draw a layout: the theme, the header font, and the corner style are the same for every
 * panel, so they are read once here. Call it from the face's engine build, so a settings change reads them again.
 *
 * @param slots The layout's panels, held by the face for as long as they are drawn. A panel finds the ones beside
 * it here.
 */
void panel_engine_begin(const PanelSlot *slots);

/**
 * @brief Draws a panel. It has the shared slot engine's draw callback shape, so a face names it on each cell.
 *
 * @param ctx The graphics context.
 * @param bounds The cell in its own layer.
 * @param data The cell's PanelSlot, in the list panel_engine_begin was given.
 */
void panel_draw(GContext *ctx, GRect bounds, const void *data);

/**
 * @brief What the panel being drawn sits on, for a body that paints in the colour under it or picks an ink
 * that reads on it.
 *
 * It is the panel's own background when it has one and the theme's otherwise. A part drawn inside a panel
 * sits on that panel's background too. Outside a panel's draw it holds the last panel's, so the face's own
 * chrome reads theme_background instead.
 *
 * @return The background colour.
 */
GColor panel_background(void);

/** @brief Frees the pictures the headers are drawn from. Call it from the face's deinit. */
void panel_engine_cleanup(void);

// --- the custom colours, from panel-kit/look/custom_colors.c ---

/**
 * @brief The Look colours chosen for a module on the settings page. A ~6 or ~7 string's apply in every theme,
 * and an older one's only under THEME_CUSTOM, as panel_kit_custom_everywhere says.
 *
 * The caption follows the accent unless the user gave it a colour of its own. A panel in a group reads its
 * head's colours when the saved string is older than ~6, and its own otherwise.
 *
 * @param module The module type (a ModuleType value).
 * @return The module's colours, with GColorClear for a channel the user never picked, which keeps the theme's.
 */
ModuleColors panel_kit_custom_color(uint8_t module);

/**
 * @brief The Look background chosen for a module on the settings page, which fills its box. Only a ~7 string
 * carries one, and it follows the same theme rule as panel_kit_custom_color.
 *
 * @param module The module type (a ModuleType value).
 * @return The background, or GColorClear when the user never picked one or the id is past the catalogue, which
 *         keeps the theme's.
 */
GColor panel_kit_custom_background(uint8_t module);

/**
 * @brief Whether the user turned a panel's header off at one size.
 *
 * @param module The module type.
 * @param size The placement size.
 * @return True to draw it without a header.
 */
bool panel_kit_headerless(uint8_t module, ModuleSize size);

/**
 * @brief Whether the user turned a panel's border off at one size.
 *
 * @param module The module type.
 * @param size The placement size.
 * @return True to draw it without a border.
 */
bool panel_kit_borderless(uint8_t module, ModuleSize size);

// --- what each face answers ---

/** @brief The user's Header Font pick. @return An index into the header font table. */
uint8_t panel_kit_header_font(void);

/** @brief The user's Panel Style pick. @return An index into the panel style table. */
uint8_t panel_kit_panel_style(void);

/** @} */
