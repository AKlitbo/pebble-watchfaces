/**
 * @file quick_view.c
 * @brief How far the face moves up for a Quick View card, and the colour of the strip it opens.
 *
 * @ingroup watchface-sketchbook
 */
#include "layout/quick_view.h"

/**
 * @addtogroup watchface-sketchbook
 * @{
 */

QuickViewPlan quick_view_plan(int16_t screen_h, int16_t open_bottom, bool row_shown, QuickViewChoice choice,
    int16_t lowest)
{
    int card = screen_h - open_bottom;
    if (card <= 0)
    {
        return (QuickViewPlan){.lift = 0, .hide_row = false};
    }

    if (row_shown && choice != QUICK_VIEW_HIDE_READOUTS)
    {
        return (QuickViewPlan){.lift = (int16_t)card, .hide_row = false};
    }

    int lift = lowest + QUICK_VIEW_GAP - open_bottom;
    lift = lift < 0 ? 0 : lift;
    lift = lift > card ? card : lift;

    return (QuickViewPlan){.lift = (int16_t)lift, .hide_row = row_shown};
}

uint8_t quick_view_fill(const uint8_t *row, int count)
{
    // a running vote: a colour gains a point for each pixel of its own and loses one for each
    // pixel of another, and takes over when it runs out. whatever covers more than half the row
    // is still standing at the end, and it needs no table of counts on the watch's small stack
    uint8_t pick = 0;
    int votes = 0;

    for (int x = 0; x < count; x++)
    {
        if (votes == 0)
        {
            pick = row[x];
            votes = 1;
        }
        else if (row[x] == pick)
        {
            votes++;
        }
        else
        {
            votes--;
        }
    }

    return pick;
}

/** @} */
