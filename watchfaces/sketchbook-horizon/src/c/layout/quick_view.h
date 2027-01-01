/**
 * @file quick_view.h
 * @brief How far the face moves up when the watch lays a Quick View card over it, and what it
 * leaves out while the card shows.
 *
 * Everything below the status bar moves up together, the scene included, and the status bar stays
 * where it is. How far depends on the card's top edge, the Quick View setting on Pebble Time 2, and
 * the lowest thing left on the face, so a card of any height works. The rules need nothing from the
 * SDK, and quick_view.spec.c pins them on the computer. zones.c and engine.c measure the face and
 * move it.
 *
 * @ingroup watchface-sketchbook
 */
#pragma once
#include <stdbool.h>
#include <stdint.h>

/**
 * @addtogroup watchface-sketchbook
 * @{
 */

/** @brief The Quick View setting, by the number APPEARANCE_QUICK_VIEW saves. Pebble Time 2 only. */
typedef enum
{
    QUICK_VIEW_KEEP_READOUTS = 0,  ///< the whole face moves up by the card's height, stats row and all
    QUICK_VIEW_HIDE_READOUTS = 1,  ///< the stats row steps aside, so the face moves up less
    QUICK_VIEW_COUNT
} QuickViewChoice;

/// Air left between the lowest thing on the face and the card's top edge
#define QUICK_VIEW_GAP 2

/** @brief Where the face sits while a card shows. */
typedef struct
{
    int16_t lift;   ///< How far everything below the status bar moves up, 0 with no card
    bool hide_row;  ///< The stats row steps aside while the card shows
} QuickViewPlan;

/**
 * @brief Works out how far the face moves up for a card whose top edge is at @p open_bottom.
 *
 * A row kept on Keep Readouts moves up by the card's whole height, so the stats sit above the card
 * with everything else. Anywhere else the row steps aside, or there is none, and the face moves up
 * only until @p lowest clears the card by QUICK_VIEW_GAP. The lift never goes past the card's
 * height, since the card covers nothing lower.
 *
 * @param screen_h The screen's height.
 * @param open_bottom One past the last row the card leaves open, the same as @p screen_h with no card.
 * @param row_shown The stats row is on the face, with at least one spot.
 * @param choice The Quick View setting.
 * @param lowest One past the lowest row of ink that moves with the face once the row is left out,
 * such as the clock or the date under it.
 * @return How far to move up, and whether the row steps aside.
 */
QuickViewPlan quick_view_plan(int16_t screen_h, int16_t open_bottom, bool row_shown, QuickViewChoice choice,
    int16_t lowest);

/**
 * @brief Picks the colour that fills a row of pixels, for the strip the face opens at the bottom
 * when it moves up.
 *
 * The bottom of every scene is its ground or its water, so the colour that covers most of the last
 * row is the one to carry on down. A ripple or a tuft in the row loses to the ground around it. The
 * colour covering more than half the row always wins. A row with no such colour still gets one of
 * its own colours.
 *
 * @param row The row's pixels, one byte each.
 * @param count How many there are. 0 gives 0.
 * @return The colour, as a pixel byte.
 */
uint8_t quick_view_fill(const uint8_t *row, int count);

/** @} */
