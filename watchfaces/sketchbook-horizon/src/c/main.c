/**
 * @file main.c
 * @brief Sketchbook entry point: wires services to their stores and drives the slot engine
 * directly (no shell), for whichever scene is picked.
 *
 * The scene reacts to the weather, so it polls every 30 min, and it reacts to the sun, so the
 * minute tick also watches for the palette flipping at sunrise and sunset. It never displays
 * coordinates, so on_coords is left unset and the JS sends none.
 *
 * The stats spots pick what they show, so the health and readings stores are told what is on
 * screen after each save: the heart rate only repaints with a Heart Rate spot, and the phone sends
 * only the complications a spot shows.
 *
 * The watch can wear a Night and a Quiet Time setup as well as the day look, so it asks the role switch
 * which is on show at launch, on each save, on the minute tick, and when the weather brings the sun's
 * times, and rebuilds when it moves. The phone sends the complications the spots of every look show.
 */
#include <pebble.h>

#include "io/appmessage/appmessage.h"
#include "ui/engine/engine.h"
#include "ui/readouts.h"
#include "io/stores/health_store.h"
#include "io/stores/readings_store.h"
#include "io/stores/system_store.h"
#include "io/stores/time_store.h"
#include "io/stores/weather_store.h"
#include "dev/dev_hooks.h"
#include "layout/engine.h"
#include "layout/zones.h"
#include "look/look.h"
#include "stats/spot_readout.h"
#include "anim/anim.h"
#include "persist_keys.h"
#include "system/settings/settings.h"
#include "system/settings/setting_values.h"
#include "settings_schema.h"
#include "system/vibe/vibe.h"

static Window *s_window;

// a heart rate reading can land every second during a workout, and a busy complication can change
// as often, and each one would repaint the whole scene. a reading paints straight away and then
// holds the next ones off for this long
#define READING_HOLD_MS 10000

static AppTimer *s_reading_hold;  ///< Running while health and complication readings are held off, NULL otherwise
static bool s_reading_owed;       ///< A reading landed during the hold and is not on screen yet

#if defined(PBL_ROUND)
// the round screen's one spot is mostly the temperature, so the health store starts only once a
// spot reads it, rather than waking the watch for steps nothing shows
static bool s_health_started;  ///< The health store is running, live or seeded
#endif

static bool s_health_live;     ///< The health store runs live, started here rather than seeded by the dev harness
static uint8_t s_health_reads; ///< The totals it was started reading, SPOT_HEALTH_ flags

static void apply_spots(void);

/**
 * @brief Repaint everything, or rebuild it when the palette baked into the slots has moved.
 *
 * Every full repaint comes through here. It puts the latest health and complication readings up
 * with everything else, so a reading held off until the end of the hold has nothing left to paint.
 *
 * @param rebuild True to rebuild the slots rather than repaint them.
 */
static void repaint(bool rebuild)
{
    s_reading_owed = false;

    if (rebuild)
    {
        // a rebuild makes every slot again, so a burst's copy of its still part goes first rather
        // than sitting in the heap through it
        sketchbook_still_drop();
        engine_rebuild();

        // a rebuild can lay the row out afresh, such as a heart rate sensor coming back, so the
        // stores hear what it shows now
        apply_spots();
    }
    else
    {
        engine_mark_dirty();
    }
}

/** @brief A burst's frame: repaint the scene and leave the readouts alone. */
static void repaint_scene(void)
{
    engine_mark_dirty_tags(SKETCHBOOK_TAG_SCENE);
}

/** @brief Store callback for the system store: any change repaints everything. */
static void on_store_changed(void)
{
    repaint(false);
}

static void on_reading_hold_end(void *data);

/**
 * @brief Paint the latest readings and hold the next ones off for READING_HOLD_MS.
 *
 * A complication whose reading now takes another mark moves the row's boxes, so that paint is a
 * rebuild.
 */
static void paint_readings(void)
{
    repaint(layout_row_stale());
    s_reading_hold = app_timer_register(READING_HOLD_MS, on_reading_hold_end, NULL);
}

/**
 * @brief The hold is over. A reading that landed during it goes up now and starts another hold.
 *
 * @param data Unused.
 */
static void on_reading_hold_end(void *data)
{
    s_reading_hold = NULL;

    if (s_reading_owed)
    {
        paint_readings();
    }
}

/**
 * @brief Paint a reading straight away, or owe it to the end of the hold.
 *
 * A single change after a quiet spell shows at once, and a workout's stream of them paints at most
 * once every READING_HOLD_MS.
 */
static void take_reading(void)
{
    if (s_reading_hold)
    {
        s_reading_owed = true;
        return;
    }

    paint_readings();
}

/** @brief Health store callback: a change only paints when a spot shows a health reading. */
static void on_health_changed(void)
{
    // the steps count towards every change the store reports, so a row without a health spot would
    // otherwise repaint the whole scene each time the wearer walks
    if (!spots_read_health(layout_spot_row()))
    {
        return;
    }

    take_reading();
}

/**
 * @brief Readings store callback: paints for a complication any look shows.
 *
 * The readings mask covers every look the watch can wear, so the store has a Night or Quiet Time
 * look's complications ready before that look comes on. It reports those here all day too, and a
 * change to one the look on show leaves out paints a face with nothing new on it.
 */
static void on_readings_changed(void)
{
    take_reading();
}

/**
 * @brief Start the health store, live, reading the distance too for a distance spot.
 *
 * @param reads The totals the shown spots read, SPOT_HEALTH_ flags. Each costs a flash read a minute,
 * so one no spot shows is left off.
 */
static void health_start(uint8_t reads)
{
    health_store_init((HealthConfig){
        .live = true,
        .sleep = reads & SPOT_HEALTH_SLEEP,
        .active = reads & SPOT_HEALTH_ACTIVE,
        .calories = reads & SPOT_HEALTH_CALORIES,
        .distance = true,
        .persist_key = HEALTH_STORE_KEY,
    }, NULL);
    s_health_live = true;
    s_health_reads = reads;
#if defined(PBL_ROUND)
    s_health_started = true;
#endif
}

/** @brief What the spots of every look the watch can wear read, gathered one look at a time. */
typedef struct
{
    uint16_t mask;  ///< The complications any of them shows
    bool health;    ///< Whether any of them reads the health store
    uint8_t reads;  ///< The health totals any of them reads, for health_start
} SpotsGather;

/** @brief Adds what the spots of the look on show read. */
static void gather_look(void *context)
{
    SpotsGather *gather = context;
    SpotRow row;
    spots_row_now(&row);

    gather->mask |= spots_mask(&row);
    gather->health = gather->health || spots_read_health(&row);
    gather->reads |= spots_health_reads(&row);
}

/**
 * @brief What the spots of the day look and the Night and Quiet Time setups read, so a Night spot's
 * reading is ready when night comes.
 *
 * @return The gather.
 */
static SpotsGather gather_spots(void)
{
    SpotsGather gather = {.mask = 0, .health = false, .reads = 0};
    sketchbook_look_each(gather_look, &gather);
    return gather;
}

/**
 * @brief Tell the stores what the spots show, after the row was laid out. Every rebuild runs it.
 *
 * The phone subscribes to the complications a spot of any look shows and no others. The round screen
 * starts the health store the first time a spot of any look reads it, and keeps it going after, since
 * stopping it would only start it again on the next change of mind. A live store starts again when the
 * totals the spots of any look read change, such as a Sleep spot coming on. A store the dev harness
 * seeded stays seeded, since the harness marks the health store started and the readings store keeps
 * its seed through a reconfigure.
 *
 * The heart rate only repaints the scene with a Heart Rate spot on the row on show. The store keeps
 * every reading current either way, and a role moving rebuilds and comes back through here, so a Night
 * Heart Rate spot still opens on the latest reading without the day look repainting for it.
 */
static void apply_spots(void)
{
    const SpotRow *row = layout_spot_row();
    SpotsGather gather = gather_spots();
    uint8_t reads = gather.reads;

#if defined(PBL_ROUND)
    if (!s_health_started && gather.health)
    {
        health_start(reads);
    }
#endif

    if (s_health_live && reads != s_health_reads)
    {
        health_start(reads);
    }

    health_store_set_shown(spots_show_heart_rate(row) ? HEALTH_SHOWS_HEART_RATE : 0);
    readings_store_reconfigure((ReadingsConfig){.live = true, .mask = gather.mask});
}

/**
 * @brief The time-store rules from the current settings (cadence follows what is on screen).
 *
 * Two things can want the .beats ticker and they are independent: the clock itself, and a date
 * format ending in a reading. A beat is 86.4 seconds, so a date line left on the minute tick
 * sits on a stale number and reports every rollover up to a minute late. The store runs both
 * cadences at once, so the date line can have its ticker while the clock keeps its minute tick.
 */
static TimeConfig time_cfg(void)
{
    bool clock_beats = settings_u8(SETTING_TIME_FORMAT) == TIME_FORMAT_BEATS;

    return (TimeConfig){
        .live = true,
        .minute_tick = !clock_beats,  // .beats replaces the clock, and only the clock
        .beats = clock_beats || readout_date_shows_beats(),
    };
}

/**
 * @brief Take up a settings change: switch scene if it moved, otherwise re-theme.
 *
 * A scene change puts the new scene up and themes it. Any other change only needs the theme read
 * again. A save from the phone runs this through take_settings, and so does the dev harness, at
 * startup and on every step of a walk, so a walk that picks a scene draws it the way a real save
 * would. A Night or Quiet Time look coming on runs it too, since the look can wear another scene.
 */
static void apply_settings_change(void)
{
    if (!sketchbook_scene_reselect())
    {
        sketchbook_apply_theme();
    }
}

/**
 * @brief Read the setups afresh, put on the look the hour calls for, and take it up.
 *
 * A save can change the setups, and so can a step of a dev walk, so both run this. The rebuild after
 * it runs anyway, so whether the role moved does not matter here.
 */
static void take_settings(void)
{
    sketchbook_look_load();
    (void)sketchbook_look_sync();
    apply_settings_change();
}

/**
 * @brief Put on the look the hour and Quiet Time call for, with its scene and palette when it moved.
 *
 * @return True when the look on show moved, which moves every zone, so the caller rebuilds.
 */
static bool sync_look(void)
{
    if (!sketchbook_look_sync())
    {
        return false;
    }

    apply_settings_change();
    return true;
}

/**
 * @brief Weather store callback: any change repaints everything, and a sunset that lands in the evening
 * can mean night has already begun, so a Night look that comes on with it rebuilds.
 */
static void on_weather_changed(void)
{
    repaint(sync_look());
}

/**
 * @brief Redraw after a settings change: switch scene if it moved, re-theme, rebuild, re-arm.
 *
 * @param time_or_date_changed True if a time or date format changed (unused: a rebuild re-pulls
 * every readout anyway, and the ticker is re-armed on every change, since Hourly Vibration picks it
 * too).
 */
static void on_settings_changed(bool time_or_date_changed)
{
    take_settings();
    anim_enable(sketchbook_animation(), sketchbook_raise_delay(), sketchbook_low_battery_rest());
    repaint(true);

    time_store_reconfigure(time_cfg());  // on every change, since the formats pick it
}

/**
 * @brief Tick callback: repaint the scene and the slots.
 *
 * On the one minute the sun comes up or goes down the whole palette changes, and the text
 * colours are baked into the slot layers, so that minute needs a rebuild rather than a
 * repaint. Every other minute takes the cheap path.
 *
 * Night and Quiet Time can start or end with the minute, and the SDK says nothing when Quiet Time
 * flips, so the tick is also where a Night or Quiet Time look comes on and goes off.
 */
static void on_time_tick(void)
{
    bool moved = sync_look();
    repaint(sketchbook_palette_changed() || moved);
}

/**
 * @brief A Quick View card is about to come or go: move the face to where it sits for the card's
 * final place, before the card moves.
 *
 * The face moves once, at the start, rather than after every step of the card's slide. The slide
 * is only a handful of steps and overshoots its place by a few rows before it settles, so a face
 * following it jerks up in steps and bounces, and builds its slots again at every one. Moving first
 * means the card slides in over the space the face opened for it, and slides out over the face
 * already back in place.
 *
 * @param final_area The screen the card will leave open.
 * @param context Unused.
 */
static void on_quick_view_will_change(GRect final_area, void *context)
{
    if (sketchbook_quick_view_open(final_area.origin.y + final_area.size.h))
    {
        repaint(true);
    }
}

/**
 * @brief Catch up with the card once it has settled, and at startup with a card already up.
 *
 * @param context Unused.
 */
static void on_quick_view_did_change(void *context)
{
    GRect open = layer_get_unobstructed_bounds(window_get_root_layer(s_window));
    if (sketchbook_quick_view_open(open.origin.y + open.size.h))
    {
        repaint(true);
    }
}

static void init(void)
{
    // one schema for the whole face, with the scene choice alongside the palette and layout
    settings_init(sketchbook_settings_schema());

    // the setups are read now, since the stores below gather what every look the watch can wear shows.
    // which one is on show waits for the clock
    sketchbook_look_load();

    // each store owns its own source. init starts it (live) or seeds it
    // dev mode seeds every store (live=false) from paf.dev.config.json, or the fixture where it
    // names none, so screenshots come out the same every time
    if (!dev_seed_stores())
    {
        system_store_init((SystemConfig){.live = true, .vibe = vibe_bt_transition}, NULL);

        // the row is laid out later with the engine, but the stores start now, so they take what the
        // spots of every look read straight from the settings
        SpotsGather gather = gather_spots();

        // the rectangle's row shows the health readings in its default picks, so its store always
        // runs. the round screen's one spot only needs it once a look picks steps or a distance
#if defined(PBL_ROUND)
        if (gather.health)
        {
            health_start(gather.reads);
        }
#else
        health_start(gather.reads);
#endif
        readings_store_init((ReadingsConfig){.live = true, .mask = gather.mask}, NULL);
        time_store_init(time_cfg(), NULL);
        weather_store_init((WeatherConfig){.live = true, .poll_min = 30,
                                           .persist_key = WEATHER_STORE_KEY}, NULL);
    }
#if defined(PBL_ROUND)
    else
    {
        // the harness seeded every store, the health store included
        s_health_started = true;
    }
#endif

    // the time store reads 00:00 until it starts, so the look is only picked now. the role starts on
    // day, so this can say it moved, but nothing is drawn yet and the setup below reads the look on show
    (void)sketchbook_look_sync();

    s_window = window_create();
    sketchbook_setup(s_window);              // fonts + palette, for the chosen scene
    engine_init(s_window, sketchbook_build); // build the scene, chrome, and text slots
    window_stack_push(s_window, true);

    // any store change repaints everything: the scene reads the weather and the clock, so a
    // reading landing changes the picture and not just the numbers. health and complication
    // readings are held off between paints, since during a workout they come every second
    time_store_subscribe(on_time_tick);
    health_store_subscribe(on_health_changed);
    readings_store_subscribe(on_readings_changed);
    weather_store_subscribe(on_weather_changed);
    system_store_subscribe(on_store_changed);
    apply_spots();

    // a face opened with a card already up moves for it straight away
    unobstructed_area_service_subscribe((UnobstructedAreaHandlers){
        .will_change = on_quick_view_will_change,
        .did_change = on_quick_view_did_change,
    }, NULL);
    on_quick_view_did_change(NULL);

    // weather_store owns its channels. main only wires settings
    appmessage_on_settings_changed(on_settings_changed);
    appmessage_open(2048);

    // dev mode only: paint the fixture, or with a walk picked in paf.dev.config.json show its first
    // screen and step on each tap
    dev_start(take_settings);

    // anim_enable watches for nothing in a dev build, so the dev walk keeps the tap to itself
    anim_init(repaint_scene, sketchbook_burst_ticks);
    anim_enable(sketchbook_animation(), sketchbook_raise_delay(), sketchbook_low_battery_rest());
}

static void deinit(void)
{
    unobstructed_area_service_unsubscribe();
    anim_deinit();
    dev_stop();
    readings_store_deinit();
    system_store_deinit();
    engine_deinit();
    sketchbook_teardown();
    window_destroy(s_window);
}

#if DEV_MODE
/**
 * @brief Dev walk hook: pin the burst to one frame, so a walk can shoot a burst a frame at a time.
 *
 * The step's layout reads `step/tick/ticks/extras`, such as `40/12/24/1`. The step's place is only
 * logged, so whatever shoots the walk can tell a tap landed even when two frames look the same. An
 * extras of 1 brings the birds and the shooting star. A missing part reads as 0, and a ticks of 0
 * takes the ordinary burst length. Each part stops growing past 999 and is held to 255 before it is
 * handed on, so a long or mistyped layout cannot wrap.
 *
 * @param layout The step's layout string.
 */
void dev_show_layout(const char *layout)
{
    int part[4] = {0, 0, 0, 0};
    unsigned k = 0;

    for (const char *p = layout; *p && k < ARRAY_LENGTH(part); p++)
    {
        if (*p == '/')
        {
            k++;
        }
        else if (*p >= '0' && *p <= '9')
        {
            part[k] = part[k] < 1000 ? part[k] * 10 + (*p - '0') : part[k];
        }
    }

    uint8_t tick = (uint8_t)(part[1] < UINT8_MAX ? part[1] : UINT8_MAX);
    uint8_t ticks = (uint8_t)(part[2] < UINT8_MAX ? part[2] : UINT8_MAX);
    anim_pin(tick, ticks, part[3] != 0);
    APP_LOG(APP_LOG_LEVEL_INFO, "anim step %d", part[0]);
}
#endif

int main(void)
{
    init();
    app_event_loop();
    deinit();
}
