/**
 * @file zones.h
 * @brief The clock, date, and readout slots every scene shares, and where they move for each
 * layout mode.
 *
 * Every scene wears the same clock, date, and stats row in the same places, so the slot table
 * lives here once. The one thing that moves from scene to scene is how low the Clock Only clock
 * sits on the rectangle, which each scene hands over as a single row.
 *
 * @ingroup watchface-sketchbook
 */
#pragma once
#include <pebble.h>

#include "stats/spots.h"
#include "ui/zone.h"

/**
 * @addtogroup watchface-sketchbook
 * @{
 */

/**
 * @brief The shared slot table, ZONE_COUNT entries indexed by the engine's zone ids.
 *
 * Only one scene is up at a time, so they all share it. layout_zones_apply sets every field a
 * layout mode moves, so a table left by another scene or another mode carries nothing over.
 *
 * @return The slot table.
 */
Zone *layout_zones(void);

// AM/PM sits beside the digits on the rectangle's standard layout, AM left and PM right, so the
// half of the day shows in its position as well as its letters
#define LAYOUT_MERIDIEM_BESIDE_TOP 131  ///< 2px under the digits' cap line

/**
 * @brief Point the time, date, and readout slots at whichever layout mode is in force, and note
 * where the AM/PM marker goes and which spots the stats row shows.
 *
 * Called before every rebuild, so a settings change, a heart rate coming and going, or a
 * complication taking another mark lands without a second table. A round screen only ships the
 * standard layout, which the table already holds, so there it only notes the marker and the row.
 *
 * @param clock_only_y The top of the Clock Only clock's box on the rectangle, the one row each
 * scene picks for itself.
 */
void layout_zones_apply(int16_t clock_only_y);

/**
 * @brief The cap line an AM/PM marker above the colon sits on, for the layout the last
 * layout_zones_apply set up.
 *
 * Only the two Hand 92 layouts put it there on the rectangle, and their digits sit at different
 * heights. The round standard layout draws Hand 82 at its own height, so it gets its own channel.
 *
 * @return The marker's cap line.
 */
int16_t layout_meridiem_above_top(void);

/**
 * @brief The cap line an AM/PM marker beside the digits sits on, moved up with the clock for a
 * Quick View card.
 *
 * @return The marker's cap line.
 */
int16_t layout_meridiem_beside_top(void);

/**
 * @brief One past the lowest row of ink a Quick View card has to clear with the stats row left out.
 *
 * That is the clock, or on the rectangle's Balanced layout the date under it. A date up on the strip
 * stays where it is, and so does the round screen's date, which sits under the card. Each text sits
 * on a line as far below the top of its box as its font's size, as measured in the emulator, and the
 * box is the one the engine's fit picks for the text on screen now. Call it after
 * layout_zones_apply and before layout_zones_lift.
 *
 * @return The row.
 */
int16_t layout_quick_view_lowest(void);

/**
 * @brief Move the clock, the date under it, the stats row, and the AM/PM marker up for a Quick View
 * card. The status bar, and the date on it, stay where they are.
 *
 * Call it after layout_zones_apply, which puts everything back where it sits with no card.
 *
 * @param lift How far to move up, 0 for no card.
 */
void layout_zones_lift(int16_t lift);

/**
 * @brief How far the last layout_zones_lift moved the face up, so the row's marks follow their text.
 *
 * @return The lift, 0 with no card.
 */
int16_t layout_lift(void);

/**
 * @brief The stats row as of the last layout_zones_apply.
 *
 * The slots, the readouts, and the marks all go by this one row, so they agree with each other until
 * the next rebuild. The round screen's row is its one spot, on the scene.
 *
 * @return The row. Its place n is drawn in slot ZONE_SPOT_1 + n.
 */
const SpotRow *layout_spot_row(void);

/**
 * @brief Whether the row the settings and the watch ask for now differs from the one laid out.
 *
 * A sensor that came or went, or a complication whose reading now takes another mark, moves the
 * boxes, so the caller rebuilds rather than repaints. A complication going to a dash keeps its spot
 * and its mark, so that is only a repaint. Always false on the round screen, whose holder sizes
 * itself on every paint.
 *
 * @return True when the slots need laying out again.
 */
bool layout_row_stale(void);

#if !defined(PBL_ROUND)
/**
 * @brief The mark a place on the row was laid out with.
 *
 * @param index The place, 0 for the left.
 * @return The mark.
 */
SpotIcon layout_spot_mark(uint8_t index);

/**
 * @brief Writes the text for a place on the row, fitted to its slot.
 *
 * @param index The place, 0 for the left.
 * @param[out] out Where the text goes.
 * @param n The size of @p out.
 */
void layout_spot_text(uint8_t index, char *out, size_t n);
#endif

/** @} */
