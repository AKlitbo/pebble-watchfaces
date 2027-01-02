/**
 * @file settings_schema.h
 * @brief sidereel's settings schema and its face-only reads.
 *
 * It sits at version 1 with no migration behind it. The shared fields go through
 * settings_u8/settings_str as usual. The face colours, the layouts, and the other settings the
 * framework has no entry for get named accessors here instead.
 *
 * @ingroup watchface-sidereel
 */
#pragma once
#include <pebble.h>

#include "system/settings/settings.h"
#include "panel-kit/layout/layout_switch.h" // the layout on screen and its theme, which the panels ask for along with the rest
#include "panel-kit/readings/units.h"
#include "screen/reel_style.h"

/**
 * @addtogroup watchface-sidereel
 * @{
 */

/**
 * @brief Gets the settings schema for this face.
 *
 * @return A pointer to the schema.
 */
const SettingsSchema *sidereel_settings_schema(void);

/**
 * @brief Whether the four colours below paint over the running theme's chrome.
 *
 * @return True to use them, false to leave every theme as it comes.
 */
bool sidereel_face_colors(void);

/**
 * @brief Whether the reel jumps to each new minute rather than scrolling to it.
 *
 * @return True when the wearer turned Reduce Motion on.
 */
bool sidereel_reduce_motion(void);

/**
 * @brief Whether the reel also jumps at low battery while the watch is off the charger.
 *
 * @return True unless the wearer turned Rest on Low Battery off.
 */
bool sidereel_low_battery_rest(void);

/**
 * @brief The reel style of the layout on screen.
 *
 * The night and Quiet Time layouts each keep a style of their own, or follow the day's.
 *
 * @return The style.
 */
ReelStyle sidereel_reel_style(void);

/**
 * @brief The hour pointer's fill.
 *
 * @return The picked colour.
 */
GColor sidereel_pointer_color(void);

/**
 * @brief The hour digits and status glyphs on the pointer.
 *
 * @return The picked colour.
 */
GColor sidereel_pointer_ink(void);

/**
 * @brief The reel panel and the perforated strip beside it.
 *
 * @return The picked colour.
 */
GColor sidereel_reel_color(void);

/**
 * @brief The minute digits on the reel.
 *
 * @return The picked colour.
 */
GColor sidereel_reel_ink(void);

/**
 * @brief Sets the layout in memory only (it is not saved). The dev harness uses this to force a
 * layout without going through the config page.
 *
 * @param layout A LAYOUT wire string ("module,row,col,w,h;...").
 */
void sidereel_set_layout(const char *layout);

// --- what the shared panel bodies ask their face for ---
// declared under the names those files already call, so a panel from core needs no edit
/**
 * @brief How the weather panels show the wind's direction.
 *
 * @return A WindShow.
 */
uint8_t panel_kit_wind_show(void);
/**
 * @brief The first day of the week for the panels that count from it.
 *
 * @return 0 for Sunday, 1 for Monday.
 */
uint8_t panel_kit_week_start(void);

/** @} */
