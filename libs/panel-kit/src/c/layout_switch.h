/**
 * @file layout_switch.h
 * @brief Keeps the layout on screen in step with whatever should be bringing it in.
 *
 * A panel-kit face holds three layouts and this decides which one is showing. Two things can ask for
 * one: the night schedule, and Quiet Time. The framework's role switch (system/role/role_switch.h) reads the
 * clock, the sun, and the watch's own Quiet Time setting and picks the role. What is here is the layouts each
 * role shows, and telling the engine to rebuild on the few minutes a day the answer actually changes.
 *
 * The night and Quiet Time layouts are saved here, each under its own key. The face keeps the day one in its
 * own settings and hands it over through panel_kit_day_layout. Its persist_keys.h gives the keys, the versions,
 * and how long a layout can be.
 *
 * @ingroup lib-panel-kit
 */
#pragma once
#include <pebble.h>

#include "system/settings/settings.h"

/**
 * @addtogroup lib-panel-kit
 * @{
 */

/**
 * @brief The night layout's schema, with Quiet Time's and then the two custom colours ones behind it. The face
 * chains it after the last of its own.
 */
extern const SettingsSchema panel_kit_night_schema;

/**
 * @brief The layout on screen. A night or Quiet Time one only counts while it names at least one real panel, so
 * a cleared or corrupt one falls back to the day's rather than showing an empty screen.
 *
 * @return The layout's wire string ("module,row,col,w,h;..."), never NULL.
 */
const char *panel_kit_layout(void);

/**
 * @brief The theme the face draws in, which is the one the layout on screen was saved with.
 *
 * A night or Quiet Time layout the phone has sent no theme for takes the day's.
 *
 * @return A theme from theme.h.
 */
uint8_t panel_kit_theme(void);

/**
 * @brief Whether a module is placed in *any* layout, day, night, or Quiet Time.
 *
 * For the things that should not stop just because another layout is showing. The calendar
 * reminders are the case that matters: gating them on the layout on screen would silence every
 * overnight reminder for anyone whose night grid has no Calendar panel, which is exactly the hours
 * an early meeting needs one.
 *
 * @param type A ModuleType.
 * @return True when any layout places it.
 */
bool panel_kit_places_module(uint8_t type);

/**
 * @brief Settle on a layout before the first paint.
 *
 * Call after settings_init (and after the dev overrides) but before engine_init, so a watchface
 * launched at midnight comes up on the night layout rather than flashing the day one first.
 */
void layout_switch_init(void);

/**
 * @brief Re-check after the config page has been through.
 *
 * Call as the first thing in the settings-changed handler: it only moves the role, and the rebuild
 * that handler already does then builds the right grid.
 */
void layout_switch_settings_changed(void);

/**
 * @brief Re-check on the minute tick, and on a fresh weather reading.
 *
 * Rebuilds the engine itself, but only on the few minutes a day the answer actually changes.
 * Weather matters here as well as the clock: a sunset that arrives mid-evening can mean the layout
 * should already have changed, and waiting up to a minute for the next tick would show.
 *
 * Quiet Time is read here too. The SDK offers no way to be told when it flips, so the minute tick
 * is the only place to notice, which also caps how long a panel showing it can read the old value.
 */
void layout_switch_tick(void);

// --- what each face answers ---

/**
 * @brief The day layout, which the face keeps in its own settings.
 *
 * @return The wire string, never NULL.
 */
const char *panel_kit_day_layout(void);

/**
 * @brief Gets the window ready just before a layout swap rebuilds the engine. The face paints its background for
 * the new layout's theme, and stops anything that holds a layer the rebuild is about to destroy.
 */
void panel_kit_before_rebuild(void);

/** @} */
