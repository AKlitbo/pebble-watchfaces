/**
 * @file catalog.c
 * @brief The module catalogue, limited to the panels this face carries in its 1x2 and 2x2 cells.
 *
 * A 1x4 or 2x4 needs the full screen width, and this face gives its right half to the reel. It also
 * leaves out gridlock's clocks, since the reel tells the time, and its connection, Quiet Time,
 * Status, calendar, stock, and HRV panels.
 *
 * The ModuleType enum keeps every id gridlock has, including the ones with no case below, so a
 * layout string and a Clay option value mean the same thing on both faces. An id with no case
 * lands on the empty module and draws nothing.
 *
 * @ingroup watchface-sidereel
 */
#include "mosaic/engine/catalog.h"

#include "mosaic/modules/health/health_activity.h"
#include "mosaic/modules/health/health_calories.h"
#include "mosaic/modules/health/health_distance.h"
#include "mosaic/modules/health/health_heartrate.h"
#include "mosaic/modules/health/health_hr_graph.h"
#include "mosaic/modules/health/health_sleep.h"
#include "mosaic/modules/health/health_steps.h"
#include "mosaic/modules/health/health_steps_graph.h"
#include "mosaic/modules/plugin/plugin_panel.h"
#include "mosaic/modules/system/system_alarm.h"
#include "mosaic/modules/system/system_battery.h"
#include "mosaic/modules/system/system_battery_pair.h"
#include "mosaic/modules/system/system_phone_battery.h"
#include "mosaic/modules/time/time_beats.h"
#include "mosaic/modules/time/time_date.h"
#include "mosaic/modules/time/time_dayofyear.h"
#include "mosaic/modules/time/time_epoch.h"
#include "mosaic/modules/time/time_julian.h"
#include "mosaic/modules/time/time_moon.h"
#include "mosaic/modules/time/time_moon_countdown.h"
#include "mosaic/modules/time/time_weekday_dots.h"
#include "mosaic/modules/time/time_weeknum.h"
#include "mosaic/modules/time/time_weeksleft.h"
#include "mosaic/modules/time/time_progress.h"
#include "mosaic/modules/time/time_yearend.h"
#include "mosaic/modules/time/time_zone.h"
#include "mosaic/modules/weather/weather_conditions.h"
#include "mosaic/modules/weather/weather_current.h"
#include "mosaic/modules/weather/weather_daylight.h"
#include "mosaic/modules/weather/weather_dew_point.h"
#include "mosaic/modules/weather/weather_feels_like.h"
#include "mosaic/modules/weather/weather_hilo.h"
#include "mosaic/modules/weather/weather_humidity.h"
#include "mosaic/modules/weather/weather_precip.h"
#include "mosaic/modules/weather/weather_pressure.h"
#include "mosaic/modules/weather/weather_solar.h"
#include "mosaic/modules/weather/weather_sun.h"
#include "mosaic/modules/weather/weather_temperature.h"
#include "mosaic/modules/weather/weather_uv.h"
#include "mosaic/modules/weather/weather_wind.h"

const ModuleDef *const mosaic_module_defs[MOD_TYPE_COUNT] = {
#if !defined(PBL_PLATFORM_GABBRO)
    // the Pebble Round 2 has no heart rate sensor, so these read as empty there and their code stays out of its
    // app. HEART_PANELS in core/settings/layout/watch.ts keeps the same ones out of the palette
    [MOD_HEALTH_HEARTRATE] = &mod_health_heartrate_def,
    [MOD_HEALTH_HR_GRAPH] = &mod_health_hr_graph_def,
#endif
    [MOD_SYSTEM_BATTERY] = &mod_system_battery_def,
    [MOD_SYSTEM_ALARM] = &mod_system_alarm_def,
    [MOD_SYSTEM_PHONE_BATTERY] = &mod_system_phone_battery_def,
    [MOD_SYSTEM_BATTERY_PAIR] = &mod_system_battery_pair_def,

    [MOD_HEALTH_STEPS] = &mod_health_steps_def,
    [MOD_HEALTH_DISTANCE] = &mod_health_distance_def,
    [MOD_HEALTH_CALORIES] = &mod_health_calories_def,
    [MOD_HEALTH_SLEEP] = &mod_health_sleep_def,
    [MOD_HEALTH_ACTIVITY] = &mod_health_activity_def,
    [MOD_HEALTH_STEPS_GRAPH] = &mod_health_steps_graph_def,

    [MOD_TIME_BEATS] = &mod_time_beats_def,
    [MOD_TIME_DATE] = &mod_time_date_def,
    [MOD_TIME_DAYOFYEAR] = &mod_time_dayofyear_def,
    [MOD_TIME_EPOCH] = &mod_time_epoch_def,
    [MOD_TIME_JULIAN] = &mod_time_julian_def,
    [MOD_TIME_MOON] = &mod_time_moon_def,
    [MOD_TIME_MOON_COUNTDOWN] = &mod_time_moon_countdown_def,
    [MOD_TIME_WEEKDAY_DOTS] = &mod_time_weekday_dots_def,
    [MOD_TIME_WEEKNUM] = &mod_time_weeknum_def,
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
    [MOD_TIME_YEAREND] = &mod_time_yearend_def,
    [MOD_TIME_ZONE_1] = &mod_time_zone_1_def,

    [MOD_WEATHER_CURRENT] = &mod_weather_current_def,
    [MOD_WEATHER_CONDITIONS] = &mod_weather_conditions_def,
    [MOD_WEATHER_DAYLIGHT] = &mod_weather_daylight_def,
    [MOD_WEATHER_TEMPERATURE] = &mod_weather_temperature_def,
    [MOD_WEATHER_FEELS_LIKE] = &mod_weather_feels_like_def,
    [MOD_WEATHER_HUMIDITY] = &mod_weather_humidity_def,
    [MOD_WEATHER_WIND] = &mod_weather_wind_def,
    [MOD_WEATHER_UV] = &mod_weather_uv_def,
    [MOD_WEATHER_HILO] = &mod_weather_hilo_def,
    [MOD_WEATHER_PRECIP] = &mod_weather_precip_def,
    [MOD_WEATHER_PRESSURE] = &mod_weather_pressure_def,
    [MOD_WEATHER_DEW_POINT] = &mod_weather_dew_point_def,
    [MOD_WEATHER_SUNRISE] = &mod_weather_sunrise_def,
    [MOD_WEATHER_SUNSET] = &mod_weather_sunset_def,
    [MOD_WEATHER_SOLAR] = &mod_weather_solar_def,

    // every watch number draws through the one Plugin panel, in a 1x2 or a 2x2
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

    // everything else is a panel this face leaves out. the id stays valid and simply draws nothing
};
