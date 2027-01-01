/**
 * @file round_rows.c
 * @brief The sums behind a panel-kit face's round grid. See round_rows.h.
 * @ingroup lib-panel-kit
 */
#include "panel-kit/engine/round_rows.h"

#define ROUND_TOP (ROUND_MID - ROUND_RING) ///< the ring's first line

#define END_H 56  ///< the top and bottom rows
#define SIDE_H 42 ///< the ones beside the middle
#define MID_H (ROUND_RING * 2 - END_H * 2 - SIDE_H * 2 - ROUND_GAP * 4) ///< what they and the gaps leave

static const uint8_t s_row_h[ROUND_ROWS] = {END_H, SIDE_H, MID_H, SIDE_H, END_H};

int round_reach(int y)
{
    return round_reach_at(ROUND_RING, y);
}

int round_reach_at(int radius, int y)
{
    // the sums run at twice the size, since a line's own middle sits half a pixel down
    int down = 2 * (y - ROUND_MID) + 1;
    int room = 4 * radius * radius - down * down;
    if (room <= 0)
    {
        return 0;
    }

    // the square root a bit at a time, since the watch has no hardware for it
    int root = 0;
    for (int bit = 256; bit > 0; bit >>= 1)
    {
        int next = root + bit;
        if (next * next <= room)
        {
            root = next;
        }
    }
    return root / 2;
}

int round_cell_span(int left, int width, int y, int *from)
{
    int mid = ROUND_MID - left;
    int reach = round_reach(y);
    int start = mid - reach > 0 ? mid - reach : 0;
    int end = mid + reach < width ? mid + reach : width;

    *from = start;
    return end > start ? end - start : 0;
}

int round_row_top(int row, int rows, int *height)
{
    int top = ROUND_TOP;
    for (int above = 0; above < row; above++)
    {
        top += s_row_h[above] + ROUND_GAP;
    }

    *height = (rows - 1) * ROUND_GAP;
    for (int own = row; own < row + rows && own < ROUND_ROWS; own++)
    {
        *height += s_row_h[own];
    }
    return top;
}

bool round_header_curves(int row, int rows)
{
    return row == 0 || row + rows == ROUND_ROWS;
}

bool round_header_below(int row, int rows, int bar_row)
{
    if (bar_row >= 0)
    {
        return row + rows <= bar_row;
    }
    return (row + rows) * 2 < ROUND_ROWS;
}
