/**
 * @file settings_schema.h
 * @brief Ways to read the Gridlock settings schema.
 *
 * @ingroup gridlock_settings
 */
#pragma once
#include "system/settings/settings.h"
#include "engine/layouts.h" // GridlockBlock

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
 * @brief Checks if a module type is present anywhere in the current layout.
 *
 * @param type The module type.
 * @return True if the module is present.
 */
bool gridlock_has_module(uint8_t type);

/**
 * @brief Whether a module is placed in *any* layout, day, night, or Quiet Time.
 *
 * For the things that should not stop just because another layout is showing. The calendar
 * reminders are the case that matters: gating them on the layout on screen would silence every
 * overnight reminder for anyone whose night grid has no Calendar panel, which is exactly the hours
 * an early meeting needs one. Drawing still asks gridlock_has_module, which is about what is on
 * screen right now.
 *
 * @param type A ModuleType.
 * @return True when any layout places it.
 */
bool mosaic_places_module(uint8_t type);

/**
 * @brief The theme the face draws in, which is the one the layout on screen was saved with.
 *
 * A night or Quiet Time layout the phone has sent no theme for takes the day's.
 *
 * @return A theme from theme.h.
 */
uint8_t mosaic_theme(void);

/**
 * @brief When the night layout takes over.
 *
 * @return A NightSchedMode.
 */
uint8_t gridlock_night_mode(void);

/**
 * @brief When the night window opens, from the user's own setting.
 *
 * @return Minutes past midnight, on the half hour.
 */
int gridlock_night_start_min(void);

/**
 * @brief And when it closes.
 *
 * @return Minutes past midnight, on the half hour.
 */
int gridlock_night_end_min(void);

/**
 * @brief Whether there is a night layout worth switching to, rather than an empty or junk one.
 *
 * @return True when the night layout names at least one real panel.
 */
bool gridlock_night_layout_set(void);

/**
 * @brief Tell whatever draws a system reading that one moved.
 *
 * The shared layout switch calls this when Quiet Time flips without changing the layout. It sits
 * with the face because the two faces name that repaint tag differently.
 */
void gridlock_mark_system_dirty(void);

/**
 * @brief Gets the window ready before the shared layout switch rebuilds the engine, which on this face is
 * its background, since the new layout can have its own theme.
 */
void gridlock_before_rebuild(void);

/**
 * @brief And whether there is a Quiet Time one, on the same test.
 *
 * @return True when the Quiet Time layout names at least one real panel.
 */
bool gridlock_quiet_layout_set(void);

/**
 * @brief Which layout is being drawn.
 *
 * @return A Role.
 */
uint8_t gridlock_active_layout_role(void);

/**
 * @brief Pick which layout the face draws from. In memory only, so no stored layout moves.
 *
 * @param role A Role. Anything out of range is ignored and the current one stays.
 */
void gridlock_set_active_layout_role(uint8_t role);

/**
 * @brief One module's custom colours, plus a flag per channel saying whether it was set.
 *
 * A channel the user never picked keeps its flag false so the engine leaves it mono. The
 * subtitle caption follows the accent unless its own colour is set.
 */
typedef struct
{
    uint8_t accent_set : 1, value_set : 1, icon_set : 1, subtitle_set : 1;
    GColor  accent, value, icon, subtitle;
} GridlockCustomColor;

/**
 * @brief The custom colours chosen for a module type on the config page.
 *
 * Only meaningful under THEME_CUSTOM. Reads from the companion colour key.
 *
 * @param module The module type (a ModuleType value).
 * @return The module's colours and which channels were set.
 */
GridlockCustomColor gridlock_custom_color(uint8_t module);

/**
 * @brief Whether a module's header strip should be hidden (the no-header variant).
 *
 * Per module type and size, set from the "Header" toggle in the module appearance editor so a
 * module placed at two sizes can keep its header on one and drop it on the other. Read in
 * every theme (unlike the custom colours, which only apply under THEME_CUSTOM).
 *
 * @param module The module type (a ModuleType value).
 * @param size The placement size to read the flag for.
 * @return True to draw the module without its header.
 */
bool gridlock_module_headerless(uint8_t module, ModuleSize size);

/**
 * @brief Whether a module's outer border should be hidden (the frameless variant).
 *
 * Per module type and size, set from the "Border" toggle in the module appearance editor. Read
 * in every theme (unlike the custom colours, which only apply under THEME_CUSTOM).
 *
 * @param module The module type (a ModuleType value).
 * @param size The placement size to read the flag for.
 * @return True to draw the module without its outer outline.
 */
bool gridlock_module_borderless(uint8_t module, ModuleSize size);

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
uint8_t gridlock_wind_show(void);
/// number of Analog Face styles (0 classic round, then the rectangular and round dials)
#define GRIDLOCK_ANALOG_STYLE_COUNT 9
uint8_t gridlock_analog_style(void); ///< Analog Face Style pick (0 classic round, 1 to 8 the other dials)
/// Panel Style pick (0 Classic, 1 Rounded). indexes the panel_styles table the grid engine frames with
uint8_t gridlock_panel_style(void);
/**
 * @brief The Header Font pick, which font the panel headers draw with.
 *
 * @return An index into the header_fonts table.
 */
uint8_t gridlock_header_font(void);
uint8_t gridlock_hourly_vibe(void); ///< VibeChoice buzzed at the top of each hour (VIBE_NONE is off)
uint8_t gridlock_week_start(void); ///< first day of the week for the calendar panels (0 Sunday, 1 Monday)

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
bool gridlock_distance_in_miles(void); ///< true when the Distance panel shows miles

/**
 * @brief Turns a km/h wind speed into whatever unit the user picked in the config.
 *
 * @param kmh The wind speed in km/h.
 * @return The same speed in the chosen unit.
 */
int gridlock_wind_value(int kmh);

/**
 * @brief The short label for the user's chosen wind unit.
 *
 * @return One of "KM/H" "MPH" "KTS" or "M/S".
 */
const char *gridlock_wind_unit_label(void);

/**
 * @brief The trailing unit label for the user's chosen temperature unit.
 *
 * @return "°C" or "°F".
 */
const char *gridlock_temp_unit_label(void);
/** @} */

/**
 * @brief Whether an alternate time zone is picked at all.
 *
 * The setting is empty until the wearer picks a zone, and empty again once they clear the picker.
 * Only index 0 holds a zone.
 *
 * @param index Which alternate zone to read. There is one, so this is 0.
 * @return True when a zone is set.
 */
bool gridlock_time_zone_is_set(uint8_t index);

/**
 * @brief How far the alternate time zone runs from UTC.
 *
 * The setting arrives from the config page as "offset,name", so this is the number in front of the
 * first comma. Only index 0 holds a zone, and any other index reads as zero.
 *
 * @param index Which alternate zone to read. There is one, so this is 0.
 * @return Minutes ahead of UTC, negative behind it, or 0 when no zone is set.
 */
int16_t gridlock_time_zone_offset_minutes(uint8_t index);

/**
 * @brief The alternate time zone's name, for the panel header.
 *
 * Everything after the first comma of the setting, which the caller cuts down to fit. Only index 0
 * holds a zone, and any other index reads as empty.
 *
 * @param index Which alternate zone to read. There is one, so this is 0.
 * @return The name, or "" when there is none. Never NULL.
 */
const char *gridlock_time_zone_name(uint8_t index);

/**
 * @brief Writes a clock time in whatever 12/24 hour style the user picked.
 *
 * The hour is 0 to 23. System default follows the watch, 12 hour comes with or without a
 * leading zero, and 24 hour is always two digits. This is the one place that decision
 * lives so the clock, the big date bar, and the sunrise and sunset panels all agree.
 *
 * @param out The buffer to write into.
 * @param n The size of the buffer.
 * @param hour24 The hour from 0 to 23.
 * @param minute The minute from 0 to 59.
 * @return True when the written time is a 12 hour one, so the caller can add AM or PM.
 */
bool gridlock_format_clock(char *out, size_t n, int hour24, int minute);

/**
 * @brief Whether the clock reads as 24 hour, following the same rule gridlock_format_clock
 * uses. Handy for a bare hour label that wants to match the clock style without a colon.
 *
 * @return True for a 24 hour clock, false for a 12 hour one.
 */
bool gridlock_clock_is_24h(void);

/**
 * @brief Sets the layout in memory only (it is not saved). The dev harness uses this to
 * force a layout without going through the config page.
 *
 * @param layout A LAYOUT wire string ("module,row,col,w,h;...").
 */
void gridlock_set_layout(const char *layout);

/**
 * @brief Sets the custom colours string in memory only (it is not saved). The long text channel
 * calls it with the colours a save brings, and the save after it writes the two blobs. The dev
 * harness uses it to flip per-module colours and header/border on/off without the config page.
 *
 * @param value An APPEARANCE_CUSTOM_COLORS wire string: the "~3" sparse form ("~3", the 5-char
 *              colour records, "|", then the 3-char flag records), or "0" for none. Anything
 *              else carries no records and leaves every module plain.
 */
void gridlock_set_custom_colors(const char *value);

/**
 * @brief Rebuilds the combined APPEARANCE_CUSTOM_COLORS wire string from the two persisted sections.
 *
 * The inverse of gridlock_set_custom_colors. The long text channel uses it to send the phone the
 * single "~3 colours | flags" string in the settings reply, even though the watch stores the two
 * halves separately. It also checks a save against it, so colours that did not move cost nothing.
 *
 * @param out Buffer that receives the combined string.
 * @param n Size of out.
 */
void gridlock_get_custom_colors(char *out, size_t n);

/** @} */
