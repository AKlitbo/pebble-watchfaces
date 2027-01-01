/**
 * @file layout_switch.c
 * @brief The layout triggers, wired to the stores, the SDK and the engine.
 *
 * @ingroup lib-panel-kit
 */
#include "layout_switch.h"

#include "persist_keys.h"
#include "panel-kit/look/custom_colors.h"
#include "panel-kit/engine/catalog.h"
#include "panel-kit/layout/layout_places.h"
#include "panel-kit/look/theme.h"
#include "ui/engine/engine.h"
#include "layout/layout_string.h"
#include "system/role/role_switch.h"

#include <stddef.h>

/**
 * @addtogroup lib-panel-kit
 * @{
 */

/// the wire value for "no layout here". settings_apply_inbox keeps an empty string only for a
/// setting whose default is empty, and this is the default, so an empty one would leave the old
/// grid in place
#define NO_LAYOUT "0"

/// what a night or Quiet Time layout holds for "the same theme as the day's". it sits past every theme, with
/// room for more of them. the settings page sends it too, as THEME_DAY in layout-library.ts
#define LAYOUT_THEME_DAY 31

/**
 * @brief The night layout, its theme, and when to show it.
 */
typedef struct
{
    uint8_t      version;
    RoleSchedule schedule; ///< when night comes
    char         layout[PANEL_KIT_LAYOUT_LEN];
    uint8_t      theme;    ///< the theme it is drawn in, or LAYOUT_THEME_DAY
} PanelKitNight;
_Static_assert(sizeof(PanelKitNight) == PANEL_KIT_NIGHT_FIRST_SIZE + 1, "night blob size is frozen; fields append only");

/**
 * @brief The layout that takes over while Quiet Time is on.
 *
 * There is no mode beside it the way night has one. Leaving the layout unassigned is the off
 * switch, which is the same test that already decides whether the night layout counts.
 */
typedef struct
{
    uint8_t version;
    char    layout[PANEL_KIT_LAYOUT_LEN];
    uint8_t theme; ///< the theme it is drawn in, or LAYOUT_THEME_DAY
} PanelKitQuiet;
_Static_assert(sizeof(PanelKitQuiet) == PANEL_KIT_QUIET_FIRST_SIZE + 1, "quiet blob size is frozen; fields append only");

static PanelKitNight s_night;
static PanelKitQuiet s_quiet;

#define ENUM_FIELD(owner, member, key, count, dflt) \
    { .id = SETTING_COUNT, .message_key = &MESSAGE_KEY_##key, .type = SETTING_ENUM_U8, \
      .offset = offsetof(owner, member), .enum_count = (count), .default_num = (dflt) }

#define LAYOUT_FIELD(owner, key) \
    { .id = SETTING_COUNT, .message_key = &MESSAGE_KEY_##key, .type = SETTING_CSTRING, \
      .offset = offsetof(owner, layout), .size = PANEL_KIT_LAYOUT_LEN, .default_str = NO_LAYOUT }

static const SettingField s_night_fields[] = {
    ROLE_SCHEDULE_FIELDS(PanelKitNight, schedule, LAYOUT_NIGHT_MODE, LAYOUT_NIGHT_START, LAYOUT_NIGHT_END),
    LAYOUT_FIELD(PanelKitNight, LAYOUT_NIGHT),
    ENUM_FIELD(PanelKitNight, theme, LAYOUT_NIGHT_THEME, LAYOUT_THEME_DAY + 1, LAYOUT_THEME_DAY),
};

static const SettingField s_quiet_fields[] = {
    LAYOUT_FIELD(PanelKitQuiet, LAYOUT_QUIET),
    ENUM_FIELD(PanelKitQuiet, theme, LAYOUT_QUIET_THEME, LAYOUT_THEME_DAY + 1, LAYOUT_THEME_DAY),
};

static const SettingsSchema s_quiet_schema = {
    .key = PANEL_KIT_QUIET_KEY,
    .version = PANEL_KIT_QUIET_VERSION,
    SETTINGS_BLOB(s_quiet, PANEL_KIT_QUIET_FIRST_SIZE),
    .fields = s_quiet_fields,
    .field_count = ARRAY_LENGTH(s_quiet_fields),
    .companion = &panel_kit_custom_theme_schema,
};

const SettingsSchema panel_kit_night_schema = {
    .key = PANEL_KIT_NIGHT_KEY,
    .version = PANEL_KIT_NIGHT_VERSION,
    SETTINGS_BLOB(s_night, PANEL_KIT_NIGHT_FIRST_SIZE),
    .fields = s_night_fields,
    .field_count = ARRAY_LENGTH(s_night_fields),
    .companion = &s_quiet_schema,
};

/** @brief Whether a layout names at least one real panel, so a cleared or corrupt grid does not count. */
static bool layout_set(const char *layout)
{
    return layout_has_any_block(layout, MOD_TYPE_COUNT);
}

const char *panel_kit_layout(void)
{
    Role role = role_switch_role();

    // the role was picked on the same test. this catches a blob that went bad after it was
    if (role == ROLE_QUIET && layout_set(s_quiet.layout))
    {
        return s_quiet.layout;
    }

    if (role == ROLE_NIGHT && layout_set(s_night.layout))
    {
        return s_night.layout;
    }

    return panel_kit_day_layout();
}

uint8_t panel_kit_theme(void)
{
    Role role = role_switch_role();
    uint8_t theme = role == ROLE_QUIET ? s_quiet.theme : role == ROLE_NIGHT ? s_night.theme : LAYOUT_THEME_DAY;

    // a theme past the ones this build has counts as the day's, so the marker can sit clear of them
    return theme < THEME_COUNT ? theme : settings_u8(SETTING_THEME);
}

bool panel_kit_places_module(uint8_t type)
{
    return layout_places_module(panel_kit_day_layout(), type) || layout_places_module(s_night.layout, type) ||
           layout_places_module(s_quiet.layout, type);
}

/**
 * @brief Work out which layout should be showing and switch if it is not already.
 *
 * @return True when the layout changed, so the caller knows to rebuild rather than just repaint.
 */
static bool layout_sync(void)
{
    return role_switch_sync(&s_night.schedule, layout_set(s_night.layout), layout_set(s_quiet.layout));
}

void layout_switch_init(void)
{
    // the engine does not exist yet, so settle the role and let the first build read it. that build
    // draws Quiet Time as it stands, so a launch inside Quiet Time is not a flip to repaint for
    layout_sync();
    role_switch_quiet_moved();
}

void layout_switch_settings_changed(void)
{
    // the caller rebuilds unconditionally straight after, so there is nothing to do here but
    // move the role before it does
    layout_sync();
}

void layout_switch_tick(void)
{
    bool changed = layout_sync();

    // the panels that draw Quiet Time are tagged as system readings, and nothing else raises that tag
    // on a tick. it is read every tick, so a flip the rebuild below covers is not repainted next minute
    bool quiet_moved = role_switch_quiet_moved();

    if (changed)
    {
        // the face settles anything holding a layer the rebuild is about to destroy
        panel_kit_before_rebuild();

        // a swap moves every cell, which is more than a repaint can express. this covers the
        // Quiet Time panels too, so there is nothing else to do
        engine_rebuild();
        return;
    }

    if (quiet_moved)
    {
        // Quiet Time flipped without changing the layout, which is what happens when no Quiet
        // layout is assigned. whatever shows it still needs telling
        engine_mark_dirty_tags(FEATURE_SYSTEM);
    }
}

/** @} */
