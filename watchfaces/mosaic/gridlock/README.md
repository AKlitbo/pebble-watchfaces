# Gridlock

**Pebble Time 2**

<img src="../../../.github/images/gridlock/layout_everyday.png" width="100" title="Everyday"> <img src="../../../.github/images/gridlock/layout_heart.png" width="100" title="Heart"> <img src="../../../.github/images/gridlock/layout_weather-hourly.png" width="100" title="Weather"> <img src="../../../.github/images/gridlock/layout_now-playing.png" width="100" title="Now playing"> <img src="../../../.github/images/gridlock/layout_agenda.png" width="100" title="Agenda"> <img src="../../../.github/images/gridlock/layout_goals.png" width="100" title="Goals"> <img src="../../../.github/images/gridlock/layout_stocks.png" width="100" title="Stocks"> <img src="../../../.github/images/gridlock/layout_terminal.png" width="100" title="Terminal">

**Pebble Round 2**

<img src="../../../.github/images/gridlock/layout_everyday_gabbro.png" width="100" title="Everyday"> <img src="../../../.github/images/gridlock/layout_stacked_gabbro.png" width="100" title="Stacked Clock"> <img src="../../../.github/images/gridlock/layout_weather-hourly_gabbro.png" width="100" title="Weather"> <img src="../../../.github/images/gridlock/layout_now-playing_gabbro.png" width="100" title="Now playing"> <img src="../../../.github/images/gridlock/layout_agenda_gabbro.png" width="100" title="Agenda"> <img src="../../../.github/images/gridlock/layout_goals_gabbro.png" width="100" title="Goals"> <img src="../../../.github/images/gridlock/layout_stocks_gabbro.png" width="100" title="Stocks"> <img src="../../../.github/images/gridlock/layout_terminal_gabbro.png" width="100" title="Terminal">

A grid watchface for the Pebble Time 2 and the Pebble Round 2 that you fill with the panels you want. It's one of the Mosaic faces, which share their panels with [Sidereel](../sidereel/).

## Features

- A grid four cells wide and five tall, filled by dragging panels in four sizes onto it on the settings page.
- Up to five layouts, with a Night layout and a Quiet Time layout that can take over on their own.
- Clocks in many styles, including nine analog dials, a stacked clock on the Round 2, big digits, .beats, and a second time zone.
- The date, a month grid, and progress through the hour, day, week, and year.
- The weather now, hourly and four-day forecasts, and the sun and the moon.
- Heart rate, HRV, steps, distance, calories, sleep, and active minutes, with goals and a buzz when you reach one.
- Your next events, with reminders before they start.
- A single stock, or a watchlist of up to four.
- The song your phone is playing, with its album art.
- The watch's battery and the phone's, the connection, Quiet Time, and your next alarm.
- Four themes, eight header fonts, and square or rounded panels.

## Installation

Gridlock comes as a watchface (`gridlock-face-<version>.pbw`), which is the one on the appstore, and a watchapp (`gridlock-app-<version>.pbw`) that lives in the launcher. They share a UUID, so only one can be on the watch at a time. Both run on the Pebble Time 2 (Emery) and the Pebble Round 2 (Gabbro), with watch firmware 4.44.3 or later.

1. **Install Gridlock.** Get it from the Pebble app store, or download the file you want from [Releases](https://github.com/AKlitbo/pebble-watchfaces/releases) and open it with the Pebble app on your phone.
2. **Turn Plugins On** for the calendar, stock, Phone Battery, Battery Battery, and Now Playing panels, or for the weather from a plugin. In the Pebble app, go to Settings, Plugins, and turn on Plugins / permissions preview. Everything else works with plugins off.
3. **Build Your Layout.** Open Gridlock's settings in the Pebble app, pick a starter layout or drag panels onto the watch, and save.
4. **Fill In What Your Panels Need.** A calendar panel needs a calendar plugin, and a stock panel needs a stock plugin with your tickers in it. The weather works with nothing filled in.

## Configuration

Open Gridlock's settings in the Pebble app.

### Layout

| Setting | What It Does |
| :-- | :-- |
| Layouts | Up to five, each with a name and a theme. Tap one to edit it, and the dots on it rename, copy, or remove it. |
| Day Layout, Night Layout, and Quiet Time Layout | Which one the watch shows when. Night and Quiet Time start on None. |
| Theme | The theme of the layout you are editing, one of four, as [Themes](#themes) covers. Mono (White on Black) by default. |
| The Layout Editor | Drag panels onto the watch, or start from one of the starter layouts. Undo, Import / Export, and Clear sit over the watch. |
| Swap Day & Night Layouts | Never, the default, At Sunset & Sunrise, or At Custom Times. |
| Night Starts and Night Ends | The custom times, 21:00 and 07:00 by default. At Sunset & Sunrise uses them too until the weather brings the sun times. |

**Panels That Need a Plugin.** A warning under the watch names any placed panel whose plugin is turned off or missing, and says what to do in the Pebble app.

**Pebble Time 2**

<img src="../../../.github/images/gridlock/day-night.gif" width="100" title="The Night layout taking over at 22:00"> <img src="../../../.github/images/gridlock/layout_quiet-time.png" width="100" title="A Quiet Time layout">

**Pebble Round 2**

<img src="../../../.github/images/gridlock/day-night_gabbro.gif" width="100" title="The Night layout taking over at 22:00"> <img src="../../../.github/images/gridlock/layout_quiet-time_gabbro.png" width="100" title="A Quiet Time layout">

### Appearance

| Setting | What It Does |
| :-- | :-- |
| Edit Panel Colours & Headers | Sets each panel's colours for the Custom theme, and turns its header and border on or off in every theme. |
| Header Font | From eight. Share Tech Mono by default. |
| Panel Style | Square, the default, or Rounded. The Round 2's panels follow its curve, so it hides this. |
| Analog Clock Style | The Analog Clock's dial, from nine. Classic (Round) by default. The Round 2 has one dial of its own, so it hides this. |

### Clock

| Setting | What It Does |
| :-- | :-- |
| Time Format | System Default, the default, 12-hour, or 24-hour. |
| Date Format | Such as THU JUN 18, the default, or 2026-06-18. |
| Week Starts On | Sunday, the default, or Monday. |
| Alternate Time Zone | The time on the Time Zone 1 panel. Search a city, or type UTC or an offset like UTC+05:30. |
| Hourly Vibration | A Short, Long, or Double buzz on the hour, except during Quiet Time. None by default. |

### Weather

| Setting | What It Does |
| :-- | :-- |
| Data Source | Open-Meteo or Pebble App: Preferred Source, as [Weather Sources](#weather-sources) covers. It shows only while a weather plugin is on offer, and then the plugin is the default on a new install. |
| Temperature Unit | Celsius, the default, or Fahrenheit. |
| Wind Speed Unit | km/h, the default, mph, knots, or m/s. |
| Wind Direction | An arrow pointing where the wind comes from, the default, an arrow pointing where it is going, or the compass letters, such as NW. |

### Weather Location

| Setting | What It Does |
| :-- | :-- |
| Use Phone GPS | The phone looks up where you are for the weather. On by default. |
| Fall Back to Manual Location | Uses the Manual Location when GPS cannot find you. On by default. |
| Manual Location | The city for the weather when GPS is off or cannot find you. |

### Calendar

| Setting | What It Does |
| :-- | :-- |
| Event Reminders | Buzzes before a timed event while a calendar panel is placed, at 15 minutes, 5 minutes, and the start, at 5 minutes and the start, or at the start only. None by default, and quiet during Quiet Time. |
| 15-Minute Reminder, 5-Minute Reminder, and Start Reminder | The buzz for each reminder. Short, Double, and Long by default. |

### Health

| Setting | What It Does |
| :-- | :-- |
| Step Goal | 5,000 to 25,000 steps, 10,000 by default. |
| Steps Panel Shows | Steps, the default, or the distance walked in miles or kilometres. |
| Distance Goal | 2 to 20 km, 5 km by default. |
| Distance Unit | Kilometres, the default, or miles. |
| Calorie Goal | 500 to 3,000 kcal, 2,000 by default. |
| Activity Goal | 15 to 120 active minutes, 30 by default. |
| Sleep Goal | 6 to 10 hours, 8 by default. |
| Heart Rate Limit | The top of the 2×2 Heart Rate panel's bar, 120 to 200 bpm. 180 by default. |
| HRV Readings | Which readings the HRV panels count: Not While Walking, the default, Only When Still, or Any Time. Readings taken while walking run high. |
| Still Up To | How much your wrist can move for a reading to count as still, 30 to 200. 60 by default. |
| Walking From | How many steps during a reading make it a walk, 5 to 30. 10 by default. |
| Skip at Start | How many gaps between heartbeats each reading drops while the sensor settles, 3 to 20. 10 by default. |
| Goal Met Vibration | Buzzes the first time each day you reach a step, distance, calorie, or activity goal. Short, Long, Double, one of five fanfares, or Custom. None by default. |
| Custom Vibration Pattern | Your own buzz, as on and off times in milliseconds separated by commas, starting with a buzz. |

The HRV Tuning panel shows each reading's movement, steps, and skip count, to help set the last three HRV rows.

### Bluetooth

| Setting | What It Does |
| :-- | :-- |
| Vibrate on Connect and Vibrate on Disconnect | A Short, Long, or Double buzz when the phone reconnects or drops. None by default. |

**Plugins This Face Supports.** A panel at the foot of the page lists the plugins tested with Gridlock and marks the ones on your phone.

## Permissions

The Pebble app holds Gridlock to these while plugins are turned on.

- **Location:** for Use Phone GPS and for a weather plugin. Without it, a plugin's weather reads No Permission. Gridlock's own sources work without it while GPS is off and a Manual Location is set.
- **Internet for `open-meteo.com`:** the weather, and the searches on the settings page.
- **Calendar:** for the calendar panels.
- **Read Music:** for the Now Playing panels. The Pebble app shows it as "See what music is playing".

The Phone Battery panels and the stock plugins need no permission.

## Panels

Sizes are rows by columns. `1×2` and `2×2` are half the screen wide, and `1×4` and `2×4` span it. Panels marked \* only work with a Pebble app plugin, as [Calendar](#calendar-1), [Stocks](#stocks), and [Phone Battery and Now Playing](#phone-battery-and-now-playing) cover.

> [!WARNING]
> Outside the panels marked \*, Gridlock does not need plugins today. If the Pebble app ever makes them the default, the face's own weather may go, and the weather panels would need a plugin as well.

### Starter Layouts

The settings page offers these to start from, shown here in the Vibrant theme. Change any panel and the layout is yours.

**Pebble Time 2**

<img src="../../../.github/images/gridlock/preset_default.png" width="105" title="Default"> <img src="../../../.github/images/gridlock/preset_activity.png" width="105" title="Activity"> <img src="../../../.github/images/gridlock/preset_weather.png" width="105" title="Weather"> <img src="../../../.github/images/gridlock/preset_data.png" width="105" title="Data"> <img src="../../../.github/images/gridlock/preset_sleep.png" width="105" title="Sleep"> <img src="../../../.github/images/gridlock/preset_creator.png" width="105" title="Creator">

**Pebble Round 2**

<img src="../../../.github/images/gridlock/preset_default_gabbro.png" width="105" title="Default"> <img src="../../../.github/images/gridlock/preset_activity_gabbro.png" width="105" title="Activity"> <img src="../../../.github/images/gridlock/preset_weather_gabbro.png" width="105" title="Weather"> <img src="../../../.github/images/gridlock/preset_data_gabbro.png" width="105" title="Data"> <img src="../../../.github/images/gridlock/preset_sleep_gabbro.png" width="105" title="Sleep"> <img src="../../../.github/images/gridlock/preset_creator_gabbro.png" width="105" title="Creator">

### Example Layouts

A few more layouts built from the panels below.

**Pebble Time 2**

<img src="../../../.github/images/gridlock/layout_calendar.png" width="100" title="Calendar"> <img src="../../../.github/images/gridlock/layout_commute.png" width="100" title="Commute"> <img src="../../../.github/images/gridlock/layout_forecast.png" width="100" title="Forecast"> <img src="../../../.github/images/gridlock/layout_month.png" width="100" title="Month"> <img src="../../../.github/images/gridlock/layout_two-clocks.png" width="100" title="Two clocks"> <img src="../../../.github/images/gridlock/layout_outdoors.png" width="100" title="Outdoors"> <img src="../../../.github/images/gridlock/layout_time-units.png" width="100" title="Time units"><br><img src="../../../.github/images/gridlock/layout_sun-moon.png" width="100" title="Sun and moon"> <img src="../../../.github/images/gridlock/layout_bpm-today.png" width="100" title="BPM today"> <img src="../../../.github/images/gridlock/layout_dense.png" width="100" title="Dense"> <img src="../../../.github/images/gridlock/layout_progress.png" width="100" title="Progress"> <img src="../../../.github/images/gridlock/layout_analog.png" width="100" title="Analog"> <img src="../../../.github/images/gridlock/layout_big-clock.png" width="100" title="Big clock"> <img src="../../../.github/images/gridlock/layout_mixed-rounded.png" width="100" title="Mixed, rounded"> <img src="../../../.github/images/gridlock/layout_minimal.png" width="100" title="Minimal">

**Pebble Round 2**

<img src="../../../.github/images/gridlock/layout_calendar_gabbro.png" width="100" title="Calendar"> <img src="../../../.github/images/gridlock/layout_commute_gabbro.png" width="100" title="Commute"> <img src="../../../.github/images/gridlock/layout_forecast_gabbro.png" width="100" title="Forecast"> <img src="../../../.github/images/gridlock/layout_month_gabbro.png" width="100" title="Month"> <img src="../../../.github/images/gridlock/layout_two-clocks_gabbro.png" width="100" title="Two clocks"> <img src="../../../.github/images/gridlock/layout_outdoors_gabbro.png" width="100" title="Outdoors"> <img src="../../../.github/images/gridlock/layout_time-units_gabbro.png" width="100" title="Time units"><br><img src="../../../.github/images/gridlock/layout_sun-moon_gabbro.png" width="100" title="Sun and moon"> <img src="../../../.github/images/gridlock/layout_dense_gabbro.png" width="100" title="Dense"> <img src="../../../.github/images/gridlock/layout_progress_gabbro.png" width="100" title="Progress"> <img src="../../../.github/images/gridlock/layout_analog_gabbro.png" width="100" title="Analog"> <img src="../../../.github/images/gridlock/layout_big-clock_gabbro.png" width="100" title="Big clock"> <img src="../../../.github/images/gridlock/layout_mixed-rounded_gabbro.png" width="100" title="Mixed"> <img src="../../../.github/images/gridlock/layout_minimal_gabbro.png" width="100" title="Minimal">

### 1×2

| | | | | | | |
|:--:|:--:|:--:|:--:|:--:|:--:|:--:|
| **Time (1×2)**<br>![](resources/thumbnails/time-1x2.png) | **Date**<br>![](resources/thumbnails/date-1x2.png) | **Time Zone 1**<br>![](resources/thumbnails/tz1-1x2.png) | **Week Number**<br>![](resources/thumbnails/weeknum-1x2.png) | **Weeks Left**<br>![](resources/thumbnails/weeksleft-1x2.png) | **Day of Year**<br>![](resources/thumbnails/dayofyear-1x2.png) | **Days Left**<br>![](resources/thumbnails/daysleft-1x2.png) |
| **Weekday Dots**<br>![](resources/thumbnails/weekday-dots-1x2.png) | **Julian Date**<br>![](resources/thumbnails/julian-1x2.png) | **Epoch Clock**<br>![](resources/thumbnails/epoch-1x2.png) | **Beats**<br>![](resources/thumbnails/beats-1x2.png) | **Weather**<br>![](resources/thumbnails/weather-1x2.png) | **Temperature**<br>![](resources/thumbnails/temp-1x2.png) | **Feels Like**<br>![](resources/thumbnails/feels-1x2.png) |
| **Hi/Low**<br>![](resources/thumbnails/hilo-1x2.png) | **Humidity**<br>![](resources/thumbnails/humidity-1x2.png) | **Wind Speed**<br>![](resources/thumbnails/wind-1x2.png) | **Precipitation**<br>![](resources/thumbnails/precip-1x2.png) | **UV**<br>![](resources/thumbnails/uv-1x2.png) | **Pressure**<br>![](resources/thumbnails/pressure-1x2.png) | **Dew Point**<br>![](resources/thumbnails/dew-1x2.png) |
| **Sunrise**<br>![](resources/thumbnails/sunrise-1x2.png) | **Sunset**<br>![](resources/thumbnails/sunset-1x2.png) | **Sun**<br>![](resources/thumbnails/sun-1x2.png) | **Moon**<br>![](resources/thumbnails/moon-1x2.png) | **Next Moon**<br>![](resources/thumbnails/next-moon-1x2.png) | **Heart Rate**<br>![](resources/thumbnails/heartrate-1x2.png) | **Steps**<br>![](resources/thumbnails/steps-1x2.png) |
| **Distance**<br>![](resources/thumbnails/distance-1x2.png) | **Calories**<br>![](resources/thumbnails/calories-1x2.png) | **Sleep**<br>![](resources/thumbnails/sleep-1x2.png) | **Activity**<br>![](resources/thumbnails/activity-1x2.png) | **Battery**<br>![](resources/thumbnails/battery-1x2.png) | **Connection**<br>![](resources/thumbnails/connection-1x2.png) | **Quiet Time**<br>![](resources/thumbnails/quiet-1x2.png) |
| **Status**<br>![](resources/thumbnails/status-1x2.png) | **Next Alarm**<br>![](resources/thumbnails/alarm-1x2.png) | **Year Progress**<br>![](resources/thumbnails/year-progress-1x2.png) | **Day Progress**<br>![](resources/thumbnails/day-progress-1x2.png) | **Hour Progress**<br>![](resources/thumbnails/hour-progress-1x2.png) | **Week Progress**<br>![](resources/thumbnails/week-progress-1x2.png) | **Step Goal**<br>![](resources/thumbnails/step-goal-1x2.png) |
| **Distance Goal**<br>![](resources/thumbnails/distance-goal-1x2.png) | **Calorie Goal**<br>![](resources/thumbnails/calorie-goal-1x2.png) | **Sleep Goal**<br>![](resources/thumbnails/sleep-goal-1x2.png) | **Activity Goal**<br>![](resources/thumbnails/activity-goal-1x2.png) | **HRV**<br>![](resources/thumbnails/hrv-1x2.png) | **HRV Trend**<br>![](resources/thumbnails/hrv-trend-1x2.png) | **Night HRV**<br>![](resources/thumbnails/hrv-night-1x2.png) |
| **Phone Battery** \*<br>![](resources/thumbnails/phone-battery-1x2.png) | **Battery Battery** \*<br>![](resources/thumbnails/battery-battery-1x2.png) | | | | | |

### 2×2

| | | | | | | |
|:--:|:--:|:--:|:--:|:--:|:--:|:--:|
| **Digital Clock**<br>![](resources/thumbnails/datetime-2x2.png) | **Big Hour**<br>![](resources/thumbnails/big-hour-2x2.png) | **Big Minutes**<br>![](resources/thumbnails/big-min-2x2.png) | **Analog Clock**<br>![](resources/thumbnails/analog-2x2.png) | **Beats**<br>![](resources/thumbnails/beats-2x2.png) | **Weather**<br>![](resources/thumbnails/weather-2x2.png) | **Conditions**<br>![](resources/thumbnails/conditions-2x2.png) |
| **UV**<br>![](resources/thumbnails/uv-2x2.png) | **Daylight**<br>![](resources/thumbnails/daylight-2x2.png) | **Sun**<br>![](resources/thumbnails/sun-2x2.png) | **Moon**<br>![](resources/thumbnails/moon-2x2.png) | **Heart Rate**<br>![](resources/thumbnails/heartrate-2x2.png) | **HR Graph**<br>![](resources/thumbnails/hrgraph-2x2.png) | **Steps**<br>![](resources/thumbnails/steps-2x2.png) |
| **Steps Graph**<br>![](resources/thumbnails/stepsgraph-2x2.png) | **Distance**<br>![](resources/thumbnails/distance-2x2.png) | **Calories**<br>![](resources/thumbnails/calories-2x2.png) | **Sleep**<br>![](resources/thumbnails/sleep-2x2.png) | **Activity**<br>![](resources/thumbnails/activity-2x2.png) | **Next Event** \*<br>![](resources/thumbnails/next-event-2x2.png) | **Timeline** \*<br>![](resources/thumbnails/timeline-2x2.png) |
| **Stock** \*<br>![](resources/thumbnails/stock-2x2.png) | **Battery**<br>![](resources/thumbnails/battery-2x2.png) | **Next Alarm**<br>![](resources/thumbnails/alarm-2x2.png) | **Year Progress**<br>![](resources/thumbnails/year-progress-2x2.png) | **Day Progress**<br>![](resources/thumbnails/day-progress-2x2.png) | **Hour Progress**<br>![](resources/thumbnails/hour-progress-2x2.png) | **Week Progress**<br>![](resources/thumbnails/week-progress-2x2.png) |
| **Heart**<br>![](resources/thumbnails/heart-2x2.png) | **HRV History**<br>![](resources/thumbnails/hrv-history-2x2.png) | **Still vs Walking**<br>![](resources/thumbnails/hrv-states-2x2.png) | **Phone Battery** \*<br>![](resources/thumbnails/phone-battery-2x2.png) | | | |

### 1×4

| | | |
|:--:|:--:|:--:|
| **Digital Clock**<br>![](resources/thumbnails/clock-1x4.png) | **Forecast (Hourly)**<br>![](resources/thumbnails/forecast-hourly-1x4.png) | **Forecast (4-Day)**<br>![](resources/thumbnails/forecast-daily-1x4.png) |
| **Next Event** \*<br>![](resources/thumbnails/next-event-1x4.png) | **Timeline** \*<br>![](resources/thumbnails/timeline-1x4.png) | **Year Progress**<br>![](resources/thumbnails/year-progress-1x4.png) |
| **Day Progress**<br>![](resources/thumbnails/day-progress-1x4.png) | **Hour Progress**<br>![](resources/thumbnails/hour-progress-1x4.png) | **Week Progress**<br>![](resources/thumbnails/week-progress-1x4.png) |
| **Step Goal**<br>![](resources/thumbnails/step-goal-1x4.png) | **Distance Goal**<br>![](resources/thumbnails/distance-goal-1x4.png) | **Calorie Goal**<br>![](resources/thumbnails/calorie-goal-1x4.png) |
| **Sleep Goal**<br>![](resources/thumbnails/sleep-goal-1x4.png) | **Activity Goal**<br>![](resources/thumbnails/activity-goal-1x4.png) | **HRV Today**<br>![](resources/thumbnails/hrv-day-1x4.png) |
| **BPM Today**<br>![](resources/thumbnails/bpm-day-1x4.png) | **Now Playing** \*<br>![](resources/thumbnails/now-playing-1x4.png) | |

### 2×4

| | | |
|:--:|:--:|:--:|
| **Big Time**<br>![](resources/thumbnails/big-time-2x4.png) | **Forecast (Hourly)**<br>![](resources/thumbnails/forecast-hourly-2x4.png) | **Forecast (4-Day)**<br>![](resources/thumbnails/forecast-daily-2x4.png) |
| **Agenda** \*<br>![](resources/thumbnails/agenda-2x4.png) | **Timeline** \*<br>![](resources/thumbnails/timeline-2x4.png) | **Watchlist** \*<br>![](resources/thumbnails/watchlist-2x4.png) |
| **Month Grid**<br>![](resources/thumbnails/month-2x4.png) | **HRV Today**<br>![](resources/thumbnails/hrv-day-2x4.png) | **BPM Today**<br>![](resources/thumbnails/bpm-day-2x4.png) |
| **HRV Tuning**<br>![](resources/thumbnails/hrv-tuning-2x4.png) | **Now Playing** \*<br>![](resources/thumbnails/now-playing-2x4.png) | |

## Themes

Mono (White on Black) is the classic look, and Mono (Black on White) flips it. Vibrant colours each panel by what it shows. Custom uses the colours you set under Edit Panel Colours & Headers.

| Themes | Header Fonts | Panel Styles | Analog Dials |
| :-: | :-: | :-: | :-: |
| <img src="../../../.github/images/gridlock/themes.gif" width="100" title="The four themes"><br><img src="../../../.github/images/gridlock/themes_gabbro.gif" width="100" title="The four themes"> | <img src="../../../.github/images/gridlock/header-fonts.gif" width="100" title="The eight header fonts"><br><img src="../../../.github/images/gridlock/header-fonts_gabbro.gif" width="100" title="The eight header fonts"> | <img src="../../../.github/images/gridlock/borders.gif" width="100" title="Square, rounded, headers off, borders off, and bare"><br><img src="../../../.github/images/gridlock/borders_gabbro.gif" width="100" title="Square, headers off, borders off, and bare"> | <img src="../../../.github/images/gridlock/dials.gif" width="100" title="The nine analog dials"> |

## Weather Sources

- **Pebble App: Preferred Source:** the weather plugin you prefer in the Pebble app, such as its own Weather or Weather Enhanced. It needs plugins turned on.
- **Open-Meteo:** free, with no account or key.

For OpenWeatherMap or WeatherAPI.com, install the Weather Enhanced plugin, enter your key in its settings, and pick Pebble App: Preferred Source. The Plugins This Face Supports panel on the settings page links it.

**From a Plugin.** The weather and forecasts follow the Pebble app's first weather location and its units, so Gridlock hides its own unit and location settings. The Pressure and Dew Point panels need a plugin that sends them, such as Weather Enhanced.

**From Open-Meteo.** With Use Phone GPS on, the weather is for where the phone is, and otherwise for the Manual Location.

**When It Refreshes.** Every 30 minutes, and straight away after you save a weather setting. The watch keeps the last good reading while a fetch fails.

## Calendar

The Next Event, Agenda, and Timeline panels read from a calendar plugin in the Pebble app, so they need plugins turned on.

- **Pebble's Calendar** reads the calendars on your phone, the ones switched on in the Pebble app's calendar settings.
- **Calendar Enhanced + iCal** adds up to two iCal links to them. The Plugins This Face Supports panel on the settings page links it.

## Stocks

The Stock and Watchlist panels read from a stock plugin in the Pebble app, so they need plugins turned on. Your tickers live in the plugin's own settings. Stock shows the first one, and Watchlist the first four.

- **Stocks + Crypto** can use your own Finnhub, Twelve Data, or Alpha Vantage key. The Plugins This Face Supports panel on the settings page links it.
- **Pebble's Stocks** needs no key.

A ticker the plugin cannot fetch shows why, such as RATE LIMIT.

## Phone Battery and Now Playing

Phone Battery and Battery Battery read your phone's battery from the Pebble app's Phone plugin, so they need plugins turned on. With plugins off, Phone Battery reads PLUGINS OFF and Battery Battery's phone half reads OFF. Both show two dashes while your phone is away.

Now Playing shows the song your phone is playing, with its title, artist, and album art, and the 2×4 adds whether it's paused. It reads the Pebble app's music plugin, which is built in on Android, so it needs plugins turned on too.

## Known Limitations

**Pebble Round 2**

- It has no heart rate sensor, so it leaves out the Heart Rate, HR Graph, BPM Today, and HRV panels, and their settings.
- It has only run in an emulator so far, since my own Round 2 has not arrived. Please [open an issue](https://github.com/AKlitbo/pebble-watchfaces/issues) if anything looks off on yours.

**Weather**

- With the plugin picked and plugins turned off in the Pebble app, the weather reads No Plugin until they are back on.

**Calendar**

- The watch holds the next six events, from today through the next six days. Titles are cut to 24 characters and places to 16.
- With plugins turned off in the Pebble app, the calendar panels keep the events they have until plugins are back on.

**Stocks**

- With plugins turned off in the Pebble app, the first slot reads NO PLUGIN until they are back on.

**Phone Battery and Now Playing**

- On an iPhone, the phone's battery moves in steps of 5 percent, and Now Playing has no music plugin and no album art yet.
- The watch fonts carry plain Latin letters only, so a title or artist in another script, such as Japanese, comes through blank.

## Credits

- **Typography:** [Teko](https://fonts.google.com/specimen/Teko) and [Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono) for the clock and values, with [LECO 2014](https://www.1001fonts.com/leco-2014-font.html), [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P), [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans), [Aldrich](https://fonts.google.com/specimen/Aldrich), [Kode Mono](https://fonts.google.com/specimen/Kode+Mono), [Electrolize](https://fonts.google.com/specimen/Electrolize), and [Quantico](https://fonts.google.com/specimen/Quantico) as header options.
- **Glyphs:** Heart, step, distance, thermometer, UV, fire, snooze, late, clock, globe, calendar, alarm, volume, and watch and phone charging icons from [UXWing](https://uxwing.com).
- **Weather Icons:** [Erik Flowers](https://github.com/erikflowers/weather-icons), for the weather and the moon phases.
- **Bluetooth Icons:** Bluetooth on and slash icons from [SVG Repo](https://www.svgrepo.com).
- **Weather Data:** [Open-Meteo](https://open-meteo.com), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Built With:** [Pebble SDK](https://developer.repebble.com) and [Clay](https://github.com/pebble-dev/clay).

The licences these come under are in [NOTICES](../../../NOTICES.md).

## Changelog

Each release is in [CHANGELOG.md](CHANGELOG.md).
