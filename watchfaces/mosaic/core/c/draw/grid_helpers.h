/**
 * @file grid_helpers.h
 * @brief Handy building blocks for drawing the inside of a panel. The idea is that a
 * panel works out its text and numbers first and then calls these to put it on screen.
 * The shared 1x2 panel (value on the left, icon on the right) and 2x2 panel (value up
 * top, two caption lines, a corner icon, and a progress bar) live here so every stat
 * panel shares one copy.
 *
 * The little offsets in here hold the exact pixel placement each panel draws with. The
 * font top padding fix comes from metrics.h (metric_baseline). The bigger nudges (like
 * the 2x2 top value) are written out and explained.
 *
 * How things get placed: text starts 5px in from the left. The 1x2 icon sits 5px in
 * from the right, pinned to the bottom corner under a header and level with the value
 * without one. The 2x2 stat icon is a 5px corner piece. Each icon's own empty space is
 * trimmed off, so the callers just say which icon they want and pass no offsets. A round
 * watch places both by the ring instead.
 *
 * @ingroup mosaic_draw
 */
#pragma once
#include <pebble.h>
#include "engine/grid_engine.h"
#include "mosaic/draw/icons.h"
#include "ui/fonts.h"

/**
 * @addtogroup mosaic_draw
 * @{
 */

// --- primitives ---

/// Gothic 14, the system font captions draw in. it has no slot of its own, so it takes the number past the last one
#define FONT_GOTHIC_14 FONT_COUNT

/**
 * @brief Draws a small crescent moon, for a panel that shows how far through the night it is.
 *
 * @param gctx The grid context.
 * @param centre Its middle.
 * @param radius Its radius.
 */
void gh_moon(GridCtx *gctx, GPoint centre, int radius);

/**
 * @brief How wide a text draws on one line.
 *
 * @param text The text.
 * @param font The font it draws in, a slot or FONT_GOTHIC_14.
 * @return The width in pixels.
 */
int gh_text_w(const char *text, FontId font);

/**
 * @brief Draws a text in a box that has the room for it, such as a reading.
 *
 * @param gctx The grid context.
 * @param text The text.
 * @param font Its font, a slot or FONT_GOTHIC_14.
 * @param color Its colour.
 * @param box The box it goes in.
 * @param align Which side of the box it keeps to.
 */
void gh_text(GridCtx *gctx, const char *text, FontId font, GColor color, GRect box, GTextAlignment align);

/**
 * @brief Draws a text that may be too long for its box, such as an event's title, which then ends in dots.
 *
 * @param gctx The grid context.
 * @param text The text.
 * @param font Its font, a slot or FONT_GOTHIC_14.
 * @param color Its colour.
 * @param box The box it goes in.
 * @param align Which side of the box it keeps to.
 */
void gh_text_dots(GridCtx *gctx, const char *text, FontId font, GColor color, GRect box, GTextAlignment align);

/**
 * @brief Draws a value lined up to the left and centred top to bottom, with the font's
 * top padding taken off so it sits where you expect.
 *
 * @param gctx The grid context.
 * @param text The value text.
 * @param font The font for the value.
 * @param box_w How wide the text box is.
 * @param value_h How tall the text box is.
 * @param pad How far in from the left edge to start.
 * @return The box the value was drawn in, handy for putting a label after it.
 */
GRect gh_value_left(GridCtx *gctx, const char *text, FontId font, int box_w, int value_h, int pad);

/**
 * @brief Draws a value pinned to the top and centred left to right. dy is an extra
 * lift, since these big values look right a bit higher than the plain top padding
 * fix would put them.
 *
 * @param gctx The grid context.
 * @param text The value text.
 * @param font The font for the value.
 * @param value_h How tall the text box is.
 * @param dx Sideways nudge.
 * @param dy Up and down nudge for the look we want.
 * @return The box the value was drawn in.
 */
GRect gh_value_top(GridCtx *gctx, const char *text, FontId font, int value_h, int dx, int dy);

/**
 * @brief Draws a centred caption line in Gothic 14 in the subtitle colour, sat down
 * from the top of the body by y.
 *
 * @param gctx The grid context.
 * @param text The caption text.
 * @param y How far below the body top to put it.
 */
void gh_caption(GridCtx *gctx, const char *text, int y);

/**
 * @brief Draws a graph's big value centred across the top of the body in Teko 26,
 * in the value colour, sat just above the body so it clears the low/high labels.
 *
 * Shared by the HR and steps graphs, which both crown the plot with one big number.
 *
 * @param gctx The grid context.
 * @param text The value text.
 */
void gh_graph_value_top(GridCtx *gctx, const char *text);

/**
 * @brief Draws a gauge made of separate cells. Each cell is outlined and the first
 * few are filled in to match the level.
 *
 * @param gctx The grid context.
 * @param area The box the gauge goes in.
 * @param segments How many cells to draw.
 * @param level How full to fill it from 0 to 100.
 */
void gh_gauge(GridCtx *gctx, GRect area, int segments, int level);

/**
 * @brief Puts an icon so its bottom edge matches the visible bottom of a value that
 * was already drawn, sat 5px in from the right edge. We figure out the value's bottom
 * from the font's size facts.
 *
 * A 1x2 pins its icon to the bottom corner instead.
 *
 * @param gctx The grid context.
 * @param icon The icon to place.
 * @param value_rect The box the value was drawn in.
 * @param value_font The font the value used, so we know its cap height.
 */
void gh_icon_bottom_of(GridCtx *gctx, const IconSpec *icon, GRect value_rect, FontId value_font);

/**
 * @brief Places the icon of a 1x2 whose value is centred in the body.
 *
 * A headed one pins the icon to the bottom corner, as gh_icon_bottom_of does. A headerless
 * one centres it top to bottom, as gh_icon_y_middle does, so it sits level with the value.
 * A panel whose value sits at the top, such as a 1x2 with a bar under it, keeps the corner
 * pin, since a centred icon would land between the value and the bar.
 *
 * @param gctx The grid context.
 * @param icon The icon to place.
 * @param value_rect The box the value was drawn in.
 * @param value_font The font the value used.
 */
void gh_icon_beside_value(GridCtx *gctx, const IconSpec *icon, GRect value_rect, FontId value_font);

/**
 * @brief Where an icon's top goes so its visible art is centred top to bottom in the body.
 *
 * A headerless 1x2 draws its value bigger in a taller body, so an icon pinned to the
 * bottom corner drops below the value. gh_value_left centres the value in the body, so
 * centring the art there too keeps the two reading as one line. The body is used rather
 * than the font's cap height, since Teko 34's digits sit well below where its metrics say.
 *
 * @param gctx The grid context. It carries the body.
 * @param icon_h The icon bitmap's full height.
 * @param trim The icon's see-through margins, so only the visible art is centred.
 * @return The y for the icon bitmap's top edge.
 */
int gh_icon_y_middle(const GridCtx *gctx, int icon_h, IconMargins trim);

/**
 * @brief Writes a time of day in the wearer's clock style, or "--" when there is none.
 *
 * @param out Buffer that receives the formatted clock.
 * @param n Size of out.
 * @param minutes Minutes past midnight, or -1 for none.
 */
void gh_format_hhmm(char *out, size_t n, int minutes);

#if defined(PBL_ROUND)
// --- a quarter of a round watch ---

/** @brief What a row of a quarter panel is, which settles its font and how tall it is. */
typedef enum
{
    GH_ROW_VALUE, ///< the big reading, as large as the panel leaves room for
    GH_ROW_CLOCK, ///< a clock, Teko 46 when it fits
    GH_ROW_LINE,  ///< a caption
    GH_ROW_MONO,  ///< a caption in Share Tech Mono 14, such as a date or a ticker
    GH_ROW_SMALL, ///< a second reading, Teko 22
} GhRowKind;

/** @brief One row of a quarter panel. */
typedef struct
{
    GhRowKind   kind;
    const char *text; ///< what it says. an empty row takes no room
    const char *unit; ///< a small unit after a reading, or NULL
    const GColor *color; ///< its own colour, or NULL for the panel's
    int         beside; ///< room the caller needs past its end, such as for a mark it draws there
    const char *under;  ///< a second small line under the unit, so the two stack beside the reading, or NULL
    bool        tall;   ///< a reading with no bar that goes right against the header, and up to the biggest size
    uint32_t    mark;   ///< an icon drawn at the row's outer end, such as Quiet Time's speaker, or 0
} GhRow;

/**
 * @brief Stacks a 2x2 panel in a quarter of a round watch, where the ring cuts the panel to a wedge.
 *
 * In the middle of the watch the panel is as wide at both ends. There the bar goes tight against the
 * header, the captions along the far edge with the picture in the corner by them, and the reading fills what
 * is left. The rest of this is for the top and bottom of the watch.
 *
 * Everything sits against the middle of the watch. A bar lies along the panel's wide edge, a reading goes
 * next to it, and the captions go past that, so the widest things get the widest part. A reading steps
 * down in size until it fits and leaves the captions theirs, and a sign or a short unit at its end is
 * drawn smaller than the number. The picture goes past the last row, or beside the reading when there is
 * no room there, and is left out when neither has any.
 *
 * @param gctx The grid context.
 * @param rows The rows, read from top to bottom. A reading comes first, unless the caller takes their
 * places in @p placed, which keeps them in the order given.
 * @param count How many rows.
 * @param bar_h The height to keep for a bar, or 0 for none.
 * @param icons Pictures to try, the first that fits being drawn, or NULL.
 * @param icon_count How many pictures.
 * @param placed Filled with the rect each row's own pixels take, in the rows' order, or NULL.
 * @return The bar's rect, for the caller to draw in.
 */
GRect gh_quarter(GridCtx *gctx, const GhRow *rows, int count, int bar_h, const uint32_t *icons, int icon_count,
                 GRect *placed);

/**
 * @brief The same with a gauge cut into cells. It rides the ring at the top or bottom of the watch, and lies
 * along the header in the middle.
 *
 * @param gctx The grid context.
 * @param rows The rows, as gh_quarter takes them.
 * @param count How many rows.
 * @param segments How many cells the gauge has.
 * @param level How full it is from 0 to 100, or below 0 for an empty one.
 * @param icon The panel's picture.
 */
void gh_quarter_gauge(GridCtx *gctx, const GhRow *rows, int count, int segments, int level, const uint32_t *icon);

/**
 * @brief The first line of something placed a way out from a panel's wide edge, which is its bottom above
 * the middle of the watch and its top below it.
 *
 * @param gctx The grid context.
 * @param out How far it starts from the wide edge.
 * @param height How tall it is.
 * @return Its first line.
 */
int gh_out(const GridCtx *gctx, int out, int height);

/**
 * @brief Where a Teko text starts so what it draws sits against the middle of the watch, the same gap in as a
 * panel's reading.
 *
 * @param gctx The grid context, for a half width panel.
 * @param text The text.
 * @param size The Teko size it draws in.
 * @param width Its width at that size.
 * @return The x to draw it at.
 */
int gh_spine_x(const GridCtx *gctx, const char *text, int size, int width);

/**
 * @brief Draws one line in the middle of the watch, in Share Tech Mono 12 or in Gothic 14 when that is too
 * wide, ending in dots where the ring would cut it off.
 *
 * @param gctx The grid context.
 * @param text The words.
 * @param color Their colour.
 * @param top The first line their capitals touch.
 */
void gh_centre_line(GridCtx *gctx, const char *text, GColor color, int top);

/** @brief One line of a panel that shows two readings. */
typedef struct
{
    const char *value; ///< the reading
    const char *unit;  ///< a small unit after it, or NULL
    uint32_t icon;     ///< the icon that says what it is
    const char *letters; ///< letters to draw in the icon's place, or NULL
} GhPairRow;

/**
 * @brief Stacks two readings in a big panel in the middle of a round watch, with the icons that say what they
 * are beside them.
 *
 * @param gctx The grid context.
 * @param rows The two readings, the upper one first.
 */
void gh_quarter_pair(GridCtx *gctx, const GhPairRow rows[2]);

/**
 * @brief A colour two thirds of the way from the panel's background, for a part that has yet to fill.
 *
 * @param color The full colour.
 * @return The dimmer one.
 */
GColor gh_dimmed(GColor color);

/**
 * @brief A colour halfway to white, or to black on a light background, for the one thing in a panel that stands
 * out.
 *
 * @param color The full colour.
 * @return The brighter one.
 */
GColor gh_lit(GColor color);

/**
 * @brief A colour taken toward the panel's background until words read on it, for a band behind them.
 *
 * @param color The full colour.
 * @return The band's colour. White words read on it, or black ones on a light background.
 */
GColor gh_band(GColor color);

/** @brief One of the two readings a corner of the watch stacks. */
typedef struct
{
    const char *label; ///< what it is, in capitals
    const char *value; ///< the reading
    const char *unit;  ///< a small unit after it, or NULL
    uint32_t icon;     ///< an icon on the ring's side of the reading, or 0
    bool label_under;  ///< whether the label goes under the reading rather than over it
} GhBlock;

/**
 * @brief Stacks two readings with their labels in a big panel at the top or bottom of a round watch, against
 * the middle of it, with a dotted line between them.
 *
 * Draw what rides the ring first, since the dotted line stops short of it.
 *
 * @param gctx The grid context.
 * @param blocks The two readings, the upper one first.
 */
void gh_corner_blocks(GridCtx *gctx, const GhBlock blocks[2]);

/**
 * @brief Draws a dotted line across a panel on a round watch, from its border on one side to the other.
 *
 * @param gctx The grid context.
 * @param y The line to draw it on.
 */
void gh_dotted_across(GridCtx *gctx, int y);

/**
 * @brief Draws a dotted line down a panel of a round watch, from border to border or as far as the ring or a
 * header on it leaves. A panel with no border gets none.
 *
 * @param gctx The grid context.
 * @param x The column.
 * @param from The first line.
 * @param to The line after the last.
 */
void gh_dotted_down(GridCtx *gctx, int x, int from, int to);

/**
 * @brief Draws a small panel's reading on a round watch at the biggest size that fits, with no icon, for a
 * panel that draws something of its own beside it.
 *
 * @param gctx The grid context.
 * @param val The reading.
 * @param beside How much width the caller draws something in beside it, or 0.
 * @return The rect its own pixels take.
 */
GRect gh_reading_1x2(GridCtx *gctx, const char *val, int beside);

/**
 * @brief Draws a small panel's one short word on a round watch, such as ON or OFF, with no icon. A corner
 * starts it at the size a corner with no header gets, since a short word leaves the room for it.
 *
 * @param gctx The grid context.
 * @param word The word.
 */
void gh_word_1x2(GridCtx *gctx, const char *word);
#endif

// --- composite panels ---

/**
 * @brief The shared 2x2 stat panel. It has a value up top that shrinks itself if it
 * is too wide, two centred caption lines, an icon in the bottom-right corner, and a
 * progress bar in the bottom-left.
 *
 * @param gctx The grid context.
 * @param val The value text.
 * @param line1 The first caption line.
 * @param line2 The second caption line.
 * @param icon The corner icon.
 * @param progress_pct How full the progress bar is from 0 to 100.
 */
void gh_stat_2x2(GridCtx *gctx, const char *val, const char *line1, const char *line2,
                 const IconSpec *icon, int progress_pct);

/**
 * @brief Draws a clock time centred up top with a small grey AM/PM flush after it (the same
 * big-time-plus-meridiem look as the digital clock), at the caller's chosen font. The shared
 * value-top used by both gh_stat_time_2x2's shrink ladder and the calendar panels.
 *
 * @param gctx The grid context.
 * @param time_str The clock time without any am/pm suffix (e.g. "12:32").
 * @param ampm The label after it, or NULL for none (a 24h clock).
 * @param font The value font.
 * @param v_h The value box height.
 * @param v_dy The value's vertical nudge from the top.
 */
void gh_value_top_time(GridCtx *gctx, const char *time_str, const char *ampm, FontId font, int v_h, int v_dy);

/**
 * @brief A gh_stat_2x2 whose value is a clock time with a small grey AM/PM after it, the same
 * big-time-plus-meridiem look as the digital clock. For panels that headline an event time.
 *
 * @param gctx The grid context.
 * @param time_str The clock time without any am/pm suffix (e.g. "12:32").
 * @param ampm The label after it, or NULL for none (a 24h clock).
 * @param line1 The first caption line.
 * @param line2 The second caption line.
 * @param icon The corner icon.
 * @param progress_pct How full the progress bar is from 0 to 100.
 */
void gh_stat_time_2x2(GridCtx *gctx, const char *time_str, const char *ampm, const char *line1,
                      const char *line2, const IconSpec *icon, int progress_pct);

/**
 * @brief A gh_stat_2x2 for the goal-tracking panels (steps, calories, distance, sleep,
 * heart rate). Wraps the goal string as the "OF <goal>" first caption line and works the
 * progress bar out from value and goal, so each module just supplies its formatted goal.
 *
 * @param gctx The grid context.
 * @param val The value text.
 * @param goal_str The formatted goal, without the "OF " prefix (e.g. "10,000", "8H").
 * @param caption The second caption line under the "OF" line (e.g. "GOAL", "LIMIT").
 * @param icon The corner icon.
 * @param value The raw value, for the progress percent.
 * @param goal The raw goal, for the progress percent.
 */
void gh_stat_goal_2x2(GridCtx *gctx, const char *val, const char *goal_str, const char *caption,
                      const IconSpec *icon, int value, int goal);

/**
 * @brief Draws a progress bar in the accent colour: an outline with the done part filled in.
 *
 * @param gctx The grid context.
 * @param bar Where the bar goes, outline included.
 * @param pct How much of it to fill, 0 to 100.
 */
void gh_progress_bar(GridCtx *gctx, GRect bar, int pct);

/**
 * @brief A 1x2 with a bar. The value sits up top with an optional little unit after it, a bar
 * runs under it, and the icon pins to the bottom right corner the way the plain 1x2 has it.
 *
 * @param gctx The grid context.
 * @param val The value text.
 * @param trailing A small label after the value if you want one. Pass NULL or "" for none.
 * @param icon The icon for the corner.
 * @param pct How much of the bar to fill, 0 to 100.
 */
void gh_bar_1x2(GridCtx *gctx, const char *val, const char *trailing, const IconSpec *icon, int pct);

/**
 * @brief A 1x4 with a bar. The value sits on the left with an optional little unit after it, the
 * icon on the right, and the bar fills the room between them, so a full width row reads the same
 * at a glance as the half width one.
 *
 * @param gctx The grid context.
 * @param val The value text.
 * @param trailing A small label after the value if you want one. Pass NULL or "" for none.
 * @param icon The icon for the right end.
 * @param pct How much of the bar to fill, 0 to 100.
 */
void gh_bar_1x4(GridCtx *gctx, const char *val, const char *trailing, const IconSpec *icon, int pct);

/**
 * @brief The 1x2 panel for a long running count, such as the epoch or the Julian date, in the mono
 * font with nothing beside it.
 *
 * @param gctx The grid context.
 * @param val The count as text.
 */
void gh_mono_1x2(GridCtx *gctx, const char *val);

/**
 * @brief The shared 1x2 stat panel. A value on the left with an optional little unit
 * label after it and an icon on the right, placed the way gh_icon_beside_value does. A
 * round watch puts the icon out by the ring.
 *
 * @param gctx The grid context.
 * @param val The value text.
 * @param trailing A small label after the value if you want one. Pass NULL or "" for
 * none. For example "BPM".
 * @param icon The right-hand icon.
 */
void gh_stat_1x2(GridCtx *gctx, const char *val, const char *trailing, const IconSpec *icon);

/**
 * @brief One stacked "mini row" used by the 2x2 conditions and daylight panels. It
 * has a small XS caption label, a value under it, an optional unit after the value and
 * a right-hand icon whose bottom matches the value. Two of these stack up to fill a
 * 2x2 body.
 *
 * @param gctx The grid context.
 * @param label The XS caption above the value.
 * @param value The value text.
 * @param trailing A unit after the value if you want one. Pass NULL or "" for none.
 * For example "KM/H".
 * @param icon The right-hand icon.
 * @param top How far down the body the row starts.
 */
void gh_mini_row(GridCtx *gctx, const char *label, const char *value, const char *trailing,
                 const IconSpec *icon, int top);

/** @} */
