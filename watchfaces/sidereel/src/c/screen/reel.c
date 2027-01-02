/**
 * @file reel.c
 * @brief The minute reel: which minute is centred, and an app_timer scroll to the next.
 *
 * The invariant is that s_minute is always the destination and s_offset is how far the reel
 * still has to travel to get there. At a full row of offset the row visually centred is the
 * previous minute, and as the offset decays every row's top edge decreases, so the new minute
 * rises into the centre the way an odometer turns.
 *
 * @ingroup watchface-sidereel
 */
#include "reel.h"

#include "screen/layout.h"
#include "screen/reel_style.h"
#include "ui/engine/engine.h"

/**
 * @addtogroup watchface-sidereel
 * @{
 */

// 300ms at roughly 30fps. long enough to read as motion, short enough that a tick can never
// land on top of one in normal running
#define REEL_SCROLL_MS 300
#define REEL_FRAME_MS  33

#define EASE_ONE 256 ///< fixed-point unit for the easing. 256 keeps the squared term inside an int32 comfortably

static int s_minute;          // the settled centre minute, 0 to 59
static int s_offset;          // pixels still to travel, 0 to REEL_ROW_H, 0 when settled
static AppTimer *s_timer;     // the scroll in flight, or NULL
static uint16_t s_elapsed_ms;

/**
 * @brief Ease-out curve: 1 - (1 - t)^2, in EASE_ONE units.
 *
 * Gives the reel a thrown-and-settling feel rather than a constant slide.
 *
 * @param progress How far through the scroll, 0 to EASE_ONE.
 * @return The eased distance covered, 0 to EASE_ONE.
 */
static int32_t ease_out(int32_t progress)
{
    int32_t remaining = EASE_ONE - progress;

    return EASE_ONE - (remaining * remaining) / EASE_ONE;
}

static void scroll_tick(void *data)
{
    s_timer = NULL;
    s_elapsed_ms = (uint16_t)(s_elapsed_ms + REEL_FRAME_MS);

    if (s_elapsed_ms >= REEL_SCROLL_MS)
    {
        // land exactly on zero rather than wherever the last frame fell, so a settled reel is
        // never a pixel off
        s_offset = 0;
        engine_mark_dirty_tags(TAG_REEL);
        return;
    }

    int32_t progress = ((int32_t)s_elapsed_ms * EASE_ONE) / REEL_SCROLL_MS;
    int32_t moved = ((int32_t)REEL_ROW_H * ease_out(progress)) / EASE_ONE;

    s_offset = REEL_ROW_H - (int)moved;
    engine_mark_dirty_tags(TAG_REEL);

    s_timer = app_timer_register(REEL_FRAME_MS, scroll_tick, NULL);
}

void reel_cancel(void)
{
    if (s_timer)
    {
        app_timer_cancel(s_timer);
        s_timer = NULL;
    }

    s_offset = 0;
    s_elapsed_ms = 0;
}

void reel_set_minute(int minute, bool animate)
{
    bool one_step = (minute == (s_minute + 1) % 60);

    // settle whatever was running first, so two scrolls can never compound their offsets
    reel_cancel();

    s_minute = minute;

    if (!animate || !one_step)
    {
        engine_mark_dirty_tags(TAG_REEL);
        return;
    }

    // the previous minute is still the one centred, and the scroll takes it away
    s_offset = REEL_ROW_H;
    s_timer = app_timer_register(REEL_FRAME_MS, scroll_tick, NULL);

    if (!s_timer)
    {
        s_offset = 0;  // no room for a timer, so just land on the new minute
    }

    engine_mark_dirty_tags(TAG_REEL);
}

void reel_draw(GContext *ctx, GRect bounds, const void *data)
{
    reel_style_draw(ctx, (ReelView){.minute = s_minute, .offset = s_offset});
}

/** @} */
