/**
 * @file main.c
 * @brief sidereel-emery entry point: wires services to their stores and drives the slot engine
 * directly (no shell).
 *
 * Every store change routes to a tag rather than a blanket repaint. The reel scrolls on its own
 * timer, and a tagless slot would redraw on every one of those frames.
 */
#include <pebble.h>

#include "dev/dev.h"
#include "io/appmessage/appmessage.h"
#include "io/stores/health_store.h"
#include "io/stores/phone_store.h"
#include "io/stores/readings_store.h"
#include "io/stores/system_store.h"
#include "io/stores/time_store.h"
#include "io/stores/weather_store.h"
#include "layout.h"
#include "mosaic/custom_colors.h"
#include "mosaic/draw/header_fonts.h"
#include "mosaic/engine/catalog.h"
#include "mosaic/layout_switch.h"
#include "mosaic/health_shown.h"
#include "mosaic/modules/plugin/plugin_panel.h"
#include "mosaic/phone_gate.h"
#include "persist_keys.h"
#include "reel/reel.h"
#include "settings_schema.h"
#include "system/settings/settings.h"
#include "system/vibe/vibe.h"
#include "ui/engine/engine.h"

// the health store's heart rate records, which a watch with no sensor has nothing to put in
#if defined(PBL_PLATFORM_GABBRO)
#define HEART_PART(part) NULL
#else
#define HEART_PART(part) part
#endif

static Window *s_window;

/**
 * @brief The time-store rules.
 *
 * The reel scrolls on the minute whatever the time format says, so unlike the shell faces the
 * minute tick never turns off. .beats carries no hour for the pennant, so it is not run here.
 *
 * @return The config to start or reconfigure the time store with.
 */
static TimeConfig time_cfg(void)
{
    return (TimeConfig){
        .live = true,
        .minute_tick = true,
        .beats = false,
    };
}

/**
 * @brief Settles what a settings change moves outside the cells: which layout wins, the face colours, and the
 * header font. The dev walks run it after each step, before they rebuild.
 */
static void apply_look(void)
{
    // a layout or its trigger may have changed, so settle the role before the rebuild reads it
    layout_switch_settings_changed();

    mosaic_before_rebuild();
    mosaic_apply_header_font();
}

/**
 * @brief Redraw after a settings change: settle the reel, re-colour, rebuild the slots.
 *
 * @param time_or_date_changed True if the time or date format changed (unused: a rebuild
 * re-pulls every readout anyway).
 */
static void on_settings_changed(bool time_or_date_changed)
{
    // a Plugin panel may have been placed, taken off, or pointed at other readings. the store drops the
    // slots no panel shows any more, so it goes ahead of the redraw. it returns at once when its mask and
    // icon size are unchanged, and a store dev mode seeded stays on its seed
    readings_store_reconfigure(plugin_panels_readings());

    apply_look();
    engine_rebuild();

    time_store_reconfigure(time_cfg());
    // a phone battery panel may have been placed or taken off, which starts or stops the phone's
    // updates for it
    phone_gate_settings_changed();
    mosaic_apply_health_shown();
}

static void on_time_tick(void)
{
    // the reel marks its own tag
    // a plain one-minute step scrolls, unless the wearer turned Reduce Motion on
    reel_set_minute(time_store_tm()->tm_min, !sidereel_reduce_motion());

    engine_mark_dirty_tags(FEATURE_TIME | (plugin_panels_show_a_moment() ? FEATURE_READINGS : 0));

    // buzzes once at the top of each hour, and stays quiet when the face reopens in minute 0
    vibe_hourly(time_store_tm(), settings_u8(SETTING_HOURLY_VIBE));
    layout_switch_tick();
}

// the store callbacks are void(*)(void) so they cannot carry their own tag
static void on_health_changed(void)
{
    vibe_goal();
    engine_mark_dirty_tags(FEATURE_HEALTH);
}

static void on_weather_changed(void)
{
    engine_mark_dirty_tags(FEATURE_WEATHER);
    // a sunset arriving mid-evening can mean the layout should already have swapped
    layout_switch_tick();
}

static void on_system_changed(void)
{
    engine_mark_dirty_tags(FEATURE_SYSTEM | TAG_CHROME);
}

static void on_phone_changed(void)
{
    engine_mark_dirty_tags(FEATURE_PHONE);
}

static void on_readings_changed(void)
{
    engine_mark_dirty_tags(FEATURE_READINGS);
}

/**
 * @brief Takes the custom colours a save or a restore brings. The settings save writes the two blobs after
 * this, and the overflow key, which sits outside the settings chain, is written here. A dev build writes
 * neither.
 *
 * @param value The joined Look string the phone sent.
 */
static void receive_custom_colors(const char *value)
{
    mosaic_set_custom_colors(value);
    mosaic_save_custom_more();
}

static void init(void)
{
    settings_init(sidereel_settings_schema());
    dev_force_settings();

    // each store owns its own source. init starts it (live) or seeds it. dev mode seeds every
    // store from a fixed fixture (live=false) for deterministic screenshots
    if (!dev_seed_stores())
    {
        system_store_init((SystemConfig){.live = true, .vibe = vibe_bt_transition}, NULL);
        // the phone's battery, from the Pebble app's Phone plugin. it hears the phone come and go
        // through the live system store above, and clears its reading while the phone is away
        phone_gate_start();
        // all of it is read whatever panels are placed. a graph that only shows on the night or quiet layout,
        // or one added later, then has its hour and its day ready instead of coming up nearly empty. the goal
        // buzz reads the totals too. it costs a round of reads and a save a minute, while the watch is awake anyway
        health_store_init((HealthConfig){.live = true, .calories = true,
                                         .sleep = true, .active = true,
                                         .hr_history = HEART_PART(HEALTH_HR_HISTORY), .step_history = HEALTH_STEP_HISTORY, .distance = true,
                                         .persist_key = HEALTH_STORE_KEY}, NULL);
        mosaic_apply_health_shown();
        time_store_init(time_cfg(), NULL);
        // the health store reads its totals without calling back, so the goal buzz takes its first
        // look here. it waits for the time store, since it files each goal under the day
        vibe_goal();
        weather_store_init((WeatherConfig){.live = true, .poll_min = 30,
                                           .persist_key = WEATHER_STORE_KEY}, NULL);
        // what the placed Plugin panels show, from plugins on the phone or the Pebble app's complications
        readings_store_init(plugin_panels_readings(), NULL);
    }

    // settle which layout wins before the first build, so a watchface launched after dark comes
    // up on the night layout instead of flashing the day one
    layout_switch_init();

    s_window = window_create();
    sidereel_setup();

    // the reel's first paint happens inside engine_init, so it needs the right minute already
    // settled at offset zero. never animate this one
    reel_set_minute(time_store_tm()->tm_min, false);

    engine_init(s_window, sidereel_build);
    window_stack_push(s_window, true);

    time_store_subscribe(on_time_tick);
    health_store_subscribe(on_health_changed);
    weather_store_subscribe(on_weather_changed);
    system_store_subscribe(on_system_changed);
    phone_store_subscribe(on_phone_changed);
    readings_store_subscribe(on_readings_changed);

    // weather_store owns its channel. main only wires settings
    appmessage_on_settings_changed(on_settings_changed);

    // the packed appearance string is too big for one persist slot, so it arrives and leaves
    // through the long text channel rather than the settings field table
    appmessage_set_long_text(MESSAGE_KEY_APPEARANCE_CUSTOM_COLORS, MOSAIC_CUSTOM_COLORS_CAP, mosaic_get_custom_colors,
                             receive_custom_colors);
    appmessage_open(4096);

    dev_start(apply_look);
}

static void deinit(void)
{
    dev_stop();
    reel_cancel();  // the scroll marks the reel layer dirty, and it is about to go away
    system_store_deinit();
    // the readings store holds its panels' icons
    readings_store_deinit();
    engine_deinit();
    sidereel_teardown();
    window_destroy(s_window);
}

int main(void)
{
    init();
    app_event_loop();
    deinit();
}
