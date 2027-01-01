/**
 * @file settings_schema.c
 * @brief Sketchbook settings schema, shared by every scene.
 *
 * One blob for the whole face. The Scene choice sits alongside the palette and layout settings,
 * so switching scene keeps everything else the wearer set. The blob's look is the day look. When night
 * comes and the Night and Quiet Time setups sit in a second blob on key 2, chained after it.
 *
 * @ingroup watchface-sketchbook
 */
#include "settings_schema.h"
#include "system/settings/settings_catalog.h"
#include "system/settings/setting_values.h"
#include "persist_keys.h"
#include "theme/palette.h"
#include "theme/palette_active.h"
#include "scene/scene.h"
#include "motion/raise_look.h"
#include "stats/spots.h"
#include "system/role/role_switch.h"

#include <stddef.h>

#define SKETCHBOOK_SETTINGS_VERSION 1
#define SKETCHBOOK_ROLES_VERSION 1

// a setup code's limits stand in for these enums in a file that needs no SDK
_Static_assert(LOOK_CODE_SCENES == SCENE_COUNT, "a setup code's scene limit is the scene count");
_Static_assert(LOOK_CODE_PALETTES == THEME_COUNT, "a setup code's palette limit is the theme count");
_Static_assert(LOOK_CODE_LAYOUTS == LAYOUT_COUNT, "a setup code's layout limit is the layout count");
_Static_assert(LOOK_CODE_PICKS == SPOT_PICK_COUNT, "a setup code's spot limit is every pick a spot can hold");
_Static_assert(LOOK_CODE_SPOTS == SPOT_COUNT, "a setup code carries every spot");
_Static_assert(LOOK_CODE_QUICK_VIEWS == QUICK_VIEW_COUNT, "a setup code's Quick View limit is the choice count");

/**
 * @addtogroup watchface-sketchbook
 * @{
 */

/**
 * @brief The face's persisted settings.
 *
 * Fields are only ever appended, never reordered or removed, so a later version can read an
 * earlier blob short and leave the new fields on their defaults. The schema's first size stays at
 * the 35 bytes the first release saved, so a save from before an append still loads.
 *
 * The palette mode and the Night and Quiet Time palette rows are the Clay page's. The settings page
 * saves setups in their place and writes them back as Fixed or Shuffle with both swaps off, and until
 * then sketchbook_look_load makes the swaps into a Night and a Quiet Time look.
 */
typedef struct SketchbookSettings
{
    uint8_t version;
    uint8_t temperature_unit;
    char    date_format[16];
    uint8_t theme;
    uint8_t steps_mode;
    uint8_t time_format;
    bool    bluetooth_icon;
    uint8_t vibe_connect;
    uint8_t vibe_disconnect;         ///< nothing reads this. the layout only ever appends, so it keeps its byte
    uint8_t hourly_vibe;             ///< nothing reads this either
    bool    quiet_time_icon;
    uint8_t scene;
    uint8_t layout;
    bool    meridiem;
    uint8_t palette_mode;
    uint8_t shuffle_interval;
    bool    use_night_palette;
    uint8_t night_palette;
    bool    use_quiet_palette;
    uint8_t quiet_palette;
    uint8_t animation;
    uint8_t raise_delay;
    uint8_t stats_spot[SPOT_COUNT];  ///< what each stats spot shows, a SpotPick
    uint8_t quick_view;              ///< what a Quick View card does to the face, a QuickViewChoice
    uint8_t wind_unit;               ///< the unit a Wind spot reads in, a WindUnit
    bool    low_battery_rest;        ///< the animation rests at low battery, off the charger
} SketchbookSettings;

static SketchbookSettings s_settings;

// the face's own settings, numbered past the shared ones. the library still defaults, sanitises
// and serialises them, but will not index them for a typed read, so the accessors below reach
// into the struct. cast because the field table's id is a SettingId and mixing enums is an error
#define SETTING_SCENE    ((SettingId)(SETTING_COUNT))
#define SETTING_LAYOUT   ((SettingId)(SETTING_COUNT + 1))
#define SETTING_MERIDIEM ((SettingId)(SETTING_COUNT + 2))
#define SETTING_PALETTE_MODE     ((SettingId)(SETTING_COUNT + 3))
#define SETTING_SHUFFLE_INTERVAL ((SettingId)(SETTING_COUNT + 4))
#define SETTING_NIGHT_PALETTE_ON ((SettingId)(SETTING_COUNT + 5))
#define SETTING_NIGHT_PALETTE    ((SettingId)(SETTING_COUNT + 6))
#define SETTING_QUIET_PALETTE_ON ((SettingId)(SETTING_COUNT + 7))
#define SETTING_QUIET_PALETTE    ((SettingId)(SETTING_COUNT + 8))
#define SETTING_ANIMATION        ((SettingId)(SETTING_COUNT + 9))
#define SETTING_RAISE_DELAY      ((SettingId)(SETTING_COUNT + 10))
#define SETTING_STATS_SPOT_1     ((SettingId)(SETTING_COUNT + 11))
#define SETTING_STATS_SPOT_2     ((SettingId)(SETTING_COUNT + 12))
#define SETTING_STATS_SPOT_3     ((SettingId)(SETTING_COUNT + 13))
#define SETTING_QUICK_VIEW       ((SettingId)(SETTING_COUNT + 14))
#define SETTING_LOW_BATTERY_REST ((SettingId)(SETTING_COUNT + 15))

// every KNOWN_ entry takes its default from the settings page, so a fresh watch shows what the
// page opens on
static const SettingField s_fields[] = {
    KNOWN_TEMPERATURE_UNIT(offsetof(SketchbookSettings, temperature_unit)),
    KNOWN_DATE_FORMAT(SketchbookSettings, date_format),
    KNOWN_THEME(offsetof(SketchbookSettings, theme), THEME_COUNT),
    KNOWN_STEPS_MODE(offsetof(SketchbookSettings, steps_mode)),
    KNOWN_TIME_FORMAT(offsetof(SketchbookSettings, time_format)),
    KNOWN_BLUETOOTH_ICON(offsetof(SketchbookSettings, bluetooth_icon)),
    KNOWN_BLUETOOTH_VIBE_CONNECT(offsetof(SketchbookSettings, vibe_connect)),
    // the hourly and disconnect buzzes are left out, since the watch's own vibration settings have both.
    // with no entry here a value still sitting in the blob is never read, so it never buzzes
    KNOWN_QUIET_TIME_ICON(offsetof(SketchbookSettings, quiet_time_icon)),
    // a save from before the field loads short and reads in the unit the page opens on
    KNOWN_WIND_UNIT(offsetof(SketchbookSettings, wind_unit)),

    // --- the face's own ---
    { .id = SETTING_SCENE, .message_key = &MESSAGE_KEY_APPEARANCE_SCENE,
      .type = SETTING_ENUM_U8, .offset = offsetof(SketchbookSettings, scene),
      .enum_count = SCENE_COUNT, .default_num = SCENE_RIDGELINE, .affects_layout = true },
    { .id = SETTING_LAYOUT, .message_key = &MESSAGE_KEY_APPEARANCE_LAYOUT,
      .type = SETTING_ENUM_U8, .offset = offsetof(SketchbookSettings, layout),
      .enum_count = LAYOUT_COUNT, .default_num = LAYOUT_STANDARD, .affects_layout = true },
    { .id = SETTING_MERIDIEM, .message_key = &MESSAGE_KEY_CLOCK_MERIDIEM,
      .type = SETTING_BOOL, .offset = offsetof(SketchbookSettings, meridiem),
      .default_num = 1 },
    { .id = SETTING_PALETTE_MODE, .message_key = &MESSAGE_KEY_APPEARANCE_PALETTE_MODE,
      .type = SETTING_ENUM_U8, .offset = offsetof(SketchbookSettings, palette_mode),
      .enum_count = PALETTE_MODE_COUNT, .default_num = PALETTE_MODE_FIXED },
    { .id = SETTING_SHUFFLE_INTERVAL, .message_key = &MESSAGE_KEY_APPEARANCE_SHUFFLE_INTERVAL,
      .type = SETTING_ENUM_U8, .offset = offsetof(SketchbookSettings, shuffle_interval),
      .enum_count = SHUFFLE_INTERVAL_COUNT, .default_num = SHUFFLE_HOURLY },
    { .id = SETTING_NIGHT_PALETTE_ON, .message_key = &MESSAGE_KEY_APPEARANCE_NIGHT_PALETTE_ON,
      .type = SETTING_BOOL, .offset = offsetof(SketchbookSettings, use_night_palette),
      .default_num = 0 },
    { .id = SETTING_NIGHT_PALETTE, .message_key = &MESSAGE_KEY_APPEARANCE_NIGHT_PALETTE,
      .type = SETTING_ENUM_U8, .offset = offsetof(SketchbookSettings, night_palette),
      .enum_count = THEME_COUNT, .default_num = 0 },
    { .id = SETTING_QUIET_PALETTE_ON, .message_key = &MESSAGE_KEY_APPEARANCE_QUIET_PALETTE_ON,
      .type = SETTING_BOOL, .offset = offsetof(SketchbookSettings, use_quiet_palette),
      .default_num = 0 },
    { .id = SETTING_QUIET_PALETTE, .message_key = &MESSAGE_KEY_APPEARANCE_QUIET_PALETTE,
      .type = SETTING_ENUM_U8, .offset = offsetof(SketchbookSettings, quiet_palette),
      .enum_count = THEME_COUNT, .default_num = 0 },
    // off unless the wearer turns it on, which a save from before the field existed never did
    { .id = SETTING_ANIMATION, .message_key = &MESSAGE_KEY_APPEARANCE_ANIMATION,
      .type = SETTING_ENUM_U8, .offset = offsetof(SketchbookSettings, animation),
      .enum_count = ANIM_TRIGGER_COUNT, .default_num = ANIM_OFF },
    // Medium unless picked, 0.3 seconds
    { .id = SETTING_RAISE_DELAY, .message_key = &MESSAGE_KEY_APPEARANCE_RAISE_DELAY,
      .type = SETTING_ENUM_U8, .offset = offsetof(SketchbookSettings, raise_delay),
      .enum_count = RAISE_LOOK_DELAY_COUNT, .default_num = RAISE_LOOK_DELAY_MEDIUM },
    // a save from before the spots loads short and takes these, which make the row it had. Tracks
    // Readout still turns the third spot's steps into a distance, in sketchbook_spot_pick
    { .id = SETTING_STATS_SPOT_1, .message_key = &MESSAGE_KEY_STATS_SPOT_1,
      .type = SETTING_ENUM_U8, .offset = offsetof(SketchbookSettings, stats_spot[0]),
      .enum_count = SPOT_PICK_COUNT, .default_num = SPOT_1_DEFAULT, .affects_layout = true },
    { .id = SETTING_STATS_SPOT_2, .message_key = &MESSAGE_KEY_STATS_SPOT_2,
      .type = SETTING_ENUM_U8, .offset = offsetof(SketchbookSettings, stats_spot[1]),
      .enum_count = SPOT_PICK_COUNT, .default_num = SPOT_2_DEFAULT, .affects_layout = true },
    { .id = SETTING_STATS_SPOT_3, .message_key = &MESSAGE_KEY_STATS_SPOT_3,
      .type = SETTING_ENUM_U8, .offset = offsetof(SketchbookSettings, stats_spot[2]),
      .enum_count = SPOT_PICK_COUNT, .default_num = SPOT_3_DEFAULT, .affects_layout = true },
    // Keep Readouts unless picked, which moves the whole face up as a save from before it would expect
    { .id = SETTING_QUICK_VIEW, .message_key = &MESSAGE_KEY_APPEARANCE_QUICK_VIEW,
      .type = SETTING_ENUM_U8, .offset = offsetof(SketchbookSettings, quick_view),
      .enum_count = QUICK_VIEW_COUNT, .default_num = QUICK_VIEW_KEEP_READOUTS, .affects_layout = true },
    // on unless picked, which rests the animation at low battery as a save from before it always did
    { .id = SETTING_LOW_BATTERY_REST, .message_key = &MESSAGE_KEY_APPEARANCE_LOW_BATTERY_REST,
      .type = SETTING_BOOL, .offset = offsetof(SketchbookSettings, low_battery_rest), .default_num = 1 },
};

/**
 * @brief When night comes and the Night and Quiet Time setups, saved on their own key after the main blob.
 *
 * The day look stays on the main blob's own fields, so a watch that never had a setup reads the same
 * look at every hour. Like the main blob, members may be renamed but only ever appended.
 */
typedef struct SketchbookRoleSettings
{
    uint8_t      version;                           ///< the roles blob's own version
    RoleSchedule schedule;                          ///< when night comes
    char         night_setup[SKETCHBOOK_SETUP_LEN]; ///< the Night setup's code, or a marker for none
    char         quiet_setup[SKETCHBOOK_SETUP_LEN]; ///< the Quiet Time setup's code, or a marker for none
} SketchbookRoleSettings;

// the roles blob's first size. fields are append-only so this never changes
#define SKETCHBOOK_ROLES_V1_SIZE 52

// a watch holds these bytes under this exact layout, so a field that moves breaks the build here
_Static_assert(sizeof(SketchbookRoleSettings) == SKETCHBOOK_ROLES_V1_SIZE, "the roles blob is frozen at 52 bytes (v1)");
_Static_assert(offsetof(SketchbookRoleSettings, schedule) == 1, "the schedule follows the version");
_Static_assert(offsetof(SketchbookRoleSettings, night_setup) == 4, "the Night code follows the schedule");
_Static_assert(offsetof(SketchbookRoleSettings, quiet_setup) == 28, "the Quiet Time code follows the Night code");

static SketchbookRoleSettings s_roles;

// a setup code's field. the codes start on "0" rather than empty, since the loader ignores an empty
// string sent for a field whose default is not empty. "0" and the page's "-" both read as no setup
#define SETUP_FIELD(member, key) \
    { .id = SETTING_COUNT, .message_key = &MESSAGE_KEY_##key, .type = SETTING_CSTRING, \
      .offset = offsetof(SketchbookRoleSettings, member), .size = SKETCHBOOK_SETUP_LEN, .default_str = "0" }

// the schedule starts on what the settings page opens with, At Sunset & Sunrise, so a watch updated from
// the Clay page swaps its Night Palette at the hour it always did
static const SettingField s_role_fields[] = {
    ROLE_SCHEDULE_FIELDS(SketchbookRoleSettings, schedule, APPEARANCE_NIGHT_MODE, APPEARANCE_NIGHT_START,
                         APPEARANCE_NIGHT_END),
    SETUP_FIELD(night_setup, APPEARANCE_NIGHT_SETUP),
    SETUP_FIELD(quiet_setup, APPEARANCE_QUIET_SETUP),
};

static const SettingsSchema s_roles_schema = {
    .key = SKETCHBOOK_ROLES_KEY,
    .version = SKETCHBOOK_ROLES_VERSION,
    SETTINGS_BLOB(s_roles, SKETCHBOOK_ROLES_V1_SIZE),
    .fields = s_role_fields,
    .field_count = ARRAY_LENGTH(s_role_fields),
};

static const SettingsSchema s_schema = {
    .key = SKETCHBOOK_SETTINGS_KEY,
    .version = SKETCHBOOK_SETTINGS_VERSION,
    SETTINGS_BLOB(s_settings, 35),
    .fields = s_fields,
    .field_count = ARRAY_LENGTH(s_fields),
    .migrate = NULL,
    .companion = &s_roles_schema,
};

// the Night or Quiet Time look on show, or NULL while the day look is
static const HorizonLook *s_look;

const SettingsSchema *sketchbook_settings_schema(void)
{
    return &s_schema;
}

uint8_t sketchbook_scene(void)
{
    return s_look ? s_look->scene : s_settings.scene;
}

// a round screen's layout and Quick View are fixed inline in the header
#if !defined(PBL_ROUND)
uint8_t sketchbook_layout(void)
{
    return s_look ? s_look->layout : s_settings.layout;
}

QuickViewChoice sketchbook_quick_view(void)
{
    return (QuickViewChoice)(s_look ? s_look->quick_view : s_settings.quick_view);
}
#endif

bool sketchbook_show_meridiem(void)
{
    return s_settings.meridiem;
}

AnimTrigger sketchbook_animation(void)
{
    return (AnimTrigger)s_settings.animation;
}

uint8_t sketchbook_raise_delay(void)
{
    return s_settings.raise_delay;
}

bool sketchbook_low_battery_rest(void)
{
    return s_settings.low_battery_rest;
}

SpotPick sketchbook_spot_pick(uint8_t spot)
{
    if (spot >= SPOT_COUNT)
    {
        return SPOT_NOTHING;
    }

    // a Night or Quiet Time spot on Steps follows the Tracks Readout too, so Steps means the same in every look
    uint8_t saved = s_look ? s_look->spots[spot] : s_settings.stats_spot[spot];

    return spot_pick_read(saved, spot, settings_u8(SETTING_STEPS_MODE), PBL_IF_ROUND_ELSE(true, false));
}

void sketchbook_palette_pick(PalettePick *out)
{
    out->theme = s_look ? s_look->palette : settings_u8(SETTING_THEME);
    out->shuffle = s_look ? s_look->shuffle != 0 : s_settings.palette_mode == PALETTE_MODE_SHUFFLE;
    out->shuffle_interval = s_settings.shuffle_interval;
}

void sketchbook_day_look(HorizonLook *out)
{
    out->scene = s_settings.scene;
    out->palette = settings_u8(SETTING_THEME);
    out->shuffle = s_settings.palette_mode == PALETTE_MODE_SHUFFLE;
    out->layout = s_settings.layout;

    for (uint8_t spot = 0; spot < SPOT_COUNT; spot++)
    {
        out->spots[spot] = s_settings.stats_spot[spot];
    }

    out->quick_view = s_settings.quick_view;
}

LookOverride sketchbook_clay_swap(Role role)
{
    bool day_night = s_settings.palette_mode == PALETTE_MODE_DAYNIGHT;

    if (role == ROLE_NIGHT)
    {
        return (LookOverride){.on = day_night && s_settings.use_night_palette, .palette = s_settings.night_palette};
    }

    if (role == ROLE_QUIET)
    {
        return (LookOverride){.on = day_night && s_settings.use_quiet_palette, .palette = s_settings.quiet_palette};
    }

    return (LookOverride){.on = false, .palette = 0};
}

const RoleSchedule *sketchbook_role_schedule(void)
{
    return &s_roles.schedule;
}

const char *sketchbook_night_setup(void)
{
    return s_roles.night_setup;
}

const char *sketchbook_quiet_setup(void)
{
    return s_roles.quiet_setup;
}

void sketchbook_set_look(const HorizonLook *look)
{
    s_look = look;
}

const HorizonLook *sketchbook_look(void)
{
    return s_look;
}

/** @} */
