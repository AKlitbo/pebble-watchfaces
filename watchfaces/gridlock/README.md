# Gridlock

**Pebble Time 2**

<img src="../../.github/images/gridlock/layout_everyday.png" width="100" alt="Everyday" title="Everyday"> <img src="../../.github/images/gridlock/layout_heart.png" width="100" alt="Heart" title="Heart"> <img src="../../.github/images/gridlock/layout_weather-hourly.png" width="100" alt="Weather" title="Weather"> <img src="../../.github/images/gridlock/layout_now-playing.png" width="100" alt="Now playing" title="Now playing"> <img src="../../.github/images/gridlock/layout_agenda.png" width="100" alt="Agenda" title="Agenda"> <img src="../../.github/images/gridlock/layout_goals.png" width="100" alt="Goals" title="Goals"> <img src="../../.github/images/gridlock/layout_stocks.png" width="100" alt="Stocks" title="Stocks"> <img src="../../.github/images/gridlock/layout_terminal.png" width="100" alt="Terminal" title="Terminal">

**Pebble Round 2**

<img src="../../.github/images/gridlock/layout_everyday_gabbro.png" width="100" alt="Everyday" title="Everyday"> <img src="../../.github/images/gridlock/layout_stacked_gabbro.png" width="100" alt="Stacked Clock" title="Stacked Clock"> <img src="../../.github/images/gridlock/layout_weather-hourly_gabbro.png" width="100" alt="Weather" title="Weather"> <img src="../../.github/images/gridlock/layout_now-playing_gabbro.png" width="100" alt="Now playing" title="Now playing"> <img src="../../.github/images/gridlock/layout_agenda_gabbro.png" width="100" alt="Agenda" title="Agenda"> <img src="../../.github/images/gridlock/layout_goals_gabbro.png" width="100" alt="Goals" title="Goals"> <img src="../../.github/images/gridlock/layout_stocks_gabbro.png" width="100" alt="Stocks" title="Stocks"> <img src="../../.github/images/gridlock/layout_terminal_gabbro.png" width="100" alt="Terminal" title="Terminal">

A customizable grid watchface for the Pebble Time 2 and Pebble Round 2 that you fill with the panels you want. It shares its panel library with [Sidereel](../sidereel/).

## Features

- **Panel Grid:** Drag panels in four sizes onto a grid four cells wide and five tall in the watch preview in settings.
- **Multiple Layouts:** Save up to 5 layouts, with automatic switching for Night and Quiet Time.
- **Clocks and Calendars:** Multiple clock styles (including 9 analog dials on Pebble Time 2, a stacked clock on Pebble Round 2, big digits, .beats, and a second time zone), plus date, month grid, and hour, day, week, and year progress panels.
- **Weather and Sky:** Current conditions, hourly and 4-day forecasts, sunrise, sunset, daylight, and moon phases.
- **Health and HRV:** Heart rate, HRV, steps, distance, calories, sleep, and active minutes, with daily goals and goal-met vibrations. *(Heart rate and HRV panels are Pebble Time 2 only.)*
- **Calendar and Stocks:** Upcoming events with vibration reminders, plus a single stock tile or a 4-ticker watchlist.
- **Plugin Panels:** Build custom panels from any plugin on your phone or your Pebble app complications, in any size, with gauges and goals, and share them with others.
- **Media and System:** Now Playing with album art, watch battery, phone battery, connection status, Quiet Time, and next alarm.
- **Custom Styling:** 3 themes, your own colours for each panel, header or border toggles, 8 header fonts, and square or rounded corners.

## Installation

Gridlock ships as a **watchface** (`gridlock-face-<version>.pbw`, also on the Pebble app store) and a **watchapp** (`gridlock-app-<version>.pbw`, which lives in the watch launcher). Because they share an app ID, you can install only one at a time. Requires **Pebble Time 2 (Emery)** or **Pebble Round 2 (Gabbro)** on firmware **4.44.3** or later.

1. **Install Gridlock.** Get it from the Pebble app store, or download your preferred `.pbw` from [Releases](https://github.com/AKlitbo/pebble-watchfaces/releases) and open it with the Pebble app.
2. **Check Plugins (If Needed).** Calendar, Stock, Phone Battery, Watch & Phone Battery, Now Playing, plugin weather, and custom plugin panels use Pebble app plugins (Pebble app 2.0.0 or later). Built-in plugins cover everything except stocks and crypto, and the built-in music plugin is Android-only. If a panel stays empty, check that its plugin is enabled in the Pebble app's **Apps** list and that Gridlock has permission to use it. Everything else works without plugins.
3. **Build Your Layout.** Open Gridlock's settings in the Pebble app, then pick a starter preset or drag panels onto the watch. Changes sync to the watch live as you make them.
4. **Set Up Data Sources.** Calendar and Stock panels read from your Pebble app plugins. Weather works right away with Open-Meteo or with a weather plugin.

## Configuration

Open Gridlock's settings in the Pebble app. **Build** opens first, and the bar along the bottom opens **Plugins**, **Look**, and **Settings**. Undo and Redo sit in the top bar.

### Build

| Setting | What It Does |
| :-- | :-- |
| Watch | Tap a panel under **Add Panels** to drop it in the first free slot, drag it where you want it, or tap an open slot for the panels that fit there, including a new plugin panel. Tap a placed panel to swap, resize, recolour, or remove it. **Clear All** takes every panel off the open layout. |
| Layouts | Tap the layout pill in the top bar to switch between your 5 layouts, rename the open one, replace it with a starter, or clear, import, or export it. |
| Use For | Assigns the open layout to Day, Night, or Quiet Time. The watch always has a Day layout. Night and Quiet Time stay off until assigned. |
| Swap Day & Night Layouts | Choose when the watch switches between Day and Night layouts: Never (default), At Sunset & Sunrise, or At Custom Times. |
| Night Starts and Night Ends | Custom switch times (defaults: 21:00 and 07:00). At Sunset & Sunrise also uses them as a fallback until weather data provides sun times. |

**Plugin Notes:** In **Settings**, the Calendar, Stocks, and Phone sections show which plugin each feature reads from and flag when one is disabled or missing. The **Plugins** tab does the same for custom plugin panels.

**Pebble Time 2**

<img src="../../.github/images/gridlock/day-night.gif" width="100" alt="Night layout taking over at 22:00" title="The Night layout taking over at 22:00"> <img src="../../.github/images/gridlock/layout_quiet-time.png" width="100" alt="Quiet Time layout" title="A Quiet Time layout">

**Pebble Round 2**

<img src="../../.github/images/gridlock/day-night_gabbro.gif" width="100" alt="Night layout taking over at 22:00" title="The Night layout taking over at 22:00"> <img src="../../.github/images/gridlock/layout_quiet-time_gabbro.png" width="100" alt="Quiet Time layout" title="A Quiet Time layout">

### Plugins

| Setting | What It Does |
| :-- | :-- |
| Complications | Complications 1 to 5 show what you assign in the Pebble app under **Settings**, **Plugins**, **Complications**. Each lists every size where it is placed. Tap a size to customize its look, or tap **+ Place** to drop an unplaced complication into the first free slot. |
| Plugin Panels | **New Plugin Panel** builds a panel from any plugin on your phone, with its own reading, size, header, and colours. **Import Panels** and **Export All** share them with others. |

### Look

| Setting | What It Does |
| :-- | :-- |
| Theme | Theme for the open layout (see [Themes](#themes)), with each button showing the layout in its theme. Each layout keeps its own, starting on Mono Dark. |
| Header Font | Choose from 8 header fonts (default: Share Tech Mono). The **Style** card shows a sample panel in your font and corners. |
| Panel Style | Square (default) or Rounded corners. *Pebble Time 2 only, since Round 2 panels follow the circular bezel.* |
| Analog Clock Style | Choose from 9 dial styles for the Analog Clock panel (default: Classic (Round)). *Pebble Time 2 only, since Round 2 has one dial of its own.* |
| Panels | Set each panel's colours and background, which show on every layout in every theme, and turn its header and border on or off at each size. The open layout's panels come first, and **Show Every Panel** adds the rest. Set the look of plugin and complication panels on the **Plugins** tab. |

### Settings

#### Clock

| Setting | What It Does |
| :-- | :-- |
| Date Format | Date style for date panels, such as `THU JUN 18` (default) or `2026-06-18`. |
| Time Format | System Default (default), 12-hour (`08:30` or `8:30`), or 24-hour (`20:30`). |
| Week Starts On | First day of the week on Month Grid, Weekday Dots, and Week Progress: Sunday (default) or Monday. |
| Alternate Time Zone | Time shown on the **Time Zone 1** panel. Search a city or IANA zone (such as `Europe/London`), or enter `UTC` or an offset like `UTC+05:30`. |
| Hourly Vibration | Short, Long, or Double vibration on the hour (default: None). Muted during Quiet Time. |

#### Weather

| Setting | What It Does |
| :-- | :-- |
| Data Source | Choose **Open-Meteo** or **Pebble App: Preferred Source** (see [Weather Sources](#weather-sources)). Shown when a weather plugin is available, and defaults to the plugin on a new install when one is active. |
| Temperature Unit | Celsius (default) or Fahrenheit. |
| Wind Speed Unit | km/h (default), mph, knots, or m/s. |
| Wind Direction | Arrow pointing where wind comes from (default), arrow pointing where wind is going, or compass letters such as `NW`. |

#### Weather Location

| Setting | What It Does |
| :-- | :-- |
| Use Phone GPS | Uses your phone's GPS for local weather (default: On). |
| Fall Back to Manual Location | Uses the manual city below if GPS is unavailable (default: On). |
| Manual Location | City used when GPS is off or unavailable. |

#### Calendar

| Setting | What It Does |
| :-- | :-- |
| Event Reminders | Vibrates before timed events while a calendar panel is on your Day, Night, or Quiet Time layout: None (default), **15 min, 5 min, and Start**, **5 min and Start**, or **Start Only**. Muted during Quiet Time. |
| 15-Minute, 5-Minute, and Start Reminder | Vibration pattern for each active reminder (defaults: Short, Double, Long). |

#### Health

| Setting | What It Does |
| :-- | :-- |
| Step Goal | 5,000 to 25,000 steps (default: 10,000). |
| Steps Panel Shows | Steps (default), or walking distance in miles or kilometres. |
| Distance Goal | 2 to 20 km (default: 5 km). |
| Distance Unit | Kilometres (default) or Miles. |
| Calorie Goal | 500 to 3,000 kcal (default: 2,000 kcal). |
| Activity Goal | 15 to 120 active minutes (default: 30 min). |
| Sleep Goal | 6 to 10 hours (default: 8 h). |
| Heart Rate Limit | Heart rate that fills the 2×2 Heart Rate bar, from 120 to 200 bpm (default: 180 bpm). *Pebble Time 2 only.* |
| HRV Readings | Which readings count toward HRV: Not While Walking (default), Only When Still, or Any Time. Walking skews HRV high. *Pebble Time 2 only.* |
| Still Up To | Max wrist movement allowed for a "still" reading, from 30 to 200 (default: 60). A higher number lets more readings in. *Pebble Time 2 only.* |
| Walking From | Minimum steps during a reading that count as walking rather than typing or desk movement, from 5 to 30 (default: 10). *Pebble Time 2 only.* |
| Skip at Start | Gaps between heartbeats to skip at the start of a reading while the sensor settles, from 3 to 20 (default: 10). Raise this if early readings are uneven. *Pebble Time 2 only.* |
| Goal Met Vibration | Vibrates once per day for each step, distance, calorie, or activity goal reached: None (default), Short, Long, Double, Fanfare VII, VIII, X, XII, or XIII, or Custom. |
| Custom Vibration Pattern | Alternating buzz and pause lengths in milliseconds, comma-separated, starting with a buzz (such as `100,80,100,80,300`). |

Use the **HRV Tuning** panel to see your own movement, steps, and how much of each reading counted while you tune the HRV settings above.

#### Bluetooth

| Setting | What It Does |
| :-- | :-- |
| Vibrate on Connect and Vibrate on Disconnect | Short, Long, or Double vibration when your phone connects or disconnects (default: None). |

#### Backup

| Setting | What It Does |
| :-- | :-- |
| Export All Settings and Import Settings | Exports every layout, colour, and setting as text and restores a backup. Import previews what each section changes so you can pick which parts to apply. |

## Permissions

The Pebble app asks for each permission as needed:

- **Location:** Needed for **Use Phone GPS** and weather plugins. Without it, plugin weather displays `No Permission`. Open-Meteo works without Location permission when GPS is off and you set a **Manual Location**.
- **Internet (`open-meteo.com`):** Needed for Open-Meteo weather and location or time zone search on the settings page.
- **Calendar:** Needed for Calendar panels.
- **Read Music:** Needed for Now Playing panels (shown in the Pebble app as *"See what music is playing"*).
- **Health:** Needed for heart rate, HRV, steps, distance, calories, sleep, activity, and daily goal panels.

Phone Battery panels and stock plugins need no extra permissions.

## Panels

Panel sizes are **rows × columns**. `1×2` and `2×2` are half the screen wide, while `1×4` and `2×4` span the full width. Panels marked **\*** require a Pebble app plugin (see [Calendar Plugins](#calendar-plugins), [Stocks](#stocks), and [Phone Battery and Now Playing](#phone-battery-and-now-playing)). Heart rate and HRV panels are available on Pebble Time 2 only.

### Starter Layouts

The settings page includes these presets to start from, shown in the Vibrant theme. You can swap or remove any panel.

**Pebble Time 2**

<img src="../../.github/images/gridlock/preset_default.png" width="105" alt="Default" title="Default"> <img src="../../.github/images/gridlock/preset_activity.png" width="105" alt="Activity" title="Activity"> <img src="../../.github/images/gridlock/preset_weather.png" width="105" alt="Weather" title="Weather"> <img src="../../.github/images/gridlock/preset_data.png" width="105" alt="Data" title="Data"> <img src="../../.github/images/gridlock/preset_sleep.png" width="105" alt="Sleep" title="Sleep"> <img src="../../.github/images/gridlock/preset_creator.png" width="105" alt="Creator" title="Creator">

**Pebble Round 2**

<img src="../../.github/images/gridlock/preset_default_gabbro.png" width="105" alt="Default" title="Default"> <img src="../../.github/images/gridlock/preset_activity_gabbro.png" width="105" alt="Activity" title="Activity"> <img src="../../.github/images/gridlock/preset_weather_gabbro.png" width="105" alt="Weather" title="Weather"> <img src="../../.github/images/gridlock/preset_data_gabbro.png" width="105" alt="Data" title="Data"> <img src="../../.github/images/gridlock/preset_sleep_gabbro.png" width="105" alt="Sleep" title="Sleep"> <img src="../../.github/images/gridlock/preset_creator_gabbro.png" width="105" alt="Creator" title="Creator">

### Example Layouts

More layouts built from the panels below:

**Pebble Time 2**

<img src="../../.github/images/gridlock/layout_calendar.png" width="100" alt="Calendar" title="Calendar"> <img src="../../.github/images/gridlock/layout_commute.png" width="100" alt="Commute" title="Commute"> <img src="../../.github/images/gridlock/layout_forecast.png" width="100" alt="Forecast" title="Forecast"> <img src="../../.github/images/gridlock/layout_month.png" width="100" alt="Month" title="Month"> <img src="../../.github/images/gridlock/layout_two-clocks.png" width="100" alt="Two clocks" title="Two clocks"> <img src="../../.github/images/gridlock/layout_outdoors.png" width="100" alt="Outdoors" title="Outdoors"> <img src="../../.github/images/gridlock/layout_time-units.png" width="100" alt="Time units" title="Time units"><br><img src="../../.github/images/gridlock/layout_sun-moon.png" width="100" alt="Sun and moon" title="Sun and moon"> <img src="../../.github/images/gridlock/layout_bpm-today.png" width="100" alt="BPM today" title="BPM today"> <img src="../../.github/images/gridlock/layout_dense.png" width="100" alt="Dense" title="Dense"> <img src="../../.github/images/gridlock/layout_progress.png" width="100" alt="Progress" title="Progress"> <img src="../../.github/images/gridlock/layout_analog.png" width="100" alt="Analog" title="Analog"> <img src="../../.github/images/gridlock/layout_big-clock.png" width="100" alt="Big clock" title="Big clock"> <img src="../../.github/images/gridlock/layout_mixed-rounded.png" width="100" alt="Mixed, rounded" title="Mixed, rounded"> <img src="../../.github/images/gridlock/layout_minimal.png" width="100" alt="Minimal" title="Minimal">

**Pebble Round 2**

<img src="../../.github/images/gridlock/layout_calendar_gabbro.png" width="100" alt="Calendar" title="Calendar"> <img src="../../.github/images/gridlock/layout_commute_gabbro.png" width="100" alt="Commute" title="Commute"> <img src="../../.github/images/gridlock/layout_forecast_gabbro.png" width="100" alt="Forecast" title="Forecast"> <img src="../../.github/images/gridlock/layout_month_gabbro.png" width="100" alt="Month" title="Month"> <img src="../../.github/images/gridlock/layout_two-clocks_gabbro.png" width="100" alt="Two clocks" title="Two clocks"> <img src="../../.github/images/gridlock/layout_outdoors_gabbro.png" width="100" alt="Outdoors" title="Outdoors"> <img src="../../.github/images/gridlock/layout_time-units_gabbro.png" width="100" alt="Time units" title="Time units"><br><img src="../../.github/images/gridlock/layout_sun-moon_gabbro.png" width="100" alt="Sun and moon" title="Sun and moon"> <img src="../../.github/images/gridlock/layout_dense_gabbro.png" width="100" alt="Dense" title="Dense"> <img src="../../.github/images/gridlock/layout_progress_gabbro.png" width="100" alt="Progress" title="Progress"> <img src="../../.github/images/gridlock/layout_analog_gabbro.png" width="100" alt="Analog" title="Analog"> <img src="../../.github/images/gridlock/layout_big-clock_gabbro.png" width="100" alt="Big clock" title="Big clock"> <img src="../../.github/images/gridlock/layout_mixed-rounded_gabbro.png" width="100" alt="Mixed" title="Mixed"> <img src="../../.github/images/gridlock/layout_minimal_gabbro.png" width="100" alt="Minimal" title="Minimal">

### 1×2

| | | | | | | |
|:--:|:--:|:--:|:--:|:--:|:--:|:--:|
| **Time (1×2)**<br>![](resources/emery/vibrant/time-1x2.png) | **Date**<br>![](resources/emery/vibrant/date-1x2.png) | **Time Zone 1**<br>![](resources/emery/vibrant/tz1-1x2.png) | **Week Number**<br>![](resources/emery/vibrant/weeknum-1x2.png) | **Weeks Left**<br>![](resources/emery/vibrant/weeksleft-1x2.png) | **Day of Year**<br>![](resources/emery/vibrant/dayofyear-1x2.png) | **Days Left**<br>![](resources/emery/vibrant/daysleft-1x2.png) |
| **Weekday Dots**<br>![](resources/emery/vibrant/weekday-dots-1x2.png) | **Julian Date**<br>![](resources/emery/vibrant/julian-1x2.png) | **Epoch Clock**<br>![](resources/emery/vibrant/epoch-1x2.png) | **Beats**<br>![](resources/emery/vibrant/beats-1x2.png) | **Weather**<br>![](resources/emery/vibrant/weather-1x2.png) | **Temperature**<br>![](resources/emery/vibrant/temp-1x2.png) | **Feels Like**<br>![](resources/emery/vibrant/feels-1x2.png) |
| **Hi/Low**<br>![](resources/emery/vibrant/hilo-1x2.png) | **Humidity**<br>![](resources/emery/vibrant/humidity-1x2.png) | **Wind Speed**<br>![](resources/emery/vibrant/wind-1x2.png) | **Precipitation**<br>![](resources/emery/vibrant/precip-1x2.png) | **UV**<br>![](resources/emery/vibrant/uv-1x2.png) | **Pressure**<br>![](resources/emery/vibrant/pressure-1x2.png) | **Dew Point**<br>![](resources/emery/vibrant/dew-1x2.png) |
| **Sunrise**<br>![](resources/emery/vibrant/sunrise-1x2.png) | **Sunset**<br>![](resources/emery/vibrant/sunset-1x2.png) | **Sun**<br>![](resources/emery/vibrant/sun-1x2.png) | **Moon**<br>![](resources/emery/vibrant/moon-1x2.png) | **Next Moon**<br>![](resources/emery/vibrant/next-moon-1x2.png) | **Heart Rate**<br>![](resources/emery/vibrant/heartrate-1x2.png) | **Steps**<br>![](resources/emery/vibrant/steps-1x2.png) |
| **Distance**<br>![](resources/emery/vibrant/distance-1x2.png) | **Calories**<br>![](resources/emery/vibrant/calories-1x2.png) | **Sleep**<br>![](resources/emery/vibrant/sleep-1x2.png) | **Activity**<br>![](resources/emery/vibrant/activity-1x2.png) | **Battery**<br>![](resources/emery/vibrant/battery-1x2.png) | **Connection**<br>![](resources/emery/vibrant/connection-1x2.png) | **Quiet Time**<br>![](resources/emery/vibrant/quiet-1x2.png) |
| **Status**<br>![](resources/emery/vibrant/status-1x2.png) | **Next Alarm**<br>![](resources/emery/vibrant/alarm-1x2.png) | **Year Progress**<br>![](resources/emery/vibrant/year-progress-1x2.png) | **Day Progress**<br>![](resources/emery/vibrant/day-progress-1x2.png) | **Hour Progress**<br>![](resources/emery/vibrant/hour-progress-1x2.png) | **Week Progress**<br>![](resources/emery/vibrant/week-progress-1x2.png) | **Step Goal**<br>![](resources/emery/vibrant/step-goal-1x2.png) |
| **Distance Goal**<br>![](resources/emery/vibrant/distance-goal-1x2.png) | **Calorie Goal**<br>![](resources/emery/vibrant/calorie-goal-1x2.png) | **Sleep Goal**<br>![](resources/emery/vibrant/sleep-goal-1x2.png) | **Activity Goal**<br>![](resources/emery/vibrant/activity-goal-1x2.png) | **HRV**<br>![](resources/emery/vibrant/hrv-1x2.png) | **HRV Trend**<br>![](resources/emery/vibrant/hrv-trend-1x2.png) | **Night HRV**<br>![](resources/emery/vibrant/hrv-night-1x2.png) |
| **Phone Battery** \*<br>![](resources/emery/vibrant/phone-battery-1x2.png) | **Watch & Phone Battery** \*<br>![](resources/emery/vibrant/battery-battery-1x2.png) | | | | | |

### 2×2

| | | | | | | |
|:--:|:--:|:--:|:--:|:--:|:--:|:--:|
| **Digital Clock**<br>![](resources/emery/vibrant/datetime-2x2.png) | **Big Hour**<br>![](resources/emery/vibrant/big-hour-2x2.png) | **Big Minutes**<br>![](resources/emery/vibrant/big-min-2x2.png) | **Analog Clock**<br>![](resources/emery/vibrant/analog-2x2.png) | **Beats**<br>![](resources/emery/vibrant/beats-2x2.png) | **Weather**<br>![](resources/emery/vibrant/weather-2x2.png) | **Conditions**<br>![](resources/emery/vibrant/conditions-2x2.png) |
| **UV**<br>![](resources/emery/vibrant/uv-2x2.png) | **Daylight**<br>![](resources/emery/vibrant/daylight-2x2.png) | **Sun**<br>![](resources/emery/vibrant/sun-2x2.png) | **Moon**<br>![](resources/emery/vibrant/moon-2x2.png) | **Heart Rate**<br>![](resources/emery/vibrant/heartrate-2x2.png) | **HR Graph**<br>![](resources/emery/vibrant/hrgraph-2x2.png) | **Steps**<br>![](resources/emery/vibrant/steps-2x2.png) |
| **Steps Graph**<br>![](resources/emery/vibrant/stepsgraph-2x2.png) | **Distance**<br>![](resources/emery/vibrant/distance-2x2.png) | **Calories**<br>![](resources/emery/vibrant/calories-2x2.png) | **Sleep**<br>![](resources/emery/vibrant/sleep-2x2.png) | **Activity**<br>![](resources/emery/vibrant/activity-2x2.png) | **Next Event** \*<br>![](resources/emery/vibrant/next-event-2x2.png) | **Timeline** \*<br>![](resources/emery/vibrant/timeline-2x2.png) |
| **Stock** \*<br>![](resources/emery/vibrant/stock-2x2.png) | **Battery**<br>![](resources/emery/vibrant/battery-2x2.png) | **Next Alarm**<br>![](resources/emery/vibrant/alarm-2x2.png) | **Year Progress**<br>![](resources/emery/vibrant/year-progress-2x2.png) | **Day Progress**<br>![](resources/emery/vibrant/day-progress-2x2.png) | **Hour Progress**<br>![](resources/emery/vibrant/hour-progress-2x2.png) | **Week Progress**<br>![](resources/emery/vibrant/week-progress-2x2.png) |
| **Heart**<br>![](resources/emery/vibrant/heart-2x2.png) | **HRV History**<br>![](resources/emery/vibrant/hrv-history-2x2.png) | **Still vs Walking**<br>![](resources/emery/vibrant/hrv-states-2x2.png) | **Phone Battery** \*<br>![](resources/emery/vibrant/phone-battery-2x2.png) | | | |

### 1×4

| | | |
|:--:|:--:|:--:|
| **Digital Clock**<br>![](resources/emery/vibrant/clock-1x4.png) | **Forecast (Hourly)**<br>![](resources/emery/vibrant/forecast-hourly-1x4.png) | **Forecast (4-Day)**<br>![](resources/emery/vibrant/forecast-daily-1x4.png) |
| **Next Event** \*<br>![](resources/emery/vibrant/next-event-1x4.png) | **Timeline** \*<br>![](resources/emery/vibrant/timeline-1x4.png) | **Year Progress**<br>![](resources/emery/vibrant/year-progress-1x4.png) |
| **Day Progress**<br>![](resources/emery/vibrant/day-progress-1x4.png) | **Hour Progress**<br>![](resources/emery/vibrant/hour-progress-1x4.png) | **Week Progress**<br>![](resources/emery/vibrant/week-progress-1x4.png) |
| **Step Goal**<br>![](resources/emery/vibrant/step-goal-1x4.png) | **Distance Goal**<br>![](resources/emery/vibrant/distance-goal-1x4.png) | **Calorie Goal**<br>![](resources/emery/vibrant/calorie-goal-1x4.png) |
| **Sleep Goal**<br>![](resources/emery/vibrant/sleep-goal-1x4.png) | **Activity Goal**<br>![](resources/emery/vibrant/activity-goal-1x4.png) | **HRV Today**<br>![](resources/emery/vibrant/hrv-day-1x4.png) |
| **BPM Today**<br>![](resources/emery/vibrant/bpm-day-1x4.png) | **Now Playing** \*<br>![](resources/emery/vibrant/now-playing-1x4.png) | |

### 2×4

| | | |
|:--:|:--:|:--:|
| **Big Time**<br>![](resources/emery/vibrant/big-time-2x4.png) | **Forecast (Hourly)**<br>![](resources/emery/vibrant/forecast-hourly-2x4.png) | **Forecast (4-Day)**<br>![](resources/emery/vibrant/forecast-daily-2x4.png) |
| **Agenda** \*<br>![](resources/emery/vibrant/agenda-2x4.png) | **Timeline** \*<br>![](resources/emery/vibrant/timeline-2x4.png) | **Watchlist** \*<br>![](resources/emery/vibrant/watchlist-2x4.png) |
| **Month Grid**<br>![](resources/emery/vibrant/month-2x4.png) | **HRV Today**<br>![](resources/emery/vibrant/hrv-day-2x4.png) | **BPM Today**<br>![](resources/emery/vibrant/bpm-day-2x4.png) |
| **Weather Now**<br>![](resources/emery/vibrant/weather-now-2x4.png) | **Daily Goals**<br>![](resources/emery/vibrant/daily-goals-2x4.png) | **Now Playing** \*<br>![](resources/emery/vibrant/now-playing-2x4.png) |
| **HRV Tuning**<br>![](resources/emery/vibrant/hrv-tuning-2x4.png) | | |

## Themes

- **Mono Dark:** High-contrast dark look.
- **Mono Light:** Inverted light look.
- **Vibrant:** Colour-codes each panel by category.

| Themes | Header Fonts | Panel Styles | Analog Dials |
| :-: | :-: | :-: | :-: |
| <img src="../../.github/images/gridlock/themes.gif" width="100" alt="The themes" title="The themes"><br><img src="../../.github/images/gridlock/themes_gabbro.gif" width="100" alt="The themes on Round 2" title="The themes"> | <img src="../../.github/images/gridlock/header-fonts.gif" width="100" alt="The eight header fonts" title="The eight header fonts"><br><img src="../../.github/images/gridlock/header-fonts_gabbro.gif" width="100" alt="The eight header fonts on Round 2" title="The eight header fonts"> | <img src="../../.github/images/gridlock/borders.gif" width="100" alt="Panel border and header styles" title="Square, rounded, headers off, borders off, and bare"><br><img src="../../.github/images/gridlock/borders_gabbro.gif" width="100" alt="Panel border and header styles on Round 2" title="Square, headers off, borders off, and bare"> | <img src="../../.github/images/gridlock/dials.gif" width="100" alt="The nine analog dials" title="The nine analog dials"> |

## Weather Sources

- **Pebble App: Preferred Source:** Uses your preferred weather plugin in the Pebble app, such as the built-in Weather plugin or **Weather Enhanced**, and needs Location permission. It follows the Pebble app's first weather location and units, so Gridlock hides its own unit and location rows. The **Pressure** and **Dew Point** panels need a plugin that provides them, such as Weather Enhanced.
- **Open-Meteo:** Free weather data with no account or API key. Uses your phone's GPS when **Use Phone GPS** is on, or your **Manual Location** otherwise.

To use OpenWeatherMap or WeatherAPI.com, install the **Weather Enhanced** plugin (linked in the **Weather** section of settings), add your API key in its settings, and pick **Pebble App: Preferred Source**.

> [!NOTE]
> Built-in Open-Meteo weather works without plugins for now. I may remove it in a later release so weather panels use a Pebble app weather plugin instead.

The watch updates the weather every 30 minutes, and right away when you save a weather setting. If an update fails, it keeps the last good reading.

## Calendar Plugins

The **Next Event**, **Agenda**, and **Timeline** panels read from a Pebble app calendar plugin and require Calendar permission for Gridlock:

- **Pebble's Calendar:** Reads the calendars enabled in your Pebble app's calendar settings.
- **Calendar Enhanced + iCal:** Adds up to 2 iCal feeds alongside your phone calendars (linked in the Calendar section).

## Stocks

The **Stock** and **Watchlist** panels read from a stock plugin from the Pebble app store, such as **Stocks + Crypto**. Configure your tickers inside the plugin's own settings. **Stock** shows the first ticker and **Watchlist** shows the first four.

- **Stocks + Crypto:** Supports crypto, market status, and your own Finnhub, Twelve Data, or Alpha Vantage key (linked in the Stocks section).
- **Pebble's Stocks:** Works with no API key required.

If a ticker fails to load, the panel displays the reason, such as `RATE LIMIT`.

## Phone Battery and Now Playing

- **Phone Battery and Watch & Phone Battery:** Read your phone's battery level from the Pebble app's Phone plugin. While that plugin is disabled or missing, Phone Battery shows `NO SOURCE` and Watch & Phone Battery's phone half shows `OFF`. Both show two dashes while your phone is disconnected.
- **Now Playing:** Displays the current track's title, artist, and album art (plus play/pause state on the `2×4` panel) using a music plugin. The Pebble app has one built in on Android. The panel shows `NO SOURCE` when no music plugin is active or you have not allowed Read Music.

## Known Limitations

- When a required plugin is disabled or missing, **Pebble App: Preferred Source** weather shows `No Plugin`, the first stock slot shows `NO PLUGIN`, and calendar panels hold their last synced events until a plugin is active again.
- The watch stores up to the next 6 calendar events across today and the next 6 days. Titles cut off at 24 characters and locations at 16.
- On iOS, phone battery reports in 5% increments, and Now Playing does not yet have a music plugin or album art.
- Watch fonts support basic Latin characters only, so titles or artists in other scripts (such as Japanese) appear blank.
- The Pebble Round 2 has no heart rate sensor, so Heart Rate and HRV panels and settings are hidden.
- The round version has only run in an emulator so far, since my own Round 2 has not arrived. Please [open an issue](https://github.com/AKlitbo/pebble-watchfaces/issues) if anything looks off on yours.

## Credits

- **Typography:** [Teko](https://fonts.google.com/specimen/Teko) and [Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono) for clocks and values, with [LECO 2014](https://www.1001fonts.com/leco-2014-font.html), [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P), [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans), [Aldrich](https://fonts.google.com/specimen/Aldrich), [Kode Mono](https://fonts.google.com/specimen/Kode+Mono), [Electrolize](https://fonts.google.com/specimen/Electrolize), and [Quantico](https://fonts.google.com/specimen/Quantico) as header font options.
- **Icons:** Heart, step, distance, thermometer, UV, fire, snooze, late, clock, globe, calendar, alarm, volume, and watch and phone charging icons from [UXWing](https://uxwing.com).
- **Weather Icons:** [Erik Flowers](https://github.com/erikflowers/weather-icons) for weather conditions and moon phases.
- **Bluetooth Icons:** Bluetooth connected and disconnected icons from [SVG Repo](https://www.svgrepo.com).
- **Weather Data:** [Open-Meteo](https://open-meteo.com) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Built With:** [Pebble SDK](https://developer.repebble.com) and [Preact](https://preactjs.com).

Full licence details are in [NOTICES](../../NOTICES.md).

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for release history.
