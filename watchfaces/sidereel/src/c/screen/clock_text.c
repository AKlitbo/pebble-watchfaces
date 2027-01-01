/**
 * @file clock_text.c
 * @brief Draws the clock digits on the reel and the pointer.
 *
 * @ingroup watchface-sidereel
 */
#include "clock_text.h"

#include "contract/fonts.h"

/**
 * @addtogroup watchface-sidereel
 * @{
 */

// read off the font file rather than guessed at. Teko-SemiBold is 1000 units to the em with ascent 958,
// descent 475 and cap height 636, and its digits measure exactly 0 to 636, so for a size in pixels:
//   cap height  = 0.636 * size   the digits' own height
//   top pad     = 0.322 * size   ascent minus cap height, the clear run above them
//   line height = 1.433 * size   ascent plus descent
#define CLOCK_CAP_H   36
#define CLOCK_TOP_PAD 18
#define CLOCK_LINE_H  80

void side_draw_centred(GContext *ctx, const char *text, GRect box)
{
    // sit the caps in the middle of the box, then lift by the see-through rows the font keeps
    // above them
    int top = box.origin.y + (box.size.h - CLOCK_CAP_H) / 2 - CLOCK_TOP_PAD;

    graphics_draw_text(ctx, text, fonts_get(FONT_CLOCK_56),
                       GRect(box.origin.x, top, box.size.w, CLOCK_LINE_H + CLOCK_TOP_PAD),
                       GTextOverflowModeFill, GTextAlignmentCenter, NULL);
}

/** @} */
