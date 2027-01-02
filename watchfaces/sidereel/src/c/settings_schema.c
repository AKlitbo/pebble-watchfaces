/**
 * @file settings_schema.c
 * @brief sidereel's settings schema.
 *
 * The panels take their colours from the theme, with the Look colours from the packed string
 * panel-kit/look/custom_colors.c owns laid over it in every theme. The day track follows the theme and
 * the reel style through chrome.c. The four colours below paint the reel and the hour pointer on top of
 * whichever theme is running.
 *
 * @ingroup watchface-sidereel
 */
#include "settings_schema.h"
#include "system/settings/settings_catalog.h"
#include "system/settings/setting_values.h"
#include "system/role/role_switch.h"
#include "persist_keys.h"
#include "screen/chrome.h"
#include "panel-kit/draw/header_fonts.h"
#include "panel-kit/draw/wind_arrow.h"
#include "panel-kit/draw/panel_styles.h"

#include <stddef.h>
#include <string.h>

#define SIDEREEL_SETTINGS_VERSION 1
#define SIDEREEL_GOAL_VIBE_VERSION 1

// the Goal Met Vibe strings, sized as the catalogue's KNOWN_GOAL_VIBE entries write them: the longest
// pick plus room to spare, and the 120 character cap on the custom box with its end
#define SIDEREEL_GOAL_VIBE_PICK_LEN   64
#define SIDEREEL_GOAL_VIBE_CUSTOM_LEN 122
#define SIDEREEL_GOAL_VIBE_SIZE       (1 + SIDEREEL_GOAL_VIBE_PICK_LEN + SIDEREEL_GOAL_VIBE_CUSTOM_LEN)

/// what a fresh install shows: the battery and the date above the pointer, a tall weather panel
/// below. keep in step with the "default" row of src/data/layout-presets.json
#define SIDEREEL_DEFAULT_LAYOUT "2,0,0,2,1;17,1,0,2,1;3,3,0,2,2"

/**
 * @addtogroup watchface-sidereel
 * @{
 */

/**
 * @brief sidereel's persisted settings.
 *
 * Version 1 carries every field, so there is no older layout to bring forward. Fields only ever
 * get added to the end from here. The schema's first size stays at the 146 bytes the first release
 * saved, so a save from before an append still loads with the new field on its default.
 */
typedef struct SidereelSettings
{
    uint8_t version;
    uint8_t temperature_unit;
    char    date_format[16];
    uint8_t steps_mode;
    uint8_t time_format;
    uint8_t hourly_vibe;
    bool    bluetooth_icon;
    bool    quiet_time_icon;
    uint8_t vibe_connect;
    uint8_t vibe_disconnect;
    char    layout[PANEL_KIT_LAYOUT_LEN];
    uint8_t theme;
    char    time_zone_1[40];
    // the goals the health panels measure against, each an index into the framework's goals.h
    uint8_t goal_steps;
    uint8_t goal_calories;
    uint8_t goal_sleep;
    uint8_t goal_active;
    uint8_t goal_hr;
    uint8_t goal_distance;
    uint8_t distance_unit;
    uint8_t wind_unit;
    uint8_t week_start;
    uint8_t panel_style;
    uint8_t header_font;
    // the face's own colours, and the switch that lets them sit on top of whichever theme is
    // running. off, every theme keeps the row chrome.c holds for it
    bool    face_colors;
    GColor  pointer_color;
    GColor  pointer_ink;
    GColor  reel_color;
    GColor  reel_ink;
    bool    reduce_motion; ///< on, the reel jumps to each new minute rather than scrolling to it
    uint8_t wind_show; ///< a WindShow: an arrow either way round, or the compass letters
    bool    low_battery_rest; ///< on, the reel jumps at low battery off the charger
    // the reel style of each layout the watch wears. the night and Quiet Time ones can hold REEL_STYLE_DAY
    uint8_t reel_style;
    uint8_t night_reel_style;
    uint8_t quiet_reel_style;
} SidereelSettings;
_Static_assert(sizeof(SidereelSettings) == 152, "settings blob size is frozen; fields append only");

static SidereelSettings s_settings;

/**
 * @brief The Goal Met Vibe, in its own blob because the two rhythm strings will not fit beside
 * the layout and the place name in one persist slot.
 */
typedef struct SidereelGoalVibe
{
    uint8_t version;
    char    pick[SIDEREEL_GOAL_VIBE_PICK_LEN];     ///< a marker (empty/S/L/D/C) or a comma list of milliseconds
    char    custom[SIDEREEL_GOAL_VIBE_CUSTOM_LEN]; ///< the user's own comma list, used when the pick is Custom
} SidereelGoalVibe;
_Static_assert(sizeof(SidereelGoalVibe) == SIDEREEL_GOAL_VIBE_SIZE, "goal vibe blob size is frozen; fields append only");

static SidereelGoalVibe s_goal_vibe;

/// face-only enum field. rides its own message key and is read straight off the face struct
#define FACE_ENUM(member, key, count, dflt)                                          \
    { .id = SETTING_COUNT, .message_key = &MESSAGE_KEY_##key, .type = SETTING_ENUM_U8, \
      .offset = offsetof(SidereelSettings, member), .enum_count = (count), .default_num = (dflt) }

/// face-only colour field. the default is the 0xRRGGBB the picker would show
#define FACE_COLOR(member, key, dflt)                                             \
    { .id = SETTING_COUNT, .message_key = &MESSAGE_KEY_##key, .type = SETTING_COLOR, \
      .offset = offsetof(SidereelSettings, member), .default_num = (dflt) }

static const SettingField s_fields[] = {
    // the page picks a theme in its layout list rather than a select, so the build has no count of the page's to
    // check this one against. library.spec.ts checks the two lists
    { .id = SETTING_THEME, .message_key = &MESSAGE_KEY_APPEARANCE_THEME, .type = SETTING_ENUM_U8,
      .offset = offsetof(SidereelSettings, theme), .enum_count = THEME_COUNT, .default_num = THEME_MONO },
    KNOWN_TEMPERATURE_UNIT(offsetof(SidereelSettings, temperature_unit)),
    KNOWN_DATE_FORMAT(SidereelSettings, date_format),
    KNOWN_STEPS_MODE(offsetof(SidereelSettings, steps_mode)),
    KNOWN_TIME_FORMAT(offsetof(SidereelSettings, time_format)),
    KNOWN_HOURLY_VIBE(offsetof(SidereelSettings, hourly_vibe)),
    KNOWN_BLUETOOTH_ICON(offsetof(SidereelSettings, bluetooth_icon)),
    KNOWN_QUIET_TIME_ICON(offsetof(SidereelSettings, quiet_time_icon)),
    KNOWN_BLUETOOTH_VIBE_CONNECT(offsetof(SidereelSettings, vibe_connect)),
    KNOWN_BLUETOOTH_VIBE_DISCONNECT(offsetof(SidereelSettings, vibe_disconnect)),

    // the whole panel layout rides one string the drag builder writes, so a placement is a
    // block with its own row and height rather than a fixed slot with a size flag beside it
    { .id = SETTING_COUNT, .message_key = &MESSAGE_KEY_LAYOUT, .type = SETTING_CSTRING,
      .offset = offsetof(SidereelSettings, layout), .size = sizeof(s_settings.layout),
      .default_str = SIDEREEL_DEFAULT_LAYOUT, .affects_layout = true },


    { .id = SETTING_COUNT, .message_key = &MESSAGE_KEY_CLOCK_TIMEZONE_1, .type = SETTING_CSTRING,
      .offset = offsetof(SidereelSettings, time_zone_1), .size = sizeof(s_settings.time_zone_1),
      .default_str = "" },

    // the goals every health panel measures against, and the units and week start the shared
    // panel bodies read. the goals are the catalogue's entries, so the panels and vibe_goal read
    // them by setting id
    KNOWN_DISTANCE_UNIT(offsetof(SidereelSettings, distance_unit)),
    KNOWN_GOAL_STEPS(offsetof(SidereelSettings, goal_steps)),
    KNOWN_GOAL_CALORIES(offsetof(SidereelSettings, goal_calories)),
    KNOWN_GOAL_SLEEP(offsetof(SidereelSettings, goal_sleep)),
    KNOWN_GOAL_ACTIVE(offsetof(SidereelSettings, goal_active)),
    KNOWN_GOAL_HR(offsetof(SidereelSettings, goal_hr)),
    KNOWN_GOAL_DISTANCE(offsetof(SidereelSettings, goal_distance)),
    KNOWN_WIND_UNIT(offsetof(SidereelSettings, wind_unit)),
    FACE_ENUM(wind_show,     WEATHER_WIND_DIRECTION,
              SETTINGS_COUNT_CHECKED(WEATHER_WIND_DIRECTION, WIND_SHOW_COUNT), WIND_SHOW_FROM),
    FACE_ENUM(week_start,    CLOCK_WEEK_START,     2, 0),

    // how the face is framed. the page's header font count is held to the header font table, so a
    // choice the page offers always has a font
    FACE_ENUM(panel_style, APPEARANCE_PANEL_STYLE, PANEL_STYLE_COUNT, 0),
    FACE_ENUM(header_font, APPEARANCE_HEADER_FONT, SETTINGS_COUNT_CHECKED(APPEARANCE_HEADER_FONT, HEADER_FONT_COUNT),
              SETTINGS_DEFAULT(APPEARANCE_HEADER_FONT)),

    // the four face colours, and their switch. they start on the Vibrant row's chrome, so
    // turning them on lands somewhere other than mono before a single pick
    { .id = SETTING_COUNT, .message_key = &MESSAGE_KEY_APPEARANCE_FACE_COLORS,
      .type = SETTING_BOOL, .offset = offsetof(SidereelSettings, face_colors), .default_num = 0 },
    FACE_COLOR(pointer_color, APPEARANCE_POINTER_COLOR, 0xFF0000),
    FACE_COLOR(pointer_ink,   APPEARANCE_POINTER_INK,   0xFFFFFF),
    FACE_COLOR(reel_color,    APPEARANCE_REEL_COLOR,    0xFFFFFF),
    FACE_COLOR(reel_ink,      APPEARANCE_REEL_INK,      0x000000),

    { .id = SETTING_COUNT, .message_key = &MESSAGE_KEY_APPEARANCE_REDUCE_MOTION,
      .type = SETTING_BOOL, .offset = offsetof(SidereelSettings, reduce_motion), .default_num = 0 },
    { .id = SETTING_COUNT, .message_key = &MESSAGE_KEY_APPEARANCE_LOW_BATTERY_REST,
      .type = SETTING_BOOL, .offset = offsetof(SidereelSettings, low_battery_rest), .default_num = 1 },

    // the page picks a style in its layout, like the theme. reel-styles.spec.ts checks the two lists and the marker
    FACE_ENUM(reel_style,       APPEARANCE_REEL_STYLE,   REEL_STYLE_COUNT,   REEL_STYLE_FILM),
    FACE_ENUM(night_reel_style, LAYOUT_NIGHT_REEL_STYLE, REEL_STYLE_DAY + 1, REEL_STYLE_DAY),
    FACE_ENUM(quiet_reel_style, LAYOUT_QUIET_REEL_STYLE, REEL_STYLE_DAY + 1, REEL_STYLE_DAY),
};

// --- goal vibe (key 4) ---
// both ride as plain strings. the dropdown value is the pick (a marker or a comma list of
// milliseconds), and the input holds the user's own comma list for when the pick is Custom
static const SettingField s_goal_vibe_fields[] = {
    KNOWN_GOAL_VIBE(SidereelGoalVibe, pick),
    KNOWN_GOAL_VIBE_CUSTOM(SidereelGoalVibe, custom),
};

static const SettingsSchema s_goal_vibe_schema = {
    .key = SIDEREEL_GOAL_VIBE_KEY,
    .version = SIDEREEL_GOAL_VIBE_VERSION,
    SETTINGS_BLOB(s_goal_vibe, 187),
    .fields = s_goal_vibe_fields,
    .field_count = ARRAY_LENGTH(s_goal_vibe_fields),
    .migrate = NULL,
    .companion = &panel_kit_night_schema, // the night and Quiet Time layouts, then the packed appearance string
};

static const SettingsSchema s_schema = {
    .key = SIDEREEL_SETTINGS_KEY,
    .version = SIDEREEL_SETTINGS_VERSION,
    SETTINGS_BLOB(s_settings, 146),
    .fields = s_fields,
    .field_count = ARRAY_LENGTH(s_fields),
    .migrate = NULL,  // v1 is the only shape a stored blob can have, so nothing to bring forward
    .companion = &s_goal_vibe_schema,
};

const SettingsSchema *sidereel_settings_schema(void)
{
    return &s_schema;
}

const char *panel_kit_day_layout(void)
{
    return s_settings.layout;
}

const char *panel_kit_time_zone(void)
{
    return s_settings.time_zone_1;
}

uint8_t panel_kit_panel_style(void)
{
    return s_settings.panel_style;
}

uint8_t panel_kit_header_font(void)
{
    return s_settings.header_font;
}

bool sidereel_face_colors(void)
{
    return s_settings.face_colors;
}

bool sidereel_reduce_motion(void)
{
    return s_settings.reduce_motion;
}

bool sidereel_low_battery_rest(void)
{
    return s_settings.low_battery_rest;
}

ReelStyle sidereel_reel_style(void)
{
    Role role = role_switch_role();
    uint8_t style = role == ROLE_QUIET ? s_settings.quiet_reel_style : role == ROLE_NIGHT ? s_settings.night_reel_style : REEL_STYLE_DAY;

    // a style past the ones this build has counts as the day's, the way panel_kit_theme reads a theme
    return style < REEL_STYLE_COUNT ? style : s_settings.reel_style;
}

GColor sidereel_pointer_color(void)
{
    return s_settings.pointer_color;
}

GColor sidereel_pointer_ink(void)
{
    return s_settings.pointer_ink;
}

GColor sidereel_reel_color(void)
{
    return s_settings.reel_color;
}

GColor sidereel_reel_ink(void)
{
    return s_settings.reel_ink;
}

void sidereel_set_layout(const char *layout)
{
    // in memory only. layout_blocks.c re-reads the string on the next access, so the parsed
    // blocks pick the change up without anything else being told
    strncpy(s_settings.layout, layout, sizeof(s_settings.layout) - 1);
    s_settings.layout[sizeof(s_settings.layout) - 1] = '\0';
}

uint8_t panel_kit_wind_show(void)
{
    return s_settings.wind_show;
}

uint8_t panel_kit_week_start(void)
{
    return s_settings.week_start;
}

/** @} */
