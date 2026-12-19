/**
 * @file layout_switch.c
 * @brief The layout triggers, wired to the stores, the SDK and the engine.
 *
 * @ingroup family-mosaic
 */
#include "layout_switch.h"

#include "persist_keys.h"
#include "mosaic/custom_colors.h"
#include "mosaic/engine/catalog.h"
#include "mosaic/layout_places.h"
#include "mosaic/theme.h"
#include "ui/engine/engine.h"
#include "clock/nightsched.h"
#include "layout/layout_string.h"
#include "role/role.h"
#include "io/stores/time_store.h"
#include "io/stores/weather_store.h"

#include <stddef.h>

/**
 * @addtogroup family-mosaic
 * @{
 */

/// the wire value for "no layout here". settings_apply_inbox keeps an empty string only for a
/// setting whose default is empty, and this is the default, so an empty one would leave the old
/// grid in place
#define NO_LAYOUT "0"

/// what a night or Quiet Time layout holds for "the same theme as the day's". it sits past every theme, with
/// room for more of them. the settings page sends it too, as THEME_DAY in library.ts
#define LAYOUT_THEME_DAY 31

/**
 * @brief The night layout, its theme, and when to show it.
 */
typedef struct
{
    uint8_t version;
    uint8_t mode;       ///< a NightSchedMode: off, follow the sun, or the fixed pair
    uint8_t start_slot; ///< half-hour slot 0..47, so 21:00 is 42
    uint8_t end_slot;
    char    layout[MOSAIC_LAYOUT_LEN];
    uint8_t theme;      ///< the theme it is drawn in, or LAYOUT_THEME_DAY
} MosaicNight;
_Static_assert(sizeof(MosaicNight) == MOSAIC_NIGHT_FIRST_SIZE + 1, "night blob size is frozen; fields append only");

/**
 * @brief The layout that takes over while Quiet Time is on.
 *
 * There is no mode beside it the way night has one. Leaving the layout unassigned is the off
 * switch, which is the same test that already decides whether the night layout counts.
 */
typedef struct
{
    uint8_t version;
    char    layout[MOSAIC_LAYOUT_LEN];
    uint8_t theme; ///< the theme it is drawn in, or LAYOUT_THEME_DAY
} MosaicQuiet;
_Static_assert(sizeof(MosaicQuiet) == MOSAIC_QUIET_FIRST_SIZE + 1, "quiet blob size is frozen; fields append only");

static MosaicNight s_night;
static MosaicQuiet s_quiet;

#define ENUM_FIELD(owner, member, key, count, dflt) \
    { .id = SETTING_COUNT, .message_key = &MESSAGE_KEY_##key, .type = SETTING_ENUM_U8, \
      .offset = offsetof(owner, member), .enum_count = (count), .default_num = (dflt) }

#define LAYOUT_FIELD(owner, key) \
    { .id = SETTING_COUNT, .message_key = &MESSAGE_KEY_##key, .type = SETTING_CSTRING, \
      .offset = offsetof(owner, layout), .size = MOSAIC_LAYOUT_LEN, .default_str = NO_LAYOUT }

// the times are half-hour slots rather than an "HH:MM" string: one byte instead of six, no parse,
// and the framework's enum_count clamp sanitizes them for free
static const SettingField s_night_fields[] = {
    ENUM_FIELD(MosaicNight, mode, LAYOUT_NIGHT_MODE, NIGHT_SCHED_COUNT, NIGHT_SCHED_OFF),
    ENUM_FIELD(MosaicNight, start_slot, LAYOUT_NIGHT_START, 48, 42), // 21:00
    ENUM_FIELD(MosaicNight, end_slot, LAYOUT_NIGHT_END, 48, 14),     // 07:00
    LAYOUT_FIELD(MosaicNight, LAYOUT_NIGHT),
    ENUM_FIELD(MosaicNight, theme, LAYOUT_NIGHT_THEME, LAYOUT_THEME_DAY + 1, LAYOUT_THEME_DAY),
};

static const SettingField s_quiet_fields[] = {
    LAYOUT_FIELD(MosaicQuiet, LAYOUT_QUIET),
    ENUM_FIELD(MosaicQuiet, theme, LAYOUT_QUIET_THEME, LAYOUT_THEME_DAY + 1, LAYOUT_THEME_DAY),
};

static const SettingsSchema s_quiet_schema = {
    .key = MOSAIC_QUIET_KEY,
    .version = MOSAIC_QUIET_VERSION,
    SETTINGS_BLOB(s_quiet, MOSAIC_QUIET_FIRST_SIZE),
    .fields = s_quiet_fields,
    .field_count = ARRAY_LENGTH(s_quiet_fields),
    .companion = &mosaic_custom_theme_schema,
};

const SettingsSchema mosaic_night_schema = {
    .key = MOSAIC_NIGHT_KEY,
    .version = MOSAIC_NIGHT_VERSION,
    SETTINGS_BLOB(s_night, MOSAIC_NIGHT_FIRST_SIZE),
    .fields = s_night_fields,
    .field_count = ARRAY_LENGTH(s_night_fields),
    .companion = &s_quiet_schema,
};

static Role s_role; // which of the three layouts is on screen

/** @brief Whether a layout names at least one real panel, so a cleared or corrupt grid does not count. */
static bool layout_set(const char *layout)
{
    return layout_has_any_block(layout, MOD_TYPE_COUNT);
}

const char *mosaic_layout(void)
{
    // the role was picked on the same test. this catches a blob that went bad after it was
    if (s_role == ROLE_QUIET && layout_set(s_quiet.layout))
    {
        return s_quiet.layout;
    }

    if (s_role == ROLE_NIGHT && layout_set(s_night.layout))
    {
        return s_night.layout;
    }

    return mosaic_day_layout();
}

uint8_t mosaic_theme(void)
{
    uint8_t theme = s_role == ROLE_QUIET ? s_quiet.theme : s_role == ROLE_NIGHT ? s_night.theme : LAYOUT_THEME_DAY;

    // a theme past the ones this build has counts as the day's, so the marker can sit clear of them
    return theme < THEME_COUNT ? theme : settings_u8(SETTING_THEME);
}

bool mosaic_places_module(uint8_t type)
{
    return layout_places_module(mosaic_day_layout(), type) || layout_places_module(s_night.layout, type) ||
           layout_places_module(s_quiet.layout, type);
}

// what Quiet Time read last time we looked. the panels that draw it are tagged as system readings
// and nothing else raises that tag on a tick, so noticing the flip here is what keeps them honest
static bool s_quiet_was_on;

/**
 * @brief Whether the night window is open right now.
 *
 * The sun times are used however old they are. Near the solstices last month's sunset is within
 * minutes of tonight's, but near the equinoxes it moves about an hour a month, so night can switch
 * on up to an hour off. That costs less than dropping to the fixed hours for a reason nobody can
 * see.
 *
 * @return True inside the window. It is never true with no night layout to show.
 */
static bool night_is_on(void)
{
    if (s_night.mode == NIGHT_SCHED_OFF)
    {
        return false;
    }

    const struct tm *now = time_store_tm();
    int minutes = now ? now->tm_hour * 60 + now->tm_min : -1;

    return night_schedule_active(s_night.mode, minutes, weather_store_sunrise(), weather_store_sunset(),
                                 s_night.start_slot * 30, s_night.end_slot * 30, layout_set(s_night.layout));
}

/**
 * @brief Work out which layout should be showing and switch if it is not already.
 *
 * @return True when the layout changed, so the caller knows to rebuild rather than just repaint.
 */
static bool layout_sync(void)
{
    Role want = role_pick(quiet_time_is_active(), layout_set(s_quiet.layout), night_is_on(), layout_set(s_night.layout));
    bool changed = want != s_role;

    s_role = want;
    return changed;
}

void layout_switch_init(void)
{
    // the engine does not exist yet, so settle the role and let the first build read it
    s_quiet_was_on = quiet_time_is_active();
    layout_sync();
}

void layout_switch_settings_changed(void)
{
    // the caller rebuilds unconditionally straight after, so there is nothing to do here but
    // move the role before it does
    layout_sync();
}

void layout_switch_tick(void)
{
    bool quiet = quiet_time_is_active();
    bool quiet_moved = quiet != s_quiet_was_on;
    s_quiet_was_on = quiet;

    if (layout_sync())
    {
        // the face settles anything holding a layer the rebuild is about to destroy
        mosaic_before_rebuild();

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
