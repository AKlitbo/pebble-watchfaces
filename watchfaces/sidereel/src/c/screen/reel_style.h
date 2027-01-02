/**
 * @file reel_style.h
 * @brief The styles the reel and its hour pointer come in, and how each one is painted.
 *
 * A style is the shapes: the strip beside the minutes, the bar behind the current one, and the pointer. The
 * colours come from chrome.h, which works them out from the style and the theme together.
 *
 * @ingroup watchface-sidereel
 */
#pragma once
#include <pebble.h>

/**
 * @addtogroup watchface-sidereel
 * @{
 */

/** @brief Every reel style. The number is saved, so only ever add to the end. */
typedef enum
{
    REEL_STYLE_FILM = 0,
    REEL_STYLE_TAPE_MEASURE,
    REEL_STYLE_GREENBAR,
    REEL_STYLE_METRO_LINE,
    REEL_STYLE_RADIO_TUNER,
    REEL_STYLE_NEON_GRID,
    REEL_STYLE_ARCADE,
    REEL_STYLE_BLUEPRINT,
    REEL_STYLE_POP_ART,
    REEL_STYLE_SONAR,
    REEL_STYLE_TICKET_ROLL,
    REEL_STYLE_FLIGHT_TAPE,
    REEL_STYLE_COUNT,
} ReelStyle;

/// what the night or Quiet Time layout holds for "the same style as the day's", clear of every style with room
/// for more. the settings page sends it too, as STYLE_DAY in layout-library.ts
#define REEL_STYLE_DAY 31

/** @brief Where the reel stands for one paint. */
typedef struct
{
    int minute; ///< the minute it is settling on, 0 to 59
    int offset; ///< how many pixels it still has to travel, 0 when settled
} ReelView;

/**
 * @brief Paint the strip and the minutes in the running style.
 *
 * @param ctx The graphics context, in REEL_FRAME's own coordinates.
 * @param view Where the reel stands.
 */
void reel_style_draw(GContext *ctx, ReelView view);

/**
 * @brief Paint the hour pointer in the running style, without the hour or the status icons.
 *
 * @param ctx The graphics context, in PENNANT_FRAME's own coordinates.
 */
void reel_style_draw_pointer(GContext *ctx);

/** @} */
