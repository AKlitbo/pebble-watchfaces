/**
 * @file engine_private.h
 * @brief What panel_engine.c and rim.c share on a round screen. Nothing else includes it.
 *
 * @ingroup lib-panel-kit
 */
#pragma once
#include "panel-kit/draw/header_fonts.h"
#include "panel-kit/engine/round_rows.h"
#include "ui/ring_words.h"

/**
 * @addtogroup lib-panel-kit
 * @{
 */

#define FULL_CELL_W (ROUND_RING * 2)
#define RADIAN (TRIG_MAX_ANGLE * 100 / 628) ///< a turn as long round a circle as the circle's radius

/**
 * @brief One of the kept pictures of a word on the ring, so a repaint only copies it.
 *
 * @param index Which one: 0 and 1 for the top of the watch, and 2 and 3 for the bottom.
 * @return The word.
 */
RingWord *panel_ring_label(int index);

/** @brief The user's header font, which every word on the ring is drawn in. @return Its spec. */
const HeaderFontSpec *panel_header_font(void);

/** @} */
