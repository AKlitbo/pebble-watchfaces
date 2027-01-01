/**
 * @file main.c
 * @brief runtime-emery entry point: wires services to their stores and drives the slot
 * engine directly (no shell).
 *
 * The readout slots can show the weather, so it polls the phone for it every 30 min. It never
 * displays coordinates, so on_coords is left unset and the JS sends none.
 *
 * The watch can wear a Night and a Quiet Time setup as well as the day look, so it asks the role switch
 * again on every tick, after every save, and when the weather lands with the sun's times.
 */
#include <pebble.h>

#include "io/appmessage/appmessage.h"
#include "ui/engine/engine.h"
#include "io/stores/health_store.h"
#include "io/stores/system_store.h"
#include "io/stores/time_store.h"
#include "io/stores/weather_store.h"
#include "dev/dev_hooks.h"
#include "layout.h"
#include "look/look.h"
#include "persist_keys.h"
#include "system/settings/settings.h"
#include "system/settings/setting_values.h"
#include "settings_schema.h"
#include "system/vibe/vibe.h"

// weather polls the phone this often
#define WEATHER_POLL_MIN 30

static Window *s_window;

static HealthConfig s_health;  ///< what the health store was last started with
static bool s_health_live;     ///< false while the dev harness holds the store on its seed

/**
 * @brief The time-store rules from the current settings. The cadence follows the time format.
 */
static TimeConfig time_cfg(void)
{
    bool beats = settings_u8(SETTING_TIME_FORMAT) == TIME_FORMAT_BEATS;

    return (TimeConfig){
        .live = true,
        .minute_tick = !beats,  // .beats replaces the clock
        .beats = beats,
    };
}

/** @brief Whether any slot of the look on show shows a readout. */
static bool look_shows(uint8_t readout)
{
    for (uint8_t slot = 0; slot < SLOT_COUNT; slot++)
    {
        if (vscode_slot(slot) == readout)
        {
            return true;
        }
    }

    return false;
}

/** @brief Whether any slot shows a readout, in any look the watch can wear. */
static bool slot_shows(ReadoutId readout)
{
    return runtime_look_any(look_shows, readout);
}

/**
 * @brief The health-store rules from the current settings.
 *
 * Sleep, active time, calories, and distance each cost a flash read a minute, so each is read only
 * while a slot shows it. A Night or Quiet Time slot counts, so its reading is ready when the look comes on.
 */
static HealthConfig health_cfg(void)
{
    return (HealthConfig){
        .live = true,
        .sleep = slot_shows(READOUT_SLEEP),
        .active = slot_shows(READOUT_ACTIVE),
        .calories = slot_shows(READOUT_CALORIES),
        .distance = slot_shows(READOUT_DISTANCE_KM) || slot_shows(READOUT_DISTANCE_MI),
        .persist_key = HEALTH_STORE_KEY,
    };
}

/**
 * @brief Redraw after a settings change: re-theme, rebuild the slots, re-arm the ticker and the
 * health readings the slots show.
 *
 * @param time_or_date_changed True if a time or date format changed (unused: a rebuild re-pulls
 * every readout anyway, and the ticker is re-armed on every change).
 */
static void on_settings_changed(bool time_or_date_changed)
{
    // the setups may have changed, so read them again and put on the look the hour calls for before
    // the health rules, the theme, and the rebuild below read it. the rebuild runs anyway, so whether
    // the role moved does not matter here
    runtime_look_load();
    (void)runtime_look_sync();

    // before the rebuild, so a slot that has just picked a health reading draws it straight away
    HealthConfig health = health_cfg();
    if (s_health_live && (health.sleep != s_health.sleep || health.active != s_health.active ||
                          health.calories != s_health.calories || health.distance != s_health.distance))
    {
        s_health = health;
        health_store_init(s_health, NULL);
    }

    // re-apply the desktop's fonts, colours, and frame, then rebuild so the text-slots pick them
    // up. the rebuild also re-pulls every readout covering a battery-display / unit / format change
    vscode_apply_theme();
    engine_rebuild();

    time_store_reconfigure(time_cfg());  // on every change, since the time format picks it
}

/**
 * @brief Puts the new look on screen when the role on show moved, the way a Desktop change does, and
 * repaints otherwise.
 */
static void sync_look(void)
{
    if (runtime_look_sync())
    {
        vscode_apply_theme();
        engine_rebuild();
        return;
    }

    engine_mark_dirty();
}

/**
 * @brief Time store callback. Night and Quiet Time can start or end with the minute. The SDK says
 * nothing when Quiet Time flips, so the tick is where the watch sees it.
 */
static void on_time_changed(void)
{
    sync_look();
}

/** @brief Weather store callback. A sunset that lands in the evening can mean night has already begun. */
static void on_weather_changed(void)
{
    sync_look();
}

/** @brief The dev walk's hook before each rebuild. A step can set a setup and its own clock, so the look follows. */
static void dev_apply_look(void)
{
    runtime_look_load();
    (void)runtime_look_sync();
    vscode_apply_theme();
}

static void init(void)
{
    settings_init(vscode_settings_schema());

    // the setups are read now, since the health rules below gather for every look the watch can wear.
    // which one is on show waits for the clock
    runtime_look_load();

    // each store owns its own source. init starts it (live) or seeds it. dev mode seeds
    // every store from a fixed fixture (live=false) for deterministic screenshots
    if (!dev_seed_stores())
    {
        system_store_init((SystemConfig){.live = true, .vibe = vibe_bt_transition}, NULL);
        s_health = health_cfg();
        s_health_live = true;
        health_store_init(s_health, NULL);
        time_store_init(time_cfg(), NULL);
        weather_store_init((WeatherConfig){.live = true, .poll_min = WEATHER_POLL_MIN,
                                           .persist_key = WEATHER_STORE_KEY}, NULL);
    }

    // the time store reads 00:00 until it starts, so the look is only picked now. the role starts on
    // day, so this can say it moved, but nothing is drawn yet and the setup below reads the look on show
    (void)runtime_look_sync();

    s_window = window_create();
    vscode_setup(s_window);              // the desktop's fonts, frame, and colours
    engine_init(s_window, vscode_build); // build the slot layers over the frame
    window_stack_push(s_window, true);

    // any store change repaints all slots (no location store: this face shows no coords). the time and
    // the weather can also bring on another look
    time_store_subscribe(on_time_changed);
    health_store_subscribe(engine_mark_dirty);
    weather_store_subscribe(on_weather_changed);
    system_store_subscribe(engine_mark_dirty);

    // coords aren't displayed so that channel stays unregistered and the JS sends none
    // weather_store owns the weather channel itself. main only wires settings
    appmessage_on_settings_changed(on_settings_changed);
    appmessage_open(2048);

    // dev mode only: force the theme then paint the fixture then subscribe the tap walk
    dev_start(dev_apply_look);
}

static void deinit(void)
{
    dev_stop();
    system_store_deinit();
    engine_deinit();
    vscode_teardown();
    window_destroy(s_window);
}

int main(void)
{
    init();
    app_event_loop();
    deinit();
}
