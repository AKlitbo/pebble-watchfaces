/**
 * @file main.c
 * @brief Gridlock start point. Wires the watch services (through the shared stores) to
 * the grid engine directly.
 * @ingroup gridlock_engine
 */
#include <pebble.h>

#include "io/appmessage/appmessage.h"
#include "io/stores/time_store.h"
#include "io/stores/weather_store.h"
#include "io/stores/stock_store.h"
#include "io/stores/calendar_store.h"
#include "io/stores/health_store.h"
#include "io/stores/system_store.h"
#include "io/stores/phone_store.h"
#include "io/stores/music_store.h"
#include "io/stores/readings_store.h"
#include "wire/readings_panels.h"
#include "ui/fonts.h"
#include "draw/fonts.h"
#include "ui/engine/engine.h"
#include "engine/grid_engine.h"
#include "mosaic/engine/catalog.h"
#include "mosaic/draw/header_fonts.h"
#include "system/settings/settings.h"
#include "system/settings/setting_values.h"
#include "settings_schema.h"
#include "mosaic/custom_colors.h"
#include "mosaic/layout_switch.h"
#include "mosaic/health_shown.h"
#include "mosaic/phone_gate.h"
#include "persist_keys.h"
#include "mosaic/theme.h"
#include "system/vibe/vibe.h"

#include "dev/dev.h"

static Window *s_window;

// how often the watch takes a burst of beat gaps for the HRV panel. each burst also reads the heart
// rate, so this is a battery cost on top of the watch's own heart rate sampling
// TODO: tune on a Pebble Time 2, the only watch that reports beat gaps
#define HRV_PERIOD_SEC 300

// the health store's heart rate records, which a watch with no sensor has nothing to put in
#if defined(PBL_PLATFORM_GABBRO)
#define HEART_PART(part) NULL
#else
#define HEART_PART(part) part
#endif

/**
 * @brief How often to sample for HRV, which is not at all unless an HRV panel is on a layout.
 *
 * @return The period in seconds, or 0 for no sampling.
 */
static uint16_t hrv_period(void)
{
    // listed by name, so a panel added later has to be put here to make the watch sample for it
    static const uint8_t panels[] = {
        MOD_HEALTH_HRV, MOD_HEALTH_HRV_TREND, MOD_HEALTH_HEART, MOD_HEALTH_HRV_NIGHT,
        MOD_HEALTH_HRV_HISTORY, MOD_HEALTH_HRV_STATES, MOD_HEALTH_HRV_DAY, MOD_HEALTH_HRV_TUNING,
    };

    for (size_t panel = 0; panel < ARRAY_LENGTH(panels); panel++)
    {
        if (mosaic_places_module(panels[panel]))
        {
            return HRV_PERIOD_SEC;
        }
    }
    return 0;
}

/**
 * @brief Whether a burst that cannot count is measured rather than dropped, which only the panels
 * that show walking readings need. Measuring one holds the sensor on for up to 90 seconds more.
 *
 * @return True when the history, the still against walking, or the tuning panel is on a layout.
 */
static bool hrv_keep_all(void)
{
    return mosaic_places_module(MOD_HEALTH_HRV_HISTORY) || mosaic_places_module(MOD_HEALTH_HRV_STATES) ||
           mosaic_places_module(MOD_HEALTH_HRV_TUNING);
}

/// how often the watch asks the phone for quotes and for the agenda, in minutes. the plugins send each change
/// by themselves, so these only catch one that went missing
#define QUOTES_POLL_MIN 60
#define CALENDAR_POLL_MIN 30

static bool s_music_live;    ///< whether the music store was last started live
static bool s_stock_live;    ///< whether the stock store was last started live
static bool s_calendar_live; ///< whether the calendar store was last started live
static bool s_stores_seeded; ///< whether dev mode seeded every store, which a save leaves alone

// the icon size the Plugin panels draw at, which the watch sends in its ask so the phone sends icons that fit
#define READINGS_ICON_SIDE PBL_IF_ROUND_ELSE(19, 14)

// READINGS_PANELS holds one record for each watch number, MOD_PLUGIN_1 first, so the ids and the records
// have to line up one for one
_Static_assert(MOD_PLUGIN_16 - MOD_PLUGIN_1 + 1 == READINGS_PANELS_MAX, "one MOD_PLUGIN id for each READINGS_PANELS record");

/**
 * @brief Whether a calendar panel is on any layout.
 *
 * @return True with a Next Event, Agenda, or Timeline panel placed.
 */
static bool calendar_placed(void)
{
    return mosaic_places_module(MOD_CALENDAR_COUNTDOWN) || mosaic_places_module(MOD_CALENDAR_AGENDA) ||
           mosaic_places_module(MOD_CALENDAR_FREEBUSY);
}

/**
 * @brief The slots the Plugin panels read, across every layout the watch holds.
 *
 * A panel's watch number picks its record in READINGS_PANELS, and the record says which slots its fields
 * sit in. Only the day, night, and Quiet Time layouts reach the watch, so a panel the settings page keeps
 * on a spare layout asks for nothing until that layout is given a job.
 *
 * @return One bit for each slot a placed panel shows, or 0 with none placed.
 */
static uint16_t readings_mask(void)
{
    ReadingsPanels panels;
    readings_panels_read(settings_plugin_panels(), &panels);

    uint16_t mask = 0;
    for (uint8_t number = 0; number < READINGS_PANELS_MAX; number++)
    {
        if (mosaic_places_module(MOD_PLUGIN_1 + number))
        {
            mask |= readings_panel_mask(&panels.panel[number]);
        }
    }
    return mask;
}

/**
 * @brief Starts the music, stock, and calendar stores live only while a panel that shows them is on any
 * layout, and again when a save adds the first one or takes the last one off. Hands the readings store
 * the slots the placed Plugin panels read.
 *
 * All three come from plugins, and the phone sends every change, so a live store with nothing showing it
 * would wake the watch for each one. A music or stock store started not live tells the phone so, and the
 * phone stops sending. The phone store follows its own panels the same way, in mosaic/phone_gate.h.
 *
 * The readings store always starts live, even with no panel placed. Its mask then says it shows nothing,
 * so the phone ends a subscription an earlier layout asked for and asks for no permission. A save calls
 * reconfigure every time, which returns at once when the mask and the icon size are unchanged.
 *
 * @param first True at launch, when the stores start whatever they were before.
 */
static void apply_feed_rules(bool first)
{
    if (s_stores_seeded)
    {
        return;
    }

    bool music_live = mosaic_places_module(MOD_MUSIC_NOW_PLAYING);
    if (first || music_live != s_music_live)
    {
        s_music_live = music_live;
        music_store_init((MusicConfig){.live = music_live}, NULL);
    }

    bool stock_live = mosaic_places_module(MOD_STOCK_QUOTE) || mosaic_places_module(MOD_STOCK_WATCHLIST);
    if (first || stock_live != s_stock_live)
    {
        s_stock_live = stock_live;
        stock_store_init((StockConfig){.live = stock_live, .poll_min = QUOTES_POLL_MIN, .persist_key = STOCK_STORE_KEY}, NULL);
    }

    bool calendar_live = calendar_placed();
    if (first || calendar_live != s_calendar_live)
    {
        s_calendar_live = calendar_live;
        calendar_store_init((CalendarConfig){.live = calendar_live, .poll_min = CALENDAR_POLL_MIN,
                                             .persist_key = CALENDAR_STORE_KEY}, NULL);
    }

    ReadingsConfig readings = {.live = true, .mask = readings_mask(),
                               .icon_size = GSize(READINGS_ICON_SIDE, READINGS_ICON_SIDE)};
    if (first)
    {
        readings_store_init(readings, NULL);
    }
    else
    {
        readings_store_reconfigure(readings);
    }
}

/** @brief Hands the health store the wearer's HRV settings and what the placed panels need. */
static void apply_hrv_rules(void)
{
    health_store_set_hrv_rules((uint16_t)gridlock_hrv_still_mg(), (uint16_t)gridlock_hrv_walk_steps(),
                               (uint16_t)gridlock_hrv_settle_gaps(), (HrvCount)gridlock_hrv_count(), hrv_keep_all(),
                               mosaic_places_module(MOD_HEALTH_HRV_TUNING));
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
#if defined(DEV_WALK_FROM_CONFIG)
    // a walk from the dev config sets each screen's colours through dev_show_layout. a dev build never
    // saves, so the phone sends its saved colours back on every launch, and they would land over the
    // walk after its first screen. the dev config cannot hold this key, since it rides the long text
    // channel rather than the settings table, so the face drops it while such a walk runs
    (void)value;
#else
    mosaic_set_custom_colors(value);
    mosaic_save_custom_more();
#endif
}

/**
 * @brief Signs this face's fonts up under their font slots.
 */
static void load_fonts(void)
{
    fonts_register(FONT_TEKO_96, fonts_load_custom_font(resource_get_handle(RESOURCE_ID_FONT_TEKO_96)));
    fonts_register(FONT_TEKO_88, fonts_load_custom_font(resource_get_handle(RESOURCE_ID_FONT_TEKO_88)));
    fonts_register(FONT_TEKO_72, fonts_load_custom_font(resource_get_handle(RESOURCE_ID_FONT_TEKO_72)));
    fonts_register(FONT_TEKO_54, fonts_load_custom_font(resource_get_handle(RESOURCE_ID_FONT_TEKO_54)));
    fonts_register(FONT_TEKO_46, fonts_load_custom_font(resource_get_handle(RESOURCE_ID_FONT_TEKO_46)));
    fonts_register(FONT_TEKO_34, fonts_load_custom_font(resource_get_handle(RESOURCE_ID_FONT_TEKO_34)));
    fonts_register(FONT_TEKO_26, fonts_load_custom_font(resource_get_handle(RESOURCE_ID_FONT_TEKO_26)));
    fonts_register(FONT_TEKO_22, fonts_load_custom_font(resource_get_handle(RESOURCE_ID_FONT_TEKO_22)));
    fonts_register(FONT_TEKO_24, fonts_load_custom_font(resource_get_handle(RESOURCE_ID_FONT_TEKO_24)));
    fonts_register(FONT_STM_14, fonts_load_custom_font(resource_get_handle(RESOURCE_ID_FONT_STM_14)));
    fonts_register(FONT_STM_12, fonts_load_custom_font(resource_get_handle(RESOURCE_ID_FONT_STM_12)));
#if defined(PBL_ROUND)
    fonts_register(FONT_TEKO_80, fonts_load_custom_font(resource_get_handle(RESOURCE_ID_FONT_TEKO_80)));
    fonts_register(FONT_TEKO_64, fonts_load_custom_font(resource_get_handle(RESOURCE_ID_FONT_TEKO_64)));
    fonts_register(FONT_TEKO_42, fonts_load_custom_font(resource_get_handle(RESOURCE_ID_FONT_TEKO_42)));
#endif
    fonts_register(FONT_TEKO_18, fonts_load_custom_font(resource_get_handle(RESOURCE_ID_FONT_TEKO_18)));
    mosaic_apply_header_font();
}

/**
 * @brief Settles what a settings change moves outside the cells: which layout wins, the window
 * background, and the header font. The dev walks run it after each step, before they rebuild.
 */
static void apply_look(void)
{
    // a layout or its trigger may have changed, so settle the role before the rebuild reads it
    layout_switch_settings_changed();

    // the theme may have changed so re-apply the window background, and the header font may have
    // changed so swap it (which does nothing when unchanged) before rebuilding the cells
    mosaic_before_rebuild();
    mosaic_apply_header_font();
}

void mosaic_before_rebuild(void)
{
    engine_set_background(theme_background(mosaic_theme()));
}

/**
 * @brief Redraws after the settings change.
 *
 * @param time_or_date_changed True if a time or date format changed (unused: a rebuild
 * re-pulls every readout anyway).
 */
static void on_settings_changed(bool time_or_date_changed)
{
    // a panel that a plugin feeds may have been placed or taken off, which starts or stops the phone's
    // updates for it. a store that starts puts its saved reading back, so it goes ahead of the redraw
    phone_gate_settings_changed();
    apply_feed_rules(false);
    apply_look();
    engine_rebuild();

    // an HRV panel may have been placed or taken off, which turns the sampling on or off
    apply_hrv_rules();
    health_store_set_hrv_period(hrv_period());
    mosaic_apply_health_shown();
}

// buzz for an upcoming calendar event. only runs when a Calendar panel is on the layout so a face
// without one stays quiet. each reminder fires as its lead time crosses. the 60s window means the
// once-a-minute tick lands in it exactly once so a reminder never buzzes twice and a fresh launch
// never buzzes for an event already past the mark. vibe_choice stays silent during quiet time
static void calendar_vibe(void)
{
    if (!calendar_placed())
    {
        return;
    }

    uint8_t mode = gridlock_calendar_vibe_mode();
    if (mode == CAL_VIBE_MODE_NONE)
    {
        return;
    }

    // the mode says which reminders fire. the 15 min one only runs on the full schedule and the
    // 5 min one drops out when it is start-only. on start fires in every non-none mode. each active
    // reminder pairs with its own vibe pick
    const int lead_s[] = {15 * 60, 5 * 60, 0};
    const bool active[] = {mode == CAL_VIBE_MODE_15_5_START,
                           mode == CAL_VIBE_MODE_15_5_START || mode == CAL_VIBE_MODE_5_START,
                           true};
    const uint8_t vibe[] = {gridlock_calendar_vibe_15min(),
                            gridlock_calendar_vibe_5min(),
                            gridlock_calendar_vibe_start()};

    time_t now = time(NULL);
    const CalendarStrip *strip = calendar_store_strip();

    for (int t = 0; t < 3; t++)
    {
        if (!active[t] || vibe[t] == VIBE_NONE)
        {
            continue;
        }
        for (uint8_t i = 0; i < strip->count; i++)
        {
            const CalendarEvent *event = &strip->event[i];
            if (event->all_day)
            {
                continue; // an all-day event has no real start time to count down to
            }
            int remaining = (int)(event->start - now);
            // the minute the event crosses this lead time. only one tick lands in the 60s window
            if (remaining <= lead_s[t] && remaining > lead_s[t] - 60)
            {
                vibe_choice(vibe[t]);
                break; // one buzz per reminder per tick
            }
        }
    }
}

/**
 * @brief Whether any reading the face shows is a moment the watch writes as a time.
 *
 * A panel's repaint tags come from its def when the grid is built, so a reading cannot add the time tag
 * on its own. A moment reads as a clock time under a day away and a weekday past it, so the minute tick
 * repaints the Plugin panels while one shows.
 *
 * @return True when a shown slot holds a moment.
 */
static bool readings_show_a_moment(void)
{
    for (uint8_t slot = 0; slot < READINGS_FACE_SLOTS; slot++)
    {
        bool with_unit;
        const ReadingSlot *reading = readings_store_slot(slot);
        if (reading && readings_slot_shows(reading, &with_unit) == READING_SHOWS_MOMENT)
        {
            return true;
        }
    }
    return false;
}

// a change in a store marks that store's own hub tag, so the engine only repaints the cells that
// read from it instead of the whole grid
// vibe_hourly buzzes once at the top of each hour with the pattern the user picked, and its first
// call after launch only remembers the hour, so reopening the face in minute 0 stays quiet
static void on_time_changed(void)
{
    vibe_hourly(time_store_tm(), gridlock_hourly_vibe());
    calendar_vibe();
    layout_switch_tick();

    // the weather store drops an hour or a day that is over without calling back, so the weather
    // panels are drawn again as one ends. a quarter hour catches the time zones that sit 30 or 45
    // minutes off, and costs four draws an hour
    bool quarter = time_store_tm()->tm_min % 15 == 0;
    engine_mark_dirty_tags(FEATURE_TIME | (quarter ? FEATURE_WEATHER : 0) |
                           (readings_show_a_moment() ? FEATURE_READINGS : 0));
}

static void on_weather_changed(void)
{
    layout_switch_tick();
    engine_mark_dirty_tags(FEATURE_WEATHER);
}

static void on_stock_changed(void)
{
    engine_mark_dirty_tags(FEATURE_STOCK);
}

static void on_calendar_changed(void)
{
    engine_mark_dirty_tags(FEATURE_CALENDAR);
}

static void on_health_changed(void)
{
    vibe_goal();
    engine_mark_dirty_tags(FEATURE_HEALTH);
}

static void on_system_changed(void)
{
    engine_mark_dirty_tags(FEATURE_SYSTEM);
}

static void on_phone_changed(void)
{
    engine_mark_dirty_tags(FEATURE_PHONE);
}

static void on_music_changed(void)
{
    engine_mark_dirty_tags(FEATURE_MUSIC);
}

static void on_readings_changed(void)
{
    engine_mark_dirty_tags(FEATURE_READINGS);
}

#if DEV_MODE
/**
 * @brief Logs the free heap on a dev build, read on the round emulator with a full layout to check the
 * face still has room for its icons and album art.
 *
 * @param data Unused.
 */
static void log_free_heap(void *data)
{
    (void)data;
    APP_LOG(APP_LOG_LEVEL_INFO, "free heap: %u bytes", (unsigned)heap_bytes_free());
}
#endif

static void init(void)
{
    settings_init(gridlock_settings_schema());

    // each store owns its own source. init starts it (live) or seeds it. dev mode applies the
    // settings paf.dev.config.json gives, then seeds every store (live=false) for deterministic
    // screenshots, so it runs before the stores and the engine come up
    s_stores_seeded = dev_seed_stores();
    if (!s_stores_seeded)
    {
        system_store_init((SystemConfig){.live = true, .vibe = vibe_bt_transition}, NULL);
        // the phone's battery, from the Pebble app's plugin. it hears the phone come and go through the
        // live system store above, and clears its reading while the phone is away
        phone_gate_start();
        // the health graphs and the sleep, active time, and calories panels read these. the heart rate
        // day is named whatever is placed, so its log read runs at every launch, after the paint.
        // naming it only with BPM Today placed would leave a BPM Today added later empty until the
        // face next launched, since a settings save does not start the store again
        // the HRV rules go in with the start, since a relaunch puts the last reading back up by them
        health_store_init((HealthConfig){.live = true, .hr_history = HEART_PART(HEALTH_HR_HISTORY), .hr_day = HEART_PART(HEALTH_HR_DAY),
                                         .step_history = HEALTH_STEP_HISTORY, .sleep = true, .active = true,
                                         .calories = true, .distance = true, .hrv_period_sec = hrv_period(),
                                         .hrv_still_mg = (uint16_t)gridlock_hrv_still_mg(),
                                         .hrv_walk_steps = (uint16_t)gridlock_hrv_walk_steps(),
                                         .hrv_settle_gaps = (uint16_t)gridlock_hrv_settle_gaps(),
                                         .hrv_count = (HrvCount)gridlock_hrv_count(), .hrv_keep_all = hrv_keep_all(),
                                         .hrv_live_redraw = mosaic_places_module(MOD_HEALTH_HRV_TUNING),
                                         .hrv_persist_key = HRV_STORE_KEY,
                                         .persist_key = HEALTH_STORE_KEY}, NULL);
        mosaic_apply_health_shown();
        // run the minute tick only. the .beats readout rides that same tick
        time_store_init((TimeConfig){.live = true, .minute_tick = true, .beats = false}, NULL);
        // the health store reads its totals without calling back, so the goal buzz takes its first
        // look here. it waits for the time store, since it files each goal under the day
        vibe_goal();
        weather_store_init((WeatherConfig){.live = true, .poll_min = 30, .persist_key = WEATHER_STORE_KEY}, NULL);
        // the music, the quotes, and the agenda, each from a plugin and only with a panel to show it
        apply_feed_rules(true);
        // no location_store: Gridlock shows no coordinates
    }

    // settle which layout wins before the window takes its colour and the first build, so a watchface launched
    // after dark comes up on the night layout instead of flashing the day one
    layout_switch_init();

    s_window = window_create();
    mosaic_before_rebuild();
    window_stack_push(s_window, true);

    load_fonts();
    engine_init(s_window, gridlock_build);

    // a store change repaints only the cells that read from that hub (see the wrappers above)
    time_store_subscribe(on_time_changed);
    weather_store_subscribe(on_weather_changed);
    stock_store_subscribe(on_stock_changed);
    calendar_store_subscribe(on_calendar_changed);
    health_store_subscribe(on_health_changed);
    system_store_subscribe(on_system_changed);
    phone_store_subscribe(on_phone_changed);
    music_store_subscribe(on_music_changed);
    readings_store_subscribe(on_readings_changed);

    // the stores own their channels + poll. main only wires settings
    appmessage_on_settings_changed(on_settings_changed);
    // custom colours are stored split across three keys, so they skip the settings table
    // the long text channel splits them on the way in and puts them back together on the way out
    appmessage_set_long_text(MESSAGE_KEY_APPEARANCE_CUSTOM_COLORS, MOSAIC_CUSTOM_COLORS_CAP, mosaic_get_custom_colors,
                             receive_custom_colors);
    appmessage_open(6144);

#ifdef BUILD_WATCHAPP
    // the app opens cold each launch, so ask for weather now instead of waiting for the 30-min poll
    appmessage_request_weather();
#endif

    dev_start(apply_look);

#if DEV_MODE
    // after the first paint, so the cells, the fonts, and any album art already hold their memory
    app_timer_register(2000, log_free_heap, NULL);
#endif
}

static void deinit(void)
{
    dev_stop();
    // the watch keeps the HRV request going for an hour after the face closes, so stop it here
    health_store_deinit();
    system_store_deinit();
    // the album art is a bitmap the music store holds, and the readings store holds its panels' icons
    music_store_deinit();
    readings_store_deinit();
    engine_deinit();
    panel_engine_cleanup();
    modules_cleanup();
    fonts_unload_all();
    window_destroy(s_window);
}

int main(void)
{
    init();
    app_event_loop();
    deinit();
}
