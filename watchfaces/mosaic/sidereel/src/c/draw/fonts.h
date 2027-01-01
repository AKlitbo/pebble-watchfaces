/**
 * @file fonts.h
 * @brief sidereel's font slots, one per font the face loads, named by the size you see on screen.
 *
 * These are the ids passed to the framework's font registry (ui/fonts.h): layout.c registers a handle
 * under each and every drawer names its slot from here.
 *
 * The list is in two halves. The first is the face's own: the reel and the pennant. The second is the
 * set the shared panels name, so their bodies build here as they are. This face loads no font for Teko
 * 96, 88, 80, 72, and 64, since only a clock panel it leaves out or a panel level with the middle of a
 * round watch draws with those. Teko 54 and 46 are only loaded on a round watch.
 *
 * @ingroup watchface-sidereel
 */
#pragma once
#include "ui/fonts.h"

/**
 * @addtogroup watchface-sidereel
 * @{
 */

enum
{
    // --- sidereel's own ---
    FONT_CLOCK_56,  ///< the minute rows and the hour in the pointer, one size for both

    // --- the shared panel set ---
    FONT_TEKO_96,   ///< not loaded, the big hour and minute panels
    FONT_TEKO_88,   ///< not loaded, the 2x4 big clock
    FONT_TEKO_72,   ///< not loaded, the fallback for both
    FONT_TEKO_54,   ///< a big panel's number in a corner of a round watch, not loaded on a square one
    FONT_TEKO_46,   ///< one step below TEKO_54 there, and not loaded on a square one either
    FONT_STM_14,    ///< Share Tech Mono date banner
    FONT_TEKO_26,   ///< standard 1x2 / stat value
    FONT_TEKO_22,   ///< tightest shrink fallback
    FONT_TEKO_24,   ///< one step below TEKO_26 (1x2 time shrink)
    FONT_TEKO_34,   ///< big stat values (heartrate / steps)
    FONT_STM_12,    ///< Share Tech Mono caption / AM-PM unit
    FONT_TEKO_18,   ///< the smallest second reading on a round watch, and the smallest size a long value shrinks to
    FONT_HEADER,    ///< panel header label (user-selectable, swapped at runtime)
#if defined(PBL_ROUND)
    FONT_TEKO_80,   ///< not loaded, a big panel level with the middle of a round watch
    FONT_TEKO_64,   ///< not loaded, one step below TEKO_72 there
    FONT_TEKO_42,   ///< a long number in a corner of a round watch
#endif
    FONT_COUNT
};

_Static_assert(FONT_COUNT <= FONT_SLOTS_MAX, "more font slots than the registry holds; raise FONT_SLOTS_MAX");

/** @} */
