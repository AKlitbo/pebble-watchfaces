/**
 * @file catalog.c
 * @brief The module catalogue. Each module builds its readout from the feature hubs and
 * shows "--" while a reading is still empty (e.g. a health number with no data yet, or
 * weather we have not fetched).
 * @ingroup gridlock_engine
 */
#include "mosaic/engine/catalog.h"
#include "mosaic/modules/system/system_alarm.h"
#include "mosaic/modules/system/system_battery.h"
#include "mosaic/modules/system/system_phone_battery.h"
#include "mosaic/modules/system/system_battery_pair.h"
#include "modules/system/system_connection.h"
#include "modules/music/music_now_playing.h"
#include "modules/plugin/plugin_panel.h"
#include "mosaic/modules/health/health_hr_graph.h"
#include "mosaic/modules/time/time_moon.h"
#include "modules/system/system_quiet.h"
#include "modules/system/system_status.h"
#include "mosaic/modules/weather/weather_feels_like.h"
#include "mosaic/modules/weather/weather_pressure.h"
#include "mosaic/modules/weather/weather_dew_point.h"
#include "mosaic/modules/weather/weather_sun.h"
#include "mosaic/modules/weather/weather_temperature.h"
#include "mosaic/modules/health/health_heartrate.h"
#include "mosaic/modules/health/health_hrv.h"
#include "mosaic/modules/health/health_steps.h"
#include "mosaic/modules/health/health_distance.h"
#include "mosaic/modules/health/health_calories.h"
#include "mosaic/modules/health/health_sleep.h"
#include "mosaic/modules/health/health_activity.h"
#include "mosaic/modules/weather/weather_humidity.h"
#include "mosaic/modules/weather/weather_wind.h"
#include "mosaic/modules/weather/weather_uv.h"
#include "mosaic/modules/weather/weather_hilo.h"
#include "mosaic/modules/weather/weather_precip.h"
#include "mosaic/modules/weather/weather_daylight.h"
#include "mosaic/modules/weather/weather_conditions.h"
#include "mosaic/modules/weather/weather_current.h"
#include "modules/health/health_goals.h"
#include "modules/weather/weather_now.h"
#include "mosaic/modules/weather/weather_solar.h"
#include "modules/weather/weather_forecast_hourly.h"
#include "modules/weather/weather_forecast_daily.h"
#include "modules/stock/stock_quote.h"
#include "modules/stock/stock_watchlist.h"
#include "mosaic/modules/time/time_beats.h"
#include "mosaic/modules/time/time_date.h"
#include "modules/time/time_clock.h"
#include "mosaic/modules/time/time_zone.h"
#include "modules/time/time_analog.h"
#include "mosaic/modules/composite/composite_datetime.h"
#include "mosaic/modules/health/health_steps_graph.h"
#include "modules/calendar/calendar_countdown.h"
#include "modules/calendar/calendar_agenda.h"
#include "modules/calendar/calendar_freebusy.h"
#include "mosaic/modules/time/time_weeknum.h"
#include "mosaic/modules/time/time_dayofyear.h"
#include "mosaic/modules/time/time_epoch.h"
#include "mosaic/modules/time/time_yearend.h"
#include "mosaic/modules/time/time_weekday_dots.h"
#include "mosaic/modules/time/time_moon_countdown.h"
#include "modules/time/time_month.h"
#include "mosaic/modules/time/time_julian.h"
#include "mosaic/modules/time/time_weeksleft.h"
#include "mosaic/modules/time/time_progress.h"
#include "modules/time/time_bignum.h"

// --- catalogue ---
// each def's .sizes is the hand-picked set of sizes the panel allows. keep it in step with
// core/pkjs/module-panels.ts. a reading with nothing beside it sticks to the half sizes (1x2/2x2), since a
// lonely "80%" in a full-width panel just looks like a mistake

const ModuleDef *const mosaic_module_defs[MOD_TYPE_COUNT] = {
#if !defined(PBL_PLATFORM_GABBRO)
    // the Pebble Round 2 has no heart rate sensor, so these read as empty there and their code stays out of its
    // app. HEART_PANELS in core/pkjs/clay/builder/ts/layout/watch.ts keeps the same ones out of the palette
    [MOD_HEALTH_HEARTRATE] = &mod_health_heartrate_def,
    [MOD_HEALTH_HR_GRAPH] = &mod_health_hr_graph_def,
    [MOD_HEALTH_HRV] = &mod_health_hrv_def,
    [MOD_HEALTH_HRV_TREND] = &mod_health_hrv_trend_def,
    [MOD_HEALTH_HEART] = &mod_health_heart_def,
    [MOD_HEALTH_HRV_NIGHT] = &mod_health_hrv_night_def,
    [MOD_HEALTH_HRV_HISTORY] = &mod_health_hrv_history_def,
    [MOD_HEALTH_HRV_STATES] = &mod_health_hrv_states_def,
    [MOD_HEALTH_HRV_DAY] = &mod_health_hrv_day_def,
    [MOD_HEALTH_HRV_TUNING] = &mod_health_hrv_tuning_def,
    [MOD_HEALTH_HR_DAY] = &mod_health_hr_day_def,
#endif
    [MOD_SYSTEM_BATTERY] = &mod_system_battery_def,
    [MOD_SYSTEM_ALARM] = &mod_system_alarm_def,
    [MOD_WEATHER_TEMPERATURE] = &mod_weather_temperature_def,
    [MOD_HEALTH_STEPS] = &mod_health_steps_def,
    [MOD_HEALTH_DISTANCE] = &mod_health_distance_def,
    [MOD_HEALTH_CALORIES] = &mod_health_calories_def,
    [MOD_HEALTH_SLEEP] = &mod_health_sleep_def,
    [MOD_HEALTH_ACTIVITY] = &mod_health_activity_def,
    [MOD_WEATHER_HUMIDITY] = &mod_weather_humidity_def,
    [MOD_WEATHER_WIND] = &mod_weather_wind_def,
    [MOD_WEATHER_SUNRISE] = &mod_weather_sunrise_def,
    [MOD_WEATHER_SUNSET] = &mod_weather_sunset_def,
    [MOD_COMPOSITE_DATETIME] = &mod_composite_datetime_def,
    [MOD_WEATHER_CURRENT] = &mod_weather_current_def,
    [MOD_WEATHER_DAYLIGHT] = &mod_weather_daylight_def,
    [MOD_WEATHER_CONDITIONS] = &mod_weather_conditions_def,
    [MOD_TIME_BEATS] = &mod_time_beats_def,
    [MOD_TIME_DATE] = &mod_time_date_def,
    [MOD_TIME_CLOCK] = &mod_time_clock_def,
    [MOD_TIME_ZONE_1] = &mod_time_zone_1_def,
    [MOD_TIME_ANALOG] = &mod_time_analog_def,
    [MOD_WEATHER_UV] = &mod_weather_uv_def,
    [MOD_WEATHER_HILO] = &mod_weather_hilo_def,
    [MOD_WEATHER_PRECIP] = &mod_weather_precip_def,
    [MOD_WEATHER_FORECAST_HOURLY] = &mod_weather_forecast_hourly_def,
    [MOD_WEATHER_FORECAST_DAILY] = &mod_weather_forecast_daily_def,
    [MOD_WEATHER_NOW] = &mod_weather_now_def,
    [MOD_WEATHER_SOLAR] = &mod_weather_solar_def,
    [MOD_STOCK_QUOTE] = &mod_stock_quote_def,
    [MOD_STOCK_WATCHLIST] = &mod_stock_watchlist_def,
    [MOD_SYSTEM_CONNECTION] = &mod_system_connection_def,
    [MOD_TIME_MOON] = &mod_time_moon_def,
    [MOD_SYSTEM_QUIET] = &mod_system_quiet_def,
    [MOD_WEATHER_FEELS_LIKE] = &mod_weather_feels_like_def,
    [MOD_WEATHER_PRESSURE] = &mod_weather_pressure_def,
    [MOD_WEATHER_DEW_POINT] = &mod_weather_dew_point_def,
    [MOD_HEALTH_STEPS_GRAPH] = &mod_health_steps_graph_def,
    [MOD_CALENDAR_COUNTDOWN] = &mod_calendar_countdown_def,
    [MOD_CALENDAR_AGENDA] = &mod_calendar_agenda_def,
    [MOD_CALENDAR_FREEBUSY] = &mod_calendar_freebusy_def,
    [MOD_TIME_WEEKNUM] = &mod_time_weeknum_def,
    [MOD_TIME_DAYOFYEAR] = &mod_time_dayofyear_def,
    [MOD_TIME_EPOCH] = &mod_time_epoch_def,
    [MOD_TIME_YEAREND] = &mod_time_yearend_def,
    [MOD_TIME_WEEKDAY_DOTS] = &mod_time_weekday_dots_def,
    [MOD_TIME_MOON_COUNTDOWN] = &mod_time_moon_countdown_def,
    [MOD_TIME_MONTH] = &mod_time_month_def,
    [MOD_TIME_JULIAN] = &mod_time_julian_def,
    [MOD_TIME_WEEKSLEFT] = &mod_time_weeksleft_def,
    [MOD_TIME_YEAR_PROGRESS] = &mod_time_year_progress_def,
    [MOD_TIME_DAY_PROGRESS] = &mod_time_day_progress_def,
    [MOD_TIME_HOUR_PROGRESS] = &mod_time_hour_progress_def,
    [MOD_TIME_WEEK_PROGRESS] = &mod_time_week_progress_def,
    [MOD_HEALTH_STEPS_GOAL] = &mod_health_steps_goal_def,
    [MOD_HEALTH_DISTANCE_GOAL] = &mod_health_distance_goal_def,
    [MOD_HEALTH_CALORIES_GOAL] = &mod_health_calories_goal_def,
    [MOD_HEALTH_SLEEP_GOAL] = &mod_health_sleep_goal_def,
    [MOD_HEALTH_ACTIVITY_GOAL] = &mod_health_activity_goal_def,
    [MOD_HEALTH_GOALS] = &mod_health_goals_def,
    [MOD_SYSTEM_STATUS] = &mod_system_status_def,
    [MOD_SYSTEM_PHONE_BATTERY] = &mod_system_phone_battery_def,
    [MOD_SYSTEM_BATTERY_PAIR] = &mod_system_battery_pair_def,
    [MOD_MUSIC_NOW_PLAYING] = &mod_music_now_playing_def,
#if defined(PBL_ROUND)
    // only drawn for a round watch. ROUND_PANELS in core/pkjs/clay/builder/ts/layout/watch.ts keeps it out of
    // the palette anywhere else
    [MOD_TIME_STACKED] = &mod_time_stacked_def,
#endif
    [MOD_TIME_HOUR_BIG] = &mod_time_hour_big_def,
    [MOD_TIME_MIN_BIG] = &mod_time_min_big_def,
    [MOD_TIME_BIGCLOCK] = &mod_time_bigclock_def,
    // every watch number draws through the one Plugin panel, which reads its own record by the id it was placed as
    [MOD_PLUGIN_1] = &mod_plugin_def,
    [MOD_PLUGIN_2] = &mod_plugin_def,
    [MOD_PLUGIN_3] = &mod_plugin_def,
    [MOD_PLUGIN_4] = &mod_plugin_def,
    [MOD_PLUGIN_5] = &mod_plugin_def,
    [MOD_PLUGIN_6] = &mod_plugin_def,
    [MOD_PLUGIN_7] = &mod_plugin_def,
    [MOD_PLUGIN_8] = &mod_plugin_def,
    [MOD_PLUGIN_9] = &mod_plugin_def,
    [MOD_PLUGIN_10] = &mod_plugin_def,
    [MOD_PLUGIN_11] = &mod_plugin_def,
    [MOD_PLUGIN_12] = &mod_plugin_def,
    [MOD_PLUGIN_13] = &mod_plugin_def,
    [MOD_PLUGIN_14] = &mod_plugin_def,
    [MOD_PLUGIN_15] = &mod_plugin_def,
    [MOD_PLUGIN_16] = &mod_plugin_def,
};
