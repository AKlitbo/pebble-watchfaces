/**
 * @file settings_schema.c
 * @brief Gridlock settings schema.
 *
 * Settings are split into per-domain blobs, each under its own persist key so a domain grows on its
 * own without disturbing the rest. The layout is one compact string put together by the settings
 * page. Each block is a chunk split off by a semicolon. Inside a chunk the values are split
 * by commas: "module,row,col,w,h". It gets parsed once into a small cache that the block
 * accessors read. Goals stay as plain selects.
 *
 * @ingroup gridlock_settings
 */
#include "settings_schema.h"
#include "persist_keys.h"
#include "system/settings/settings_catalog.h"
#include "system/settings/setting_values.h"
#include "engine/layouts.h"
#include "mosaic/theme.h"
#include "mosaic/engine/catalog.h"
#include "mosaic/draw/header_fonts.h" // HEADER_FONT_COUNT for the header font enum bound
#include "mosaic/draw/wind_arrow.h" // WIND_SHOW_COUNT for the wind direction enum bound
#include "mosaic/draw/panel_styles.h" // PANEL_STYLE_COUNT for the panel style enum bound
#include "mosaic/layout_places.h"

#include <pebble.h>
#include <stddef.h>
#include <string.h>

// --- persist keys and versions ---
//
// settings are split into small per-domain blobs, each under its own persist key with its own
// version byte. a domain grows on its own: append a field to its struct, bump only that
// domain's version, and an older (shorter) saved blob short-reads into the current struct so
// the new trailing field keeps its default while every existing field survives. never reorder,
// retype, or resize a field already in a struct. the static asserts below freeze each size so a
// stray change breaks the build instead of watches in the field. the persist keys themselves
// live in persist_keys.h so every key across the face sits in one place
//
// each schema's SETTINGS_BLOB carries the blob's size in its first release, written as a number.
// it never moves when a field is appended, so an older short blob still short-reads instead of
// being turned away and reset
#define GRIDLOCK_CORE_VERSION 3
#define GRIDLOCK_CORE_SIZE    132
// the first core blob was version, theme, and layout[128], 130 bytes, before header_font and
// panel_style were appended

#define GRIDLOCK_WEATHER_VERSION 2
#define GRIDLOCK_WEATHER_SIZE    4
// the first weather blob was 3 bytes, before wind_show was appended

#define GRIDLOCK_HEALTH_VERSION 3
#define GRIDLOCK_HEALTH_SIZE    13
// the first health blob was 9 bytes, before the four HRV settings were appended

// the Goal Met Vibe rides its own key, not the health blob: the pick and the custom pattern are
// short strings (the dropdown value is either a marker or a comma list of milliseconds), too big
// and too variable to sit in the fixed health struct. so they get a storage blob of their own
#define GRIDLOCK_GOAL_VIBE_VERSION    1
#define GRIDLOCK_GOAL_VIBE_PICK_LEN   64  ///< the longest preset dropdown value plus room to spare
#define GRIDLOCK_GOAL_VIBE_CUSTOM_LEN 122 ///< the config caps the input at 120 characters
#define GRIDLOCK_GOAL_VIBE_SIZE       (1 + GRIDLOCK_GOAL_VIBE_PICK_LEN + GRIDLOCK_GOAL_VIBE_CUSTOM_LEN)

#define GRIDLOCK_CLOCK_VERSION 3
#define GRIDLOCK_CLOCK_SIZE    52
// the first clock blob was 50 bytes, before hourly_vibe and week_start were appended

#define GRIDLOCK_BLUETOOTH_VERSION 1
#define GRIDLOCK_BLUETOOTH_SIZE    4

// analog face style rides its own key so the picker can grow (more dials, per-style extras)
// without touching the core blob
#define GRIDLOCK_ANALOG_VERSION 1
#define GRIDLOCK_ANALOG_SIZE    2

#define GRIDLOCK_CALENDAR_VERSION 2
#define GRIDLOCK_CALENDAR_SIZE    6
// the first calendar blob was 2 bytes, before the event reminder fields were appended

/// default layout that matches the settings page's default. one block per entry, "module,row,col,w,h"
#define GRIDLOCK_DEFAULT_LAYOUT "2,0,0,2,2;12,0,2,2,1;13,1,2,2,1;1,2,0,4,1;3,3,0,2,2;6,3,2,2,2"

/**
 * @addtogroup gridlock_settings
 * @{
 */

// --- the per-domain settings structs, each with the version byte first ---

/** @brief Core face settings: theme, the block layout string, and the header font and panel style. */
typedef struct GridlockCore
{
    uint8_t version;
    uint8_t theme;
    char    layout[MOSAIC_LAYOUT_LEN]; ///< "module,row,col,w,h;..." with one entry per placed block
    uint8_t header_font; ///< Header Font pick (index into the header_fonts table)
    uint8_t panel_style; ///< Panel Style pick (index into the panel_styles table)
} GridlockCore;
_Static_assert(sizeof(GridlockCore) == GRIDLOCK_CORE_SIZE, "core blob size is frozen; fields append only");

/** @brief Weather settings. */
typedef struct GridlockWeather
{
    uint8_t version;
    uint8_t temperature_unit;
    uint8_t wind_unit;
    uint8_t wind_show; ///< a WindShow: an arrow either way round, or the compass letters
} GridlockWeather;
_Static_assert(sizeof(GridlockWeather) == GRIDLOCK_WEATHER_SIZE, "weather blob size is frozen; fields append only");

/** @brief Health settings: goals and the step and distance readouts. */
typedef struct GridlockHealth
{
    uint8_t version;
    uint8_t steps_mode;
    uint8_t distance_unit;
    // goals, each stored as the menu choice and turned into a value by the framework's goals.h
    uint8_t goal_steps;
    uint8_t goal_calories;
    uint8_t goal_sleep;
    uint8_t goal_active;
    uint8_t goal_hr;
    uint8_t goal_distance;
    uint8_t hrv_count;  ///< which HRV bursts count, an HrvCount
    uint8_t hrv_still;  ///< the still limit, as the menu choice
    uint8_t hrv_walk;   ///< the steps that make a walk, as the menu choice
    uint8_t hrv_settle; ///< the beat gaps each burst leaves out while the sensor settles, as the menu choice
} GridlockHealth;
_Static_assert(sizeof(GridlockHealth) == GRIDLOCK_HEALTH_SIZE, "health blob size is frozen; fields append only");

/** @brief Clock settings: date and time formats and the extra time zone. */
typedef struct GridlockClock
{
    uint8_t version;
    char    date_format[16];
    uint8_t time_format;
    char    time_zone_offset_1[32]; ///< "offset,name"
    uint8_t hourly_vibe; ///< VibeChoice fired at the top of each hour (VIBE_NONE is off)
    uint8_t week_start;  ///< 0 starts the week on Sunday and 1 on Monday
} GridlockClock;
_Static_assert(sizeof(GridlockClock) == GRIDLOCK_CLOCK_SIZE, "clock blob size is frozen; fields append only");

/** @brief Bluetooth settings: the icon and the connect and disconnect vibes. */
typedef struct GridlockBluetooth
{
    uint8_t version;
    bool    bluetooth_icon;
    uint8_t vibe_connect;
    uint8_t vibe_disconnect;
} GridlockBluetooth;
_Static_assert(sizeof(GridlockBluetooth) == GRIDLOCK_BLUETOOTH_SIZE, "bluetooth blob size is frozen; fields append only");

/** @brief Analog face settings: which dial an Analog Clock panel draws. */
typedef struct GridlockAnalog
{
    uint8_t version;
    uint8_t style; ///< Analog Face Style pick (0 classic round, 1..8 the other dials)
} GridlockAnalog;
_Static_assert(sizeof(GridlockAnalog) == GRIDLOCK_ANALOG_SIZE, "analog blob size is frozen; fields append only");

/** @brief Calendar settings: the buzzes before an event. */
typedef struct GridlockCalendar
{
    uint8_t version;
    uint8_t spare;         ///< nothing reads it. it holds the place of a byte that saved blobs have
    uint8_t vibe_15min;    ///< VibeChoice for the 15-min-before reminder
    uint8_t vibe_5min;     ///< VibeChoice for the 5-min-before reminder
    uint8_t vibe_start;    ///< VibeChoice for the on-start reminder
    uint8_t vibe_mode;     ///< which reminders fire (a CalendarVibeMode, CAL_VIBE_MODE_NONE is off)
} GridlockCalendar;
_Static_assert(sizeof(GridlockCalendar) == GRIDLOCK_CALENDAR_SIZE, "calendar blob size is frozen; fields append only");

/** @brief Goal Met Vibe: the dropdown pick and the custom pattern, both short strings. */
typedef struct GridlockGoalVibe
{
    uint8_t version;
    char    pick[GRIDLOCK_GOAL_VIBE_PICK_LEN];     ///< a marker (empty/S/L/D/C) or a comma list of milliseconds
    char    custom[GRIDLOCK_GOAL_VIBE_CUSTOM_LEN]; ///< the user's own comma list, used when the pick is Custom
} GridlockGoalVibe;
_Static_assert(sizeof(GridlockGoalVibe) == GRIDLOCK_GOAL_VIBE_SIZE, "goal vibe blob size is frozen; fields append only");

static GridlockCore      s_core;
static GridlockWeather   s_weather;
static GridlockHealth    s_health;
static GridlockClock     s_clock;
static GridlockBluetooth s_bluetooth;
static GridlockAnalog    s_analog;
static GridlockCalendar  s_calendar;
static GridlockGoalVibe  s_goal_vibe;

// the top of still for an HRV burst, in milli-g a sample at 10 Hz
static const int16_t s_hrv_still_limits[] = {30, 40, 50, 60, 80, 100, 150, 200};
// the steps through an HRV burst that make it a walk
static const int16_t s_hrv_walk_steps[] = {5, 10, 15, 20, 30};
// the beat gaps an HRV burst leaves out at its start while the sensor settles. the store holds a
// count from 1 to 20, and 10 is its own default. the page's HRV_SETTLE_GAPS has to match this table,
// and config.spec.ts checks the two
static const int16_t s_hrv_settle_gaps[] = {3, 5, 8, 10, 12, 15, 20};

/// face-only enum field. rides its own message key and is read straight off its owning struct
#define FACE_ENUM(owner, member, key, count, dflt) \
    { .id = SETTING_COUNT, .message_key = &MESSAGE_KEY_##key, .type = SETTING_ENUM_U8, \
      .offset = offsetof(owner, member), .enum_count = (count), .default_num = (dflt) }

// --- core (key 1) ---
static const SettingField s_core_fields[] = {
    // the page picks a theme in its layout list rather than a select, so the build has no count of the page's to
    // check this one against. library.spec.ts checks the two lists
    { .id = SETTING_THEME, .message_key = &MESSAGE_KEY_APPEARANCE_THEME, .type = SETTING_ENUM_U8,
      .offset = offsetof(GridlockCore, theme), .enum_count = THEME_COUNT, .default_num = THEME_MONO },
    { .id = SETTING_COUNT, .message_key = &MESSAGE_KEY_LAYOUT, .type = SETTING_CSTRING,
      .offset = offsetof(GridlockCore, layout), .size = sizeof(s_core.layout),
      .default_str = GRIDLOCK_DEFAULT_LAYOUT },
    // the page's count is held to the header font table, so a choice the page offers always has a font
    FACE_ENUM(GridlockCore, header_font, APPEARANCE_HEADER_FONT,
              SETTINGS_COUNT_CHECKED(APPEARANCE_HEADER_FONT, HEADER_FONT_COUNT), SETTINGS_DEFAULT(APPEARANCE_HEADER_FONT)),
    FACE_ENUM(GridlockCore, panel_style, APPEARANCE_PANEL_STYLE, PANEL_STYLE_COUNT, 0),
};

// --- weather (key 3) ---
static const SettingField s_weather_fields[] = {
    KNOWN_TEMPERATURE_UNIT(offsetof(GridlockWeather, temperature_unit)),
    KNOWN_WIND_UNIT(offsetof(GridlockWeather, wind_unit)),
    FACE_ENUM(GridlockWeather, wind_show, WEATHER_WIND_DIRECTION,
              SETTINGS_COUNT_CHECKED(WEATHER_WIND_DIRECTION, WIND_SHOW_COUNT), WIND_SHOW_FROM),
};

// --- health (key 4) ---
static const SettingField s_health_fields[] = {
    KNOWN_STEPS_MODE(offsetof(GridlockHealth, steps_mode)),
    KNOWN_DISTANCE_UNIT(offsetof(GridlockHealth, distance_unit)),
    // the goals are the catalogue's entries, so the panels and vibe_goal read them by setting id
    KNOWN_GOAL_STEPS(offsetof(GridlockHealth, goal_steps)),
    KNOWN_GOAL_CALORIES(offsetof(GridlockHealth, goal_calories)),
    KNOWN_GOAL_SLEEP(offsetof(GridlockHealth, goal_sleep)),
    KNOWN_GOAL_ACTIVE(offsetof(GridlockHealth, goal_active)),
    KNOWN_GOAL_HR(offsetof(GridlockHealth, goal_hr)),
    KNOWN_GOAL_DISTANCE(offsetof(GridlockHealth, goal_distance)),
    FACE_ENUM(GridlockHealth, hrv_count, HEALTH_HRV_COUNT, 3, 0),
    FACE_ENUM(GridlockHealth, hrv_still, HEALTH_HRV_STILL, ARRAY_LENGTH(s_hrv_still_limits), 3),
    FACE_ENUM(GridlockHealth, hrv_walk, HEALTH_HRV_WALK, ARRAY_LENGTH(s_hrv_walk_steps), 1),
    FACE_ENUM(GridlockHealth, hrv_settle, HEALTH_HRV_SETTLE, ARRAY_LENGTH(s_hrv_settle_gaps), 3),
};

// --- goal vibe (key 11) ---
// both ride as plain strings. the dropdown value is the pick (a marker or a comma list of
// milliseconds), and the input holds the user's own comma list for when the pick is Custom
static const SettingField s_goal_vibe_fields[] = {
    KNOWN_GOAL_VIBE(GridlockGoalVibe, pick),
    KNOWN_GOAL_VIBE_CUSTOM(GridlockGoalVibe, custom),
};

// --- clock (key 5) ---
static const SettingField s_clock_fields[] = {
    KNOWN_DATE_FORMAT(GridlockClock, date_format),
    { .id = SETTING_TIME_FORMAT, .message_key = &MESSAGE_KEY_CLOCK_TIME_FORMAT,
      .type = SETTING_ENUM_U8, .offset = offsetof(GridlockClock, time_format),
      .enum_count = TIME_FORMAT_COUNT, .affects_layout = true, .default_num = 0 },
    { .id = SETTING_COUNT, .message_key = &MESSAGE_KEY_CLOCK_TIMEZONE_1, .type = SETTING_CSTRING,
      .offset = offsetof(GridlockClock, time_zone_offset_1), .size = sizeof(s_clock.time_zone_offset_1),
      .default_str = "" },
    FACE_ENUM(GridlockClock, hourly_vibe, CLOCK_HOURLY_VIBE, VIBE_COUNT, 0),
    FACE_ENUM(GridlockClock, week_start, CLOCK_WEEK_START, 2, 0),
};

// --- bluetooth (key 6) ---
static const SettingField s_bluetooth_fields[] = {
    KNOWN_BLUETOOTH_ICON(offsetof(GridlockBluetooth, bluetooth_icon)),
    KNOWN_BLUETOOTH_VIBE_CONNECT(offsetof(GridlockBluetooth, vibe_connect)),
    KNOWN_BLUETOOTH_VIBE_DISCONNECT(offsetof(GridlockBluetooth, vibe_disconnect)),
};

// --- analog face (key 9) ---
static const SettingField s_analog_fields[] = {
    // 0 classic round (default) then four rectangular and four other round faces
    FACE_ENUM(GridlockAnalog, style, APPEARANCE_ANALOG_STYLE, GRIDLOCK_ANALOG_STYLE_COUNT, 0),
};

// --- calendar (key 10) ---
static const SettingField s_calendar_fields[] = {
    // the mode picks which reminders fire and defaults to None so nobody gets buzzed until they
    // opt in. the per-reminder patterns keep sensible defaults for when they turn one on
    FACE_ENUM(GridlockCalendar, vibe_mode,  CALENDAR_VIBE_MODE,  CAL_VIBE_MODE_COUNT, 0),
    FACE_ENUM(GridlockCalendar, vibe_15min, CALENDAR_VIBE_15MIN, VIBE_COUNT, VIBE_SHORT),
    FACE_ENUM(GridlockCalendar, vibe_5min,  CALENDAR_VIBE_5MIN,  VIBE_COUNT, VIBE_DOUBLE),
    FACE_ENUM(GridlockCalendar, vibe_start, CALENDAR_VIBE_START, VIBE_COUNT, VIBE_LONG),
};

// the schemas are chained tail first so each .companion points at an already-defined link.
// each key loads independently, so the order carries no meaning beyond the forward reference. the
// shared ones, which are the night and Quiet Time layouts and the custom colours, go on the end
static const SettingsSchema s_calendar_schema = {
    .key = GRIDLOCK_CALENDAR_KEY,
    .version = GRIDLOCK_CALENDAR_VERSION,
    SETTINGS_BLOB(s_calendar, 2),
    .fields = s_calendar_fields,
    .field_count = ARRAY_LENGTH(s_calendar_fields),
    .migrate = NULL,
    .companion = &mosaic_night_schema,
};

static const SettingsSchema s_analog_schema = {
    .key = GRIDLOCK_ANALOG_KEY,
    .version = GRIDLOCK_ANALOG_VERSION,
    SETTINGS_BLOB(s_analog, 2),
    .fields = s_analog_fields,
    .field_count = ARRAY_LENGTH(s_analog_fields),
    .migrate = NULL,
    .companion = &s_calendar_schema,
};

static const SettingsSchema s_bluetooth_schema = {
    .key = GRIDLOCK_BLUETOOTH_KEY,
    .version = GRIDLOCK_BLUETOOTH_VERSION,
    SETTINGS_BLOB(s_bluetooth, 4),
    .fields = s_bluetooth_fields,
    .field_count = ARRAY_LENGTH(s_bluetooth_fields),
    .migrate = NULL,
    .companion = &s_analog_schema,
};

static const SettingsSchema s_clock_schema = {
    .key = GRIDLOCK_CLOCK_KEY,
    .version = GRIDLOCK_CLOCK_VERSION,
    SETTINGS_BLOB(s_clock, 50),
    .fields = s_clock_fields,
    .field_count = ARRAY_LENGTH(s_clock_fields),
    .migrate = NULL,
    .companion = &s_bluetooth_schema,
};

static const SettingsSchema s_health_schema = {
    .key = GRIDLOCK_HEALTH_KEY,
    .version = GRIDLOCK_HEALTH_VERSION,
    SETTINGS_BLOB(s_health, 9),
    .fields = s_health_fields,
    .field_count = ARRAY_LENGTH(s_health_fields),
    .migrate = NULL,
    .companion = &s_clock_schema,
};

static const SettingsSchema s_weather_schema = {
    .key = GRIDLOCK_WEATHER_KEY,
    .version = GRIDLOCK_WEATHER_VERSION,
    SETTINGS_BLOB(s_weather, 3),
    .fields = s_weather_fields,
    .field_count = ARRAY_LENGTH(s_weather_fields),
    .migrate = NULL,
    .companion = &s_health_schema,
};

static const SettingsSchema s_goal_vibe_schema = {
    .key = GRIDLOCK_GOAL_VIBE_KEY,
    .version = GRIDLOCK_GOAL_VIBE_VERSION,
    SETTINGS_BLOB(s_goal_vibe, 187),
    .fields = s_goal_vibe_fields,
    .field_count = ARRAY_LENGTH(s_goal_vibe_fields),
    .migrate = NULL,
    .companion = &s_weather_schema,
};

static const SettingsSchema s_core_schema = {
    .key = GRIDLOCK_CORE_KEY,
    .version = GRIDLOCK_CORE_VERSION,
    SETTINGS_BLOB(s_core, 130),
    .fields = s_core_fields,
    .field_count = ARRAY_LENGTH(s_core_fields),
    .migrate = NULL,
    .companion = &s_goal_vibe_schema,
};

const SettingsSchema *gridlock_settings_schema(void)
{
    return &s_core_schema;
}

// --- layout string parsing ---
//
// the layout is one block per entry joined with semicolons. an entry is "module,row,col,w,h":
// the module id then its top-left grid cell and size. it is a free grid, so a block can sit
// anywhere that fits and the watch places each one on its own with no fixed row shapes

static GridlockBlock s_blocks[GRIDLOCK_MAX_CELLS];
static uint8_t s_block_count;
static char s_parsed_src[sizeof(s_core.layout)]; // last string we parsed so we can skip doing it twice

/**
 * @brief Parses the layout string into the block cache, unless the cache is already up to date.
 */
static void ensure_parsed(void)
{
    const char *layout = mosaic_layout();

    if (strncmp(s_parsed_src, layout, sizeof(s_parsed_src)) == 0)
    {
        return;
    }

    strncpy(s_parsed_src, layout, sizeof(s_parsed_src) - 1);
    s_parsed_src[sizeof(s_parsed_src) - 1] = '\0';

    s_block_count = 0;
    LayoutRecord record;

    while (s_block_count < GRIDLOCK_MAX_CELLS && layout_next_record(&layout, &record))
    {
        // module 0 (MOD_EMPTY) or an unknown id is not a real block
        if (record.module <= MOD_EMPTY || record.module >= MOD_TYPE_COUNT)
        {
            continue;
        }

        GridlockBlock *blk = &s_blocks[s_block_count++];
        blk->module = (uint8_t)record.module;
        blk->col = record.col >= 2 ? 2 : 0;
        blk->w   = record.w >= 4 ? 4 : 2;
        blk->h   = record.h >= 2 ? 2 : 1;
        blk->row = record.row >= 0 && record.row < GRIDLOCK_ROWS ? (uint8_t)record.row : 0;

        // keep the block inside the grid so a bad string can never place it off the bottom
        if (blk->row + blk->h > GRIDLOCK_ROWS)
        {
            blk->row = GRIDLOCK_ROWS - blk->h;
        }
    }
}

uint8_t gridlock_block_count(void)
{
    ensure_parsed();
    return s_block_count;
}

const GridlockBlock *gridlock_block(uint8_t index)
{
    ensure_parsed();
    return index < s_block_count ? &s_blocks[index] : NULL;
}

const char *mosaic_day_layout(void)
{
    return s_core.layout;
}

const char *mosaic_time_zone(void)
{
    return s_clock.time_zone_offset_1;
}

// --- menu tables ---

/**
 * @brief Looks up a value by its saved menu choice, kept inside the table.
 *
 * @param table The table of option values.
 * @param count How long the table is.
 * @param index The saved menu choice.
 * @return The value found.
 */
static int menu_value(const int16_t *table, uint8_t count, uint8_t index)
{
    return table[index < count ? index : 0];
}

uint8_t gridlock_hrv_count(void)
{
    return s_health.hrv_count;
}

int gridlock_hrv_still_mg(void)
{
    return menu_value(s_hrv_still_limits, ARRAY_LENGTH(s_hrv_still_limits), s_health.hrv_still);
}

int gridlock_hrv_walk_steps(void)
{
    return menu_value(s_hrv_walk_steps, ARRAY_LENGTH(s_hrv_walk_steps), s_health.hrv_walk);
}

int gridlock_hrv_settle_gaps(void)
{
    return menu_value(s_hrv_settle_gaps, ARRAY_LENGTH(s_hrv_settle_gaps), s_health.hrv_settle);
}

uint8_t mosaic_wind_show(void)
{
    return s_weather.wind_show;
}

uint8_t gridlock_analog_style(void)
{
    return s_analog.style;
}

uint8_t mosaic_panel_style(void)
{
    return s_core.panel_style;
}

uint8_t mosaic_header_font(void)
{
    return s_core.header_font;
}

uint8_t gridlock_hourly_vibe(void)
{
    return s_clock.hourly_vibe;
}

uint8_t mosaic_week_start(void)
{
    return s_clock.week_start;
}

uint8_t gridlock_calendar_vibe_mode(void)
{
    return s_calendar.vibe_mode;
}

uint8_t gridlock_calendar_vibe_15min(void)
{
    return s_calendar.vibe_15min;
}

uint8_t gridlock_calendar_vibe_5min(void)
{
    return s_calendar.vibe_5min;
}

uint8_t gridlock_calendar_vibe_start(void)
{
    return s_calendar.vibe_start;
}

void gridlock_set_layout(const char *layout)
{
    // copy into the in-memory layout. ensure_parsed re-reads it on the next access so the
    // row cache picks the change up on its own
    strncpy(s_core.layout, layout, sizeof(s_core.layout) - 1);
    s_core.layout[sizeof(s_core.layout) - 1] = '\0';
}

/** @} */
