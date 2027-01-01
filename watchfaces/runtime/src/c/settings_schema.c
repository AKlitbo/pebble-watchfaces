/**
 * @file settings_schema.c
 * @brief runtime-emery settings schema.
 *
 * The face has only ever added fields to the end, so it stays on version 1 and needs no
 * migration. It keeps its own struct and persist key, so its blob and versioning are
 * independent of any other face. When night comes and the Night and Quiet Time setups sit in a
 * second blob on key 2, chained after it.
 *
 * @ingroup watchface-vscode
 */
#include "settings_schema.h"
#include "system/settings/settings_catalog.h"
#include "system/settings/setting_values.h"
#include "persist_keys.h"
#include "desktop/desktop.h"
#include "system/role/role_switch.h"

#include <stddef.h>

#define VSCODE_SETTINGS_VERSION 1
#define RUNTIME_ROLES_VERSION 1

// a setup code's limits stand in for these enums in a file that needs no SDK
_Static_assert(LOOK_CODE_DESKTOPS == DESKTOP_COUNT, "a setup code's desktop limit is the desktop count");
_Static_assert(LOOK_CODE_DESKTOP_THEMES == DESKTOP_THEME_COUNT, "a setup code's Desktop Theme limit is the theme count");
_Static_assert(LOOK_CODE_READOUTS == READOUT_PICKS, "a setup code's slot limit is every pick a slot can hold");
_Static_assert(LOOK_CODE_SLOTS == SLOT_COUNT, "a setup code carries every slot");

/**
 * @addtogroup watchface-vscode
 * @{
 */

/**
 * @brief vscode's persisted settings.
 *
 * Fields only ever get added to the end, so there is no older layout to bring forward.
 * A field added to the end needs no version bump, since a shorter save already on the
 * watch reads back with the new field on its default. The schema's first size is the
 * 25 bytes the first release saved, without the hourly buzz, the desktop settings, the readout slots,
 * and the wind unit at the end, so a save that short still loads with each on its default.
 */
typedef struct VscodeSettings
{
    uint8_t version;
    uint8_t temperature_unit;
    char    date_format[16];
    uint8_t theme;
    uint8_t steps_mode;         // a distance picked here before the slots had one, which vscode_slot still honours
    uint8_t time_format;
    bool    bluetooth_icon;
    uint8_t vibe_connect;
    uint8_t vibe_disconnect;    // nothing reads this. fields only ever get added, so it keeps its byte
    uint8_t battery_display;
    uint8_t hourly_vibe;        // nothing reads this either
    uint8_t desktop;
    uint8_t desktop_theme;
    uint8_t slots[SLOT_COUNT];  // a ReadoutId or a panel pick for each SlotId
    uint8_t wind_unit;
} VscodeSettings;

static VscodeSettings s_settings;

// the face's own settings, numbered past the shared ones. the library still defaults, sanitises
// and serialises them, but will not index them for a typed read, so the accessor below reaches
// into the struct. cast because the field table's id is a SettingId and mixing enums is an error
#define SETTING_DESKTOP ((SettingId)(SETTING_COUNT))
#define SETTING_DESKTOP_THEME ((SettingId)(SETTING_COUNT + 1))
#define SETTING_SLOT(slot) ((SettingId)(SETTING_COUNT + 2 + (slot)))

// a readout slot's field, which starts on the desktop's own readout. the page's list holds the face's own
// readouts, held to the table in readout.c, and a slot can also show a Plugin panel through a pick past them
#define SLOT_FIELD(slot, key) \
    { .id = SETTING_SLOT(slot), .message_key = &MESSAGE_KEY_##key, \
      .type = SETTING_ENUM_U8, .offset = offsetof(VscodeSettings, slots) + (slot), \
      .enum_count = SETTINGS_COUNT_CHECKED(key, READOUT_COUNT) + READINGS_PANELS_MAX, .default_num = READOUT_DEFAULT }

// every KNOWN_ entry takes its default from the settings page, so the date opens on the compact
// single line ("JUN 18") the page sets to fit the terminal panel
// 7 themes: Dark+ / Light / Terminal / Cyberpunk / Synthwave / Mono / Amber
// the hourly and disconnect buzzes have no entry, since the watch's own vibration settings have both.
// settings_u8 then reads each as VIBE_NONE, so a value still sitting in the blob never buzzes
static const SettingField s_fields[] = {
    KNOWN_TEMPERATURE_UNIT(offsetof(VscodeSettings, temperature_unit)),
    KNOWN_DATE_FORMAT(VscodeSettings, date_format),
    KNOWN_THEME(offsetof(VscodeSettings, theme), LOOK_CODE_THEMES),
    KNOWN_TIME_FORMAT(offsetof(VscodeSettings, time_format)),
    KNOWN_BLUETOOTH_ICON(offsetof(VscodeSettings, bluetooth_icon)),
    KNOWN_BLUETOOTH_VIBE_CONNECT(offsetof(VscodeSettings, vibe_connect)),
    KNOWN_BATTERY_DISPLAY(offsetof(VscodeSettings, battery_display)),

    // --- the face's own ---
    // VS Code is the default, so a save from before the Desktop setting reads back as today's look
    { .id = SETTING_DESKTOP, .message_key = &MESSAGE_KEY_APPEARANCE_DESKTOP,
      .type = SETTING_ENUM_U8, .offset = offsetof(VscodeSettings, desktop),
      .enum_count = DESKTOP_COUNT, .default_num = DESKTOP_VSCODE },
    // kept apart from the VS Code theme, so each one survives a switch between desktops
    { .id = SETTING_DESKTOP_THEME, .message_key = &MESSAGE_KEY_APPEARANCE_DESKTOP_THEME,
      .type = SETTING_ENUM_U8, .offset = offsetof(VscodeSettings, desktop_theme),
      .enum_count = DESKTOP_THEME_COUNT, .default_num = DESKTOP_THEME_CLASSIC },
    SLOT_FIELD(SLOT_1, APPEARANCE_SLOT_1),
    SLOT_FIELD(SLOT_2, APPEARANCE_SLOT_2),
    SLOT_FIELD(SLOT_3, APPEARANCE_SLOT_3),
    SLOT_FIELD(SLOT_4, APPEARANCE_SLOT_4),
    KNOWN_WIND_UNIT(offsetof(VscodeSettings, wind_unit)),
};

/**
 * @brief When night comes and the Night and Quiet Time setups, saved on their own key after the main blob.
 *
 * The day look stays on the main blob's own fields, so a watch that never had a setup reads the same
 * look at every hour. Like the main blob, members may be renamed but only ever appended.
 */
typedef struct RuntimeRoleSettings
{
    uint8_t      version;                        ///< the roles blob's own version
    RoleSchedule schedule;                       ///< when night comes
    char         night_setup[RUNTIME_SETUP_LEN]; ///< the Night setup's code, or a marker for none
    char         quiet_setup[RUNTIME_SETUP_LEN]; ///< the Quiet Time setup's code, or a marker for none
} RuntimeRoleSettings;

// the roles blob's first size. fields are append-only so this never changes
#define RUNTIME_ROLES_V1_SIZE 52

// a watch holds these bytes under this exact layout, so a field that moves breaks the build here
_Static_assert(sizeof(RuntimeRoleSettings) == RUNTIME_ROLES_V1_SIZE, "the roles blob is frozen at 52 bytes (v1)");
_Static_assert(offsetof(RuntimeRoleSettings, schedule) == 1, "the schedule follows the version");
_Static_assert(offsetof(RuntimeRoleSettings, night_setup) == 4, "the Night code follows the schedule");
_Static_assert(offsetof(RuntimeRoleSettings, quiet_setup) == 28, "the Quiet Time code follows the Night code");

static RuntimeRoleSettings s_roles;

// a setup code's field. the codes start on "0" rather than empty, since the loader ignores an empty
// string sent for a field whose default is not empty. "0" and the page's "-" both read as no setup
#define SETUP_FIELD(member, key) \
    { .id = SETTING_COUNT, .message_key = &MESSAGE_KEY_##key, .type = SETTING_CSTRING, \
      .offset = offsetof(RuntimeRoleSettings, member), .size = RUNTIME_SETUP_LEN, .default_str = "0" }

// the schedule starts on what the settings page opens with, so night never comes until the wearer picks when
static const SettingField s_role_fields[] = {
    ROLE_SCHEDULE_FIELDS(RuntimeRoleSettings, schedule, APPEARANCE_NIGHT_MODE, APPEARANCE_NIGHT_START,
                         APPEARANCE_NIGHT_END),
    SETUP_FIELD(night_setup, APPEARANCE_NIGHT_SETUP),
    SETUP_FIELD(quiet_setup, APPEARANCE_QUIET_SETUP),
};

static const SettingsSchema s_roles_schema = {
    .key = RUNTIME_ROLES_KEY,
    .version = RUNTIME_ROLES_VERSION,
    SETTINGS_BLOB(s_roles, RUNTIME_ROLES_V1_SIZE),
    .fields = s_role_fields,
    .field_count = ARRAY_LENGTH(s_role_fields),
};

static const SettingsSchema s_schema = {
    .key = VSCODE_SETTINGS_KEY,
    .version = VSCODE_SETTINGS_VERSION,
    SETTINGS_BLOB(s_settings, 25),
    .fields = s_fields,
    .field_count = ARRAY_LENGTH(s_fields),
    .migrate = NULL,  // every older save is this layout cut short, which the first size already covers
    .companion = &s_roles_schema,
};

// the Night or Quiet Time look on show, or NULL while the day look is
static const RuntimeLook *s_look;

const SettingsSchema *vscode_settings_schema(void)
{
    return &s_schema;
}

uint8_t vscode_desktop(void)
{
    return s_look ? s_look->desktop : s_settings.desktop;
}

uint8_t vscode_theme(void)
{
    return s_look ? s_look->theme : settings_u8(SETTING_THEME);
}

uint8_t vscode_desktop_theme(void)
{
    return s_look ? s_look->desktop_theme : s_settings.desktop_theme;
}

uint8_t vscode_slot(SlotId slot)
{
    uint8_t pick = s_look ? s_look->slots[slot] : s_settings.slots[slot];
    if (pick != READOUT_DEFAULT)
    {
        return pick;
    }

    // a watch saved with its steps shown as a distance keeps that until the wearer picks for the slot
    // the old choice lives only here, so a reinstall goes back to steps. sending it through the phone would
    // take a setting of its own, for a pick the wearer can make again in the slot. a Night or Quiet Time
    // slot on Default follows it too, so Default means the same in every setup
    uint8_t own = desktop_layout(vscode_desktop())->defaults[slot];
    if (own == READOUT_STEPS && s_settings.steps_mode == STEPS_MODE_MILES)
    {
        return READOUT_DISTANCE_MI;
    }

    if (own == READOUT_STEPS && s_settings.steps_mode == STEPS_MODE_KM)
    {
        return READOUT_DISTANCE_KM;
    }

    return own;
}

const RoleSchedule *vscode_role_schedule(void)
{
    return &s_roles.schedule;
}

const char *vscode_night_setup(void)
{
    return s_roles.night_setup;
}

const char *vscode_quiet_setup(void)
{
    return s_roles.quiet_setup;
}

void vscode_set_look(const RuntimeLook *look)
{
    s_look = look;
}

const RuntimeLook *vscode_look(void)
{
    return s_look;
}

/** @} */
