/**
 * @file settings_schema.c
 * @brief Sketchbook settings schema, shared by every scene.
 *
 * One blob for the whole face. The Scene choice sits alongside the palette and layout settings,
 * so switching scene keeps everything else the wearer set.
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

#include <stddef.h>

#define SKETCHBOOK_SETTINGS_VERSION 1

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
    uint8_t vibe_disconnect;
    uint8_t hourly_vibe;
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
    KNOWN_BLUETOOTH_VIBE_DISCONNECT(offsetof(SketchbookSettings, vibe_disconnect)),
    KNOWN_HOURLY_VIBE(offsetof(SketchbookSettings, hourly_vibe)),
    KNOWN_QUIET_TIME_ICON(offsetof(SketchbookSettings, quiet_time_icon)),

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
};

static const SettingsSchema s_schema = {
    .key = SKETCHBOOK_SETTINGS_KEY,
    .version = SKETCHBOOK_SETTINGS_VERSION,
    SETTINGS_BLOB(s_settings, 35),
    .fields = s_fields,
    .field_count = ARRAY_LENGTH(s_fields),
    .migrate = NULL,
};

const SettingsSchema *sketchbook_settings_schema(void)
{
    return &s_schema;
}

uint8_t sketchbook_scene(void)
{
    return s_settings.scene;
}

// a round screen's layout is fixed inline in the header
#if !defined(PBL_ROUND)
uint8_t sketchbook_layout(void)
{
    return s_settings.layout;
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

void sketchbook_palette_pick(PalettePick *out)
{
    out->mode = s_settings.palette_mode;
    out->day_theme = settings_u8(SETTING_THEME);
    out->shuffle_interval = s_settings.shuffle_interval;
    out->use_night = s_settings.use_night_palette;
    out->night_theme = s_settings.night_palette;
    out->use_quiet = s_settings.use_quiet_palette;
    out->quiet_theme = s_settings.quiet_palette;
    // what is firing now is a live reading, so the caller fills these from the clock and Quiet Time
    out->night_on = false;
    out->quiet_on = false;
}

/** @} */
