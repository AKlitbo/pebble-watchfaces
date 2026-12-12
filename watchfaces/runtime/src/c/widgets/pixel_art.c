/**
 * @file pixel_art.c
 * @brief The status pictures, each one a grid of letters with a colour for each letter.
 *
 * @ingroup watchface-vscode
 */
#include "widgets/pixel_art.h"

/**
 * @addtogroup watchface-vscode
 * @{
 */

#define ART_ROWS_MAX 10

// '#' is the outline, 'y' the speaker's yellow, 't' a lit screen, 'g' a dark screen, 'w' a sound
// wave, 'r' the red of a cross, and '.' is left alone
static const char *const s_art[ART_COUNT][ART_ROWS_MAX] = {
    [ART_SPEAKER] = {
        "....##....",
        "...#y#..w.",
        "###yy#.w.w",
        "#yyyy#.w.w",
        "#yyyy#.w.w",
        "#yyyy#.w.w",
        "###yy#.w.w",
        "...#y#..w.",
        "....##....",
    },
    [ART_SPEAKER_MUTED] = {
        "....##....",
        "...#y#....",
        "###yy#....",
        "#yyyy#r..r",
        "#yyyy#.rr.",
        "#yyyy#.rr.",
        "###yy#r..r",
        "...#y#....",
        "....##....",
    },
    [ART_NETWORK] = {
        "....#######",
        "....#ttttt#",
        "....#ttttt#",
        "#######ttt#",
        "#ttttt#####",
        "#ttttt#.##.",
        "#ttttt#####",
        "#######....",
        "..###......",
    },
    [ART_NETWORK_DOWN] = {
        "....#######",
        "....#ggggg#",
        "....#ggggg#",
        "#######ggg#",
        "#ggggg#####",
        "#gggr##.r..",
        "#ggggr.r...",
        "######r....",
        "..###r.r...",
        "....r...r..",
    },
    [ART_BELL] = {
        "....#....",
        "...###...",
        "..#####..",
        "..#####..",
        "..#####..",
        ".#######.",
        "#########",
        ".........",
        "...###...",
    },
    [ART_BELL_MUTED] = {
        "#...#....",
        ".#.###...",
        "..#.###..",
        "..##.##..",
        "..###.#..",
        ".#####.#.",
        "#######.#",
        ".......#.",
        "...###..#",
    },
    [ART_ERROR] = {
        "..####..",
        ".#....#.",
        "#.#..#.#",
        "#..##..#",
        "#..##..#",
        "#.#..#.#",
        ".#....#.",
        "..####..",
    },
};

/**
 * @brief The colour a letter draws in.
 *
 * @param[out] color The colour.
 * @param letter The letter.
 * @param ink The outline's colour.
 * @param outline_only Whether the fills are left out.
 * @return False for a letter that draws nothing.
 */
static bool letter_color(GColor *color, char letter, GColor ink, bool outline_only)
{
    switch (letter)
    {
        case '#':
            *color = ink;
            return true;
        case 'w':
            // softer than the outline, on a light tray or a dark one
            *color = outline_only ? ink : gcolor_equal(ink, GColorBlack) ? GColorDarkGray : GColorLightGray;
            return true;
        case 'r':
            *color = GColorRed;
            return true;
        case 'y':
            // only under a black outline, since yellow glares on a dark tray
            *color = GColorYellow;
            return !outline_only && gcolor_equal(ink, GColorBlack);
        case 't':
            *color = GColorTiffanyBlue;
            return !outline_only;
        case 'g':
            *color = GColorDarkGray;
            return !outline_only;
        default:
            return false;
    }
}

GSize pixel_art_size(ArtId art)
{
    int height = 0;
    while (height < ART_ROWS_MAX && s_art[art][height])
    {
        height++;
    }

    return GSize(strlen(s_art[art][0]), height);
}

void pixel_art_draw(GContext *ctx, ArtId art, GPoint origin, GColor ink, bool outline_only)
{
    for (int y = 0; y < ART_ROWS_MAX && s_art[art][y]; y++)
    {
        for (int x = 0; s_art[art][y][x]; x++)
        {
            GColor color;
            if (letter_color(&color, s_art[art][y][x], ink, outline_only))
            {
                graphics_context_set_stroke_color(ctx, color);
                graphics_draw_pixel(ctx, GPoint(origin.x + x, origin.y + y));
            }
        }
    }
}

/** @} */
