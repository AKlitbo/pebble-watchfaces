/**
 * @file round_rows.c
 * @brief The sums behind Gridlock's round grid. See round_rows.h.
 * @ingroup gridlock_engine
 */
#include "engine/round_rows.h"

#define ROUND_TOP (ROUND_MID - ROUND_RING) ///< The ring's first line
#define ROW_EVEN 48                        ///< A row's height when the layout leaves rows empty

// five rows and their four gaps come to the ring's own height
static const uint8_t s_row_h[ROUND_ROWS] = {56, 42, 42, 42, 56};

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

int round_reach_over(int y0, int y1)
{
    int first = round_reach(y0);
    int last = round_reach(y1 - 1);
    return first < last ? first : last;
}

int round_row_top(int used, int row, int rows, int *height)
{
    if (used < ROUND_ROWS)
    {
        int total = used * ROW_EVEN + (used - 1) * ROUND_GAP;
        *height = rows * ROW_EVEN + (rows - 1) * ROUND_GAP;
        return ROUND_MID - total / 2 + row * (ROW_EVEN + ROUND_GAP);
    }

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

bool round_header_curves(int used, int row, int rows)
{
    return used == ROUND_ROWS && (row == 0 || row + rows == used);
}

bool round_header_below(int used, int row, int rows, int clock_row)
{
    if (clock_row >= 0)
    {
        return row + rows <= clock_row;
    }
    return (row + rows) * 2 < used;
}
