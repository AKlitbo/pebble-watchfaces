/**
 * @file widgets.h
 * @brief Overlay painters, exposed as stateless draws the engine's overlays draw-slot calls: the
 * battery, each readout's glyph or name, and the phone link and Quiet Time status. Each one reads
 * where it goes and in what colour from the desktop's layout. The readout glyphs come from the shared
 * icon cache and the engine owns the layer.
 *
 * @ingroup watchface-vscode
 */
#pragma once
#include <pebble.h>

#include "desktop/desktop.h"

/**
 * @addtogroup watchface-vscode
 * @{
 */

/**
 * @brief Draw the battery, the phone link, and Quiet Time, the way the desktop shows them.
 *
 * Battery Display hides the battery icon or the percentage, and a desktop whose percentage has a
 * labelled spot of its own shows it whatever the setting says. Show Connection Icon hides the phone
 * link, so a desktop that turns its error count red or fails its build while the phone is away shows
 * neither with the setting off.
 *
 * Nothing wakes the face when Quiet Time starts or ends, so its status follows on the next
 * minute's repaint.
 *
 * @param ctx The graphics context.
 * @param layout The active desktop layout.
 */
void widgets_draw_status(GContext *ctx, const DesktopLayout *layout);

/**
 * @brief Draw the clock a glyph at a time, on a desktop whose clock_pitch is set, and nothing
 * otherwise.
 *
 * Each digit takes clock_pitch and the colon clock_colon_pitch, narrower than the font's own
 * advance, so a clock at the one size its font renders cleanly fits a space too narrow for it at
 * normal spacing. The whole time sits centred in the clock zone's rect.
 *
 * @param ctx The graphics context.
 * @param layout The active desktop layout.
 */
void widgets_draw_spaced_clock(GContext *ctx, const DesktopLayout *layout);

/**
 * @brief Draw the glyph or the name of what each slot shows.
 *
 * @param ctx The graphics context.
 * @param layout The active desktop layout.
 */
void widgets_draw_labels(GContext *ctx, const DesktopLayout *layout);

/** @} */
