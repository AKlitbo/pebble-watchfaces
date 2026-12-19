/**
 * @file settings_schema.h
 * @brief Ways to read the Gridlock settings schema.
 *
 * @ingroup gridlock_settings
 */
#pragma once
#include "system/settings/settings.h"
#include "engine/layouts.h" // GridlockBlock
#include "mosaic/layout_switch.h" // the layout on screen and its theme, which the panels ask for along with the rest
#include "mosaic/units.h"

/**
 * @addtogroup gridlock_settings
 * @{
 */

/**
 * @brief This face's storage schema (its own key and its own version).
 *
 * @return The schema to hand to settings_init.
 */
const SettingsSchema *gridlock_settings_schema(void);

/**
 * @brief How many placed blocks the current layout has.
 *
 * @return The block count (0 to GRIDLOCK_MAX_CELLS).
 */
uint8_t gridlock_block_count(void);

/**
 * @brief One placed block of the current layout.
 *
 * @param index The block index (0 to gridlock_block_count()-1).
 * @return The block, or NULL when the index is out of range.
 */
const GridlockBlock *gridlock_block(uint8_t index);

/**
 * @brief The face's own settings, with a menu choice turned into its real value. The daily goals are
 * the framework's, read with goals_steps(settings_u8(SETTING_GOAL_STEPS)) and the like.
 * @{
 */
/**
 * @brief Which HRV bursts count for the main reading: not walking, only still, or any.
 *
 * @return An HrvCount.
 */
uint8_t gridlock_hrv_count(void);

/**
 * @brief The most the wrist may move for an HRV burst to be still.
 *
 * @return The limit, in milli-g a sample.
 */
int gridlock_hrv_still_mg(void);

/**
 * @brief The steps through an HRV burst that make it a walk.
 *
 * @return The step count.
 */
int gridlock_hrv_walk_steps(void);

/**
 * @brief The beat gaps an HRV burst leaves out at its start while the sensor settles.
 *
 * @return The gap count, from 1 to 20.
 */
int gridlock_hrv_settle_gaps(void);

/**
 * @brief How the weather panels show the wind's direction.
 *
 * @return A WindShow.
 */
uint8_t mosaic_wind_show(void);
/// number of Analog Face styles (0 classic round, then the rectangular and round dials)
#define GRIDLOCK_ANALOG_STYLE_COUNT 9
uint8_t gridlock_analog_style(void); ///< Analog Face Style pick (0 classic round, 1 to 8 the other dials)

uint8_t gridlock_hourly_vibe(void); ///< VibeChoice buzzed at the top of each hour (VIBE_NONE is off)
uint8_t mosaic_week_start(void); ///< first day of the week for the calendar panels (0 Sunday, 1 Monday)

/**
 * @brief Which event reminders fire. The buzz pattern for each is a separate setting.
 */
typedef enum
{
    CAL_VIBE_MODE_NONE       = 0, ///< no event reminders
    CAL_VIBE_MODE_15_5_START = 1, ///< 15 min, 5 min, and on start
    CAL_VIBE_MODE_5_START    = 2, ///< 5 min and on start
    CAL_VIBE_MODE_START      = 3, ///< on start only
    CAL_VIBE_MODE_COUNT
} CalendarVibeMode;

uint8_t gridlock_calendar_vibe_mode(void);  ///< which event reminders fire (a CalendarVibeMode)
uint8_t gridlock_calendar_vibe_15min(void); ///< VibeChoice for the 15-min-before reminder
uint8_t gridlock_calendar_vibe_5min(void);  ///< VibeChoice for the 5-min-before reminder
uint8_t gridlock_calendar_vibe_start(void); ///< VibeChoice for the on-start reminder
/** @} */

/**
 * @brief Sets the layout in memory only (it is not saved). The dev harness uses this to
 * force a layout without going through the config page.
 *
 * @param layout A LAYOUT wire string ("module,row,col,w,h;...").
 */
void gridlock_set_layout(const char *layout);

/** @} */
