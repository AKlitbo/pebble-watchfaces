/**
 * @file main.c
 * @brief runtime-emery entry point: wires services to their stores and drives the slot
 * engine directly (no shell).
 *
 * The readout slots can show the weather, so it polls the phone for it every 30 min. It never
 * displays coordinates, so on_coords is left unset and the JS sends none.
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
 * On a .beats clock the hourly buzz also asks for a wake at the top of each hour.
 */
static TimeConfig time_cfg(void)
{
    bool beats = settings_u8(SETTING_TIME_FORMAT) == TIME_FORMAT_BEATS;
    bool hourly = settings_u8(SETTING_HOURLY_VIBE) != VIBE_NONE;

    return (TimeConfig){
        .live = true,
        .minute_tick = !beats,  // .beats replaces the clock
        .beats = beats,
        .hourly = hourly,       // a .beats clock still wakes on the hour for the buzz
    };
}

/** @brief Whether any slot shows a readout. */
static bool slot_shows(ReadoutId readout)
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

/**
 * @brief The health-store rules from the current settings.
 *
 * Sleep, active time, and calories each cost a flash read a minute, so each is read only while a
 * slot shows it.
 */
static HealthConfig health_cfg(void)
{
    return (HealthConfig){
        .live = true,
        .sleep = slot_shows(READOUT_SLEEP),
        .active = slot_shows(READOUT_ACTIVE),
        .calories = slot_shows(READOUT_CALORIES),
        .distance = true,
        .persist_key = HEALTH_STORE_KEY,
    };
}

/**
 * @brief Redraw after a settings change: re-theme, rebuild the slots, re-arm the ticker and the
 * health readings the slots show.
 *
 * @param time_or_date_changed True if a time or date format changed (unused: a rebuild re-pulls
 * every readout anyway, and the ticker is re-armed on every change, since Hourly Vibration picks it
 * too).
 */
static void on_settings_changed(bool time_or_date_changed)
{
    // before the rebuild, so a slot that has just picked a health reading draws it straight away
    HealthConfig health = health_cfg();
    if (s_health_live && (health.sleep != s_health.sleep || health.active != s_health.active ||
                          health.calories != s_health.calories))
    {
        s_health = health;
        health_store_init(s_health, NULL);
    }

    // re-apply the desktop's fonts, colours, and frame, then rebuild so the text-slots pick them
    // up. the rebuild also re-pulls every readout covering a battery-display / unit / format change
    vscode_apply_theme();
    engine_rebuild();

    time_store_reconfigure(time_cfg());  // on every change, since the format and the buzz both pick it
}

/**
 * @brief Tick callback: repaint the slots and fire the hourly vibe.
 *
 * vibe_hourly buzzes once per hour however many tickers land in minute 0, and stays silent during
 * quiet time and for VIBE_NONE. On a .beats clock the hour tick time_cfg asks for is what lands it
 * there. The SDK sends no hour tick for the hour the clocks repeat in autumn, so on a .beats clock
 * that hour buzzes only when a beat lands in its minute 0. Catching the rest would take the minute
 * tick, sixty wakes an hour all year for one buzz a year.
 */
static void on_time_tick(void)
{
    engine_mark_dirty();
    vibe_hourly(time_store_tm(), settings_u8(SETTING_HOURLY_VIBE));
}

static void init(void)
{
    settings_init(vscode_settings_schema());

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

    s_window = window_create();
    vscode_setup(s_window);              // the desktop's fonts, frame, and colours
    engine_init(s_window, vscode_build); // build the slot layers over the frame
    window_stack_push(s_window, true);

    // any store change repaints all slots (no location store: this face shows no coords).
    // the time tick also drives the hourly vibe
    time_store_subscribe(on_time_tick);
    health_store_subscribe(engine_mark_dirty);
    weather_store_subscribe(engine_mark_dirty);
    system_store_subscribe(engine_mark_dirty);

    // coords aren't displayed so that channel stays unregistered and the JS sends none
    // weather_store owns the weather channel itself. main only wires settings
    appmessage_on_settings_changed(on_settings_changed);
    appmessage_open(2048);

    // dev mode only: force the theme then paint the fixture then subscribe the tap walk
    dev_start(vscode_apply_theme);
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
