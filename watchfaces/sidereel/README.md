# Sidereel

**Pebble Time 2**

<img src="../../.github/images/sidereel/layout_everyday.png" width="100" alt="Everyday" title="Everyday"> <img src="../../.github/images/sidereel/layout_weather.png" width="100" alt="Weather station" title="Weather station"> <img src="../../.github/images/sidereel/layout_health.png" width="100" alt="Health graphs" title="Health graphs"> <img src="../../.github/images/sidereel/layout_sun-moon.png" width="100" alt="Sun and moon" title="Sun and moon"> <img src="../../.github/images/sidereel/layout_daylight.png" width="100" alt="Daylight" title="Daylight"> <img src="../../.github/images/sidereel/layout_training.png" width="100" alt="Training" title="Training"> <img src="../../.github/images/sidereel/layout_recovery.png" width="100" alt="Recovery" title="Recovery"> <img src="../../.github/images/sidereel/layout_forecast.png" width="100" alt="Forecast" title="Forecast">

**Pebble Round 2**

<img src="../../.github/images/sidereel/layout_everyday_gabbro.png" width="100" alt="Everyday" title="Everyday"> <img src="../../.github/images/sidereel/layout_weather_gabbro.png" width="100" alt="Weather station" title="Weather station"> <img src="../../.github/images/sidereel/layout_health_gabbro.png" width="100" alt="Health graphs" title="Health graphs"> <img src="../../.github/images/sidereel/layout_sun-moon_gabbro.png" width="100" alt="Sun and moon" title="Sun and moon"> <img src="../../.github/images/sidereel/layout_daylight_gabbro.png" width="100" alt="Daylight" title="Daylight"> <img src="../../.github/images/sidereel/layout_training_gabbro.png" width="100" alt="Training" title="Training"> <img src="../../.github/images/sidereel/layout_recovery_gabbro.png" width="100" alt="Recovery" title="Recovery"> <img src="../../.github/images/sidereel/layout_forecast_gabbro.png" width="100" alt="Forecast" title="Forecast">

A film-reel watchface for the Pebble Time 2 and Pebble Round 2 where minutes scroll past an hour pointer. It shares its panel library with [Gridlock](../gridlock/).

## Features

- **Scrolling Minute Reel:** Minutes glide past an hour pointer on the right, framed by a daylight-shaded day progress track around the edge.
- **Customizable Panels:** Drag `1×2` and `2×2` panels into the space above and below the hour pointer.
- **Multiple Layouts:** Save up to 5 layouts, with automatic switching for Night and Quiet Time.
- **Date, Weather, and Sky:** Date, week count, day count, .beats, Unix epoch, Julian date, second time zone, progress bars, current weather, sun, and moon phases.
- **Health and Goals:** Heart rate, steps, distance, calories, sleep, and active minutes, with daily goals and goal-met vibrations. *(Heart rate panels are Pebble Time 2 only.)*
- **Plugin Panels:** Build custom panels from any plugin on your phone or your Pebble app complications, in either size, with gauges and goals, and share them with others.
- **System and Status:** Watch battery, phone battery, and next alarm, plus built-in Bluetooth and Quiet Time icons right on the hour pointer.
- **Reel Styles:** Twelve looks for the reel and its hour pointer, such as a tape measure, an arcade cabinet, and a sonar screen.
- **Custom Styling:** 4 themes, custom pointer and reel colours, your own colours for each panel, header or border toggles, 8 header fonts, square or rounded corners, and a switch to turn the reel's animation off.
- **Alerts:** Optional vibrations on the hour and when your phone connects or disconnects.

## Installation

Requires **Pebble Time 2 (Emery)** or **Pebble Round 2 (Gabbro)** on firmware **4.44.3** or later.

1. **Install Sidereel.** Download `sidereel-<version>.pbw` from [Releases](https://github.com/AKlitbo/pebble-watchfaces/releases) and open it with the Pebble app on your phone.
2. **Check Plugins (If Needed).** Phone Battery, Watch & Phone Battery, plugin weather, and custom plugin panels use Pebble app plugins (Pebble app 2.0.0 or later). Built-in plugins cover weather and phone battery. If a panel stays empty, check that its plugin is enabled in the Pebble app's **Apps** list and that Sidereel has permission to use it. Everything else works without plugins.
3. **Build Your Layout.** Open Sidereel's settings in the Pebble app, then pick a starter preset or drag panels into place. Changes sync to the watch live as you make them.

## Configuration

Open Sidereel's settings in the Pebble app. **Build** opens first, and the bar along the bottom opens **Plugins**, **Look**, and **Settings**. Undo and Redo sit in the top bar.

### Build

| Setting | What It Does |
| :-- | :-- |
| Watch | Tap a panel under **Add Panels** to drop it in the first free slot above or below the hour pointer, drag it where you want it, or tap an open slot for the panels that fit there, including a new plugin panel. Tap a placed panel to swap, resize, recolour, or remove it. **Clear All** takes every panel off the open layout. |
| Layouts | Tap the layout pill in the top bar to switch between your 5 layouts, rename the open one, replace it with a starter, or clear, import, or export it. |
| Use For | Assigns the open layout to Day, Night, or Quiet Time. The watch always has a Day layout. Night and Quiet Time stay off until assigned. |
| Swap Day & Night Layouts | Choose when the watch switches between Day and Night layouts: Never (default), At Sunset & Sunrise, or At Custom Times. |
| Night Starts and Night Ends | Custom switch times (defaults: 21:00 and 07:00). At Sunset & Sunrise also uses them as a fallback until weather data provides sun times. |

**Plugin Notes:** In **Settings**, the Phone section shows which plugin phone battery panels read from and flags when it is disabled or missing. The **Plugins** tab does the same for custom plugin panels.

### Plugins

| Setting | What It Does |
| :-- | :-- |
| Complications | Complications 1 to 5 show what you assign in the Pebble app under **Settings**, **Plugins**, **Complications**. Each lists every size where it is placed. Tap a size to customize its look, or tap **+ Place** to drop an unplaced complication into the first free slot. |
| Plugin Panels | **New Plugin Panel** builds a panel from any plugin on your phone, with its own reading, size, header, and colours. **Import Panels** and **Export All** share them with others. |

### Look

| Setting | What It Does |
| :-- | :-- |
| Reel Style | How the reel and its hour pointer are drawn on the open layout (see [Reel Styles](#reel-styles)). Each layout keeps its own, starting on Film. |
| Theme | Theme for the open layout (see [Themes](#themes)), with each button showing the layout in its theme. Each layout keeps its own, starting on Mono Dark. |
| Header Font | Choose from 8 header fonts (default: Share Tech Mono). The **Style** card shows a sample panel in your font and corners. |
| Panel Style | Square (default) or Rounded corners. *Pebble Time 2 only, since Round 2 panels follow the circular bezel.* |
| Custom Face Colours | Override the hour pointer and minute reel colours across every theme (default: Off). Found in the **Face** card. |
| Pointer Colour, Pointer Text Colour, Reel Colour, and Reel Text Colour | Set your own pointer and reel colours (defaults: red pointer with white text, white reel with black minutes). Tap **Reset Face Colours** to restore defaults. |
| Show Connection Icon | Shows a Bluetooth icon on the hour pointer, crossed out when your phone disconnects (default: On). |
| Show Quiet Time Icon | Shows a speaker on the hour pointer, muted during Quiet Time (default: Off). |
| Panels | Set each panel's colours and background, which show on every layout in every theme, and turn its header and border on or off at each size. The open layout's panels come first, and **Show Every Panel** adds the rest. Set the look of plugin and complication panels on the **Plugins** tab. |

### Settings

#### Clock

| Setting | What It Does |
| :-- | :-- |
| Date Format | Date style for the Date panel, such as `JUN 18` (default) or `2026-06-18`. |
| Time Format | System Default (default), 12-hour (`08:30` or `8:30`), or 24-hour (`20:30`). |
| Week Starts On | First day of the week for the Weekday Dots panel: Sunday (default) or Monday. |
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
| Goal Met Vibration | Vibrates once per day for each step, distance, calorie, or activity goal reached: None (default), Short, Long, Double, Fanfare VII, VIII, X, XII, or XIII, or Custom. |
| Custom Vibration Pattern | Alternating buzz and pause lengths in milliseconds, comma-separated, starting with a buzz (such as `100,80,100,80,300`). |

#### Animations

| Setting | What It Does |
| :-- | :-- |
| Animations | Scrolls the reel to each new minute. Turned off, the reel jumps straight there. Paused during Quiet Time (default: On). |
| Rest on Low Battery | Pauses the animation at 20% battery or less, unless the watch is charging (default: On). |

#### Bluetooth

| Setting | What It Does |
| :-- | :-- |
| Vibrate on Connect and Vibrate on Disconnect | Short, Long, or Double vibration when your phone connects or disconnects (default: None). |

#### Backup

| Setting | What It Does |
| :-- | :-- |
| Export All Settings and Import Settings | Exports every layout, colour, and setting as text and restores a backup. Import previews what each section changes so you can pick which parts to apply. |

## Permissions

- **Location:** Needed for **Use Phone GPS** and weather plugins. Without it, plugin weather displays `No Permission`. Open-Meteo works without Location permission when GPS is off and you set a **Manual Location**.
- **Internet (`open-meteo.com`):** Needed for Open-Meteo weather and location or time zone search on the settings page.
- **Health:** Needed for heart rate, steps, distance, calories, sleep, activity, and daily goal panels.

Phone Battery panels need no extra permissions.

## Panels

Panels sit on the left half of the watch, two rows above the hour pointer and two rows below. Sizes are **rows × columns**, and both `1×2` and `2×2` are half the screen wide. Because Sidereel shows the time on the reel, it has no clock panels. Calendar, Stocks, Forecasts, Month Grid, HRV, Now Playing, Connection, Quiet Time, and Status panels are in [Gridlock](../gridlock/) instead. Panels marked **\*** need a Pebble app plugin (see [Phone Battery](#phone-battery)). Heart rate panels are available on Pebble Time 2 only.

### Starter Layouts

The settings page includes these presets to start from, shown in the Vibrant theme. You can swap or remove any panel.

**Pebble Time 2**

<img src="../../.github/images/sidereel/preset_default.png" width="105" alt="Default" title="Default"> <img src="../../.github/images/sidereel/preset_health.png" width="105" alt="Health" title="Health"> <img src="../../.github/images/sidereel/preset_weather.png" width="105" alt="Weather" title="Weather"> <img src="../../.github/images/sidereel/preset_solar.png" width="105" alt="Solar" title="Solar"> <img src="../../.github/images/sidereel/preset_activity.png" width="105" alt="Activity" title="Activity">

**Pebble Round 2**

<img src="../../.github/images/sidereel/preset_default_gabbro.png" width="105" alt="Default" title="Default"> <img src="../../.github/images/sidereel/preset_health_gabbro.png" width="105" alt="Health" title="Health"> <img src="../../.github/images/sidereel/preset_weather_gabbro.png" width="105" alt="Weather" title="Weather"> <img src="../../.github/images/sidereel/preset_solar_gabbro.png" width="105" alt="Solar" title="Solar"> <img src="../../.github/images/sidereel/preset_activity_gabbro.png" width="105" alt="Activity" title="Activity">

### Example Layouts

More layouts and colour styles built from the panels below:

**Pebble Time 2**

<img src="../../.github/images/sidereel/layout_two-zones.png" width="100" alt="Two zones" title="Two zones"> <img src="../../.github/images/sidereel/layout_calendar.png" width="100" alt="Calendar" title="Calendar"> <img src="../../.github/images/sidereel/layout_time-units.png" width="100" alt="Time units" title="Time units"> <img src="../../.github/images/sidereel/layout_dense.png" width="100" alt="Dense" title="Dense"> <img src="../../.github/images/sidereel/layout_minimal.png" width="100" alt="Minimal" title="Minimal"> <img src="../../.github/images/sidereel/layout_bare.png" width="100" alt="Bare" title="Bare"> <img src="../../.github/images/sidereel/layout_rounded.png" width="100" alt="Rounded panels" title="Rounded panels"> <img src="../../.github/images/sidereel/layout_rounded-plain.png" width="100" alt="Rounded, no headers" title="Rounded, no headers"><br><img src="../../.github/images/sidereel/layout_inverse.png" width="100" alt="Inverse" title="Inverse"> <img src="../../.github/images/sidereel/layout_inverse-bare.png" width="100" alt="Inverse, bare" title="Inverse, bare"> <img src="../../.github/images/sidereel/layout_hot.png" width="100" alt="Hot" title="Hot"> <img src="../../.github/images/sidereel/layout_cold.png" width="100" alt="Cold" title="Cold"> <img src="../../.github/images/sidereel/layout_neon.png" width="100" alt="Neon" title="Neon"> <img src="../../.github/images/sidereel/layout_terminal.png" width="100" alt="Terminal" title="Terminal"> <img src="../../.github/images/sidereel/layout_amber.png" width="100" alt="Amber" title="Amber"> <img src="../../.github/images/sidereel/layout_mixed.png" width="100" alt="Mixed" title="Mixed">

**Pebble Round 2**

<img src="../../.github/images/sidereel/layout_two-zones_gabbro.png" width="100" alt="Two zones" title="Two zones"> <img src="../../.github/images/sidereel/layout_calendar_gabbro.png" width="100" alt="Calendar" title="Calendar"> <img src="../../.github/images/sidereel/layout_time-units_gabbro.png" width="100" alt="Time units" title="Time units"> <img src="../../.github/images/sidereel/layout_dense_gabbro.png" width="100" alt="Dense" title="Dense"> <img src="../../.github/images/sidereel/layout_minimal_gabbro.png" width="100" alt="Minimal" title="Minimal"> <img src="../../.github/images/sidereel/layout_bare_gabbro.png" width="100" alt="Bare" title="Bare"> <img src="../../.github/images/sidereel/layout_rounded-plain_gabbro.png" width="100" alt="No headers" title="No headers"><br><img src="../../.github/images/sidereel/layout_inverse_gabbro.png" width="100" alt="Inverse" title="Inverse"> <img src="../../.github/images/sidereel/layout_inverse-bare_gabbro.png" width="100" alt="Inverse, bare" title="Inverse, bare"> <img src="../../.github/images/sidereel/layout_hot_gabbro.png" width="100" alt="Hot" title="Hot"> <img src="../../.github/images/sidereel/layout_cold_gabbro.png" width="100" alt="Cold" title="Cold"> <img src="../../.github/images/sidereel/layout_neon_gabbro.png" width="100" alt="Neon" title="Neon"> <img src="../../.github/images/sidereel/layout_terminal_gabbro.png" width="100" alt="Terminal" title="Terminal"> <img src="../../.github/images/sidereel/layout_amber_gabbro.png" width="100" alt="Amber" title="Amber"> <img src="../../.github/images/sidereel/layout_mixed_gabbro.png" width="100" alt="Mixed" title="Mixed">

### 1×2

| | | | | | | |
|:--:|:--:|:--:|:--:|:--:|:--:|:--:|
| **Date**<br>![](resources/emery/vibrant/date-1x2.png) | **Time Zone 1**<br>![](resources/emery/vibrant/tz1-1x2.png) | **Week Number**<br>![](resources/emery/vibrant/weeknum-1x2.png) | **Weeks Left**<br>![](resources/emery/vibrant/weeksleft-1x2.png) | **Day of Year**<br>![](resources/emery/vibrant/dayofyear-1x2.png) | **Days Left**<br>![](resources/emery/vibrant/daysleft-1x2.png) | **Weekday Dots**<br>![](resources/emery/vibrant/weekday-dots-1x2.png) |
| **Julian Date**<br>![](resources/emery/vibrant/julian-1x2.png) | **Epoch Clock**<br>![](resources/emery/vibrant/epoch-1x2.png) | **Beats**<br>![](resources/emery/vibrant/beats-1x2.png) | **Weather**<br>![](resources/emery/vibrant/weather-1x2.png) | **Temperature**<br>![](resources/emery/vibrant/temp-1x2.png) | **Feels Like**<br>![](resources/emery/vibrant/feels-1x2.png) | **Hi/Low**<br>![](resources/emery/vibrant/hilo-1x2.png) |
| **Humidity**<br>![](resources/emery/vibrant/humidity-1x2.png) | **Wind Speed**<br>![](resources/emery/vibrant/wind-1x2.png) | **Precipitation**<br>![](resources/emery/vibrant/precip-1x2.png) | **UV**<br>![](resources/emery/vibrant/uv-1x2.png) | **Pressure**<br>![](resources/emery/vibrant/pressure-1x2.png) | **Dew Point**<br>![](resources/emery/vibrant/dew-1x2.png) | **Sunrise**<br>![](resources/emery/vibrant/sunrise-1x2.png) |
| **Sunset**<br>![](resources/emery/vibrant/sunset-1x2.png) | **Sun**<br>![](resources/emery/vibrant/sun-1x2.png) | **Moon**<br>![](resources/emery/vibrant/moon-1x2.png) | **Next Moon**<br>![](resources/emery/vibrant/next-moon-1x2.png) | **Heart Rate**<br>![](resources/emery/vibrant/heartrate-1x2.png) | **Steps**<br>![](resources/emery/vibrant/steps-1x2.png) | **Distance**<br>![](resources/emery/vibrant/distance-1x2.png) |
| **Calories**<br>![](resources/emery/vibrant/calories-1x2.png) | **Sleep**<br>![](resources/emery/vibrant/sleep-1x2.png) | **Activity**<br>![](resources/emery/vibrant/activity-1x2.png) | **Battery**<br>![](resources/emery/vibrant/battery-1x2.png) | **Next Alarm**<br>![](resources/emery/vibrant/alarm-1x2.png) | **Year Progress**<br>![](resources/emery/vibrant/year-progress-1x2.png) | **Day Progress**<br>![](resources/emery/vibrant/day-progress-1x2.png) |
| **Hour Progress**<br>![](resources/emery/vibrant/hour-progress-1x2.png) | **Week Progress**<br>![](resources/emery/vibrant/week-progress-1x2.png) | **Step Goal**<br>![](resources/emery/vibrant/step-goal-1x2.png) | **Distance Goal**<br>![](resources/emery/vibrant/distance-goal-1x2.png) | **Calorie Goal**<br>![](resources/emery/vibrant/calorie-goal-1x2.png) | **Sleep Goal**<br>![](resources/emery/vibrant/sleep-goal-1x2.png) | **Activity Goal**<br>![](resources/emery/vibrant/activity-goal-1x2.png) |
| **Phone Battery** \*<br>![](resources/emery/vibrant/phone-battery-1x2.png) | **Watch & Phone Battery** \*<br>![](resources/emery/vibrant/battery-battery-1x2.png) | | | | | |

### 2×2

| | | | | | | |
|:--:|:--:|:--:|:--:|:--:|:--:|:--:|
| **Beats**<br>![](resources/emery/vibrant/beats-2x2.png) | **Weather**<br>![](resources/emery/vibrant/weather-2x2.png) | **Conditions**<br>![](resources/emery/vibrant/conditions-2x2.png) | **UV**<br>![](resources/emery/vibrant/uv-2x2.png) | **Daylight**<br>![](resources/emery/vibrant/daylight-2x2.png) | **Sun**<br>![](resources/emery/vibrant/sun-2x2.png) | **Moon**<br>![](resources/emery/vibrant/moon-2x2.png) |
| **Heart Rate**<br>![](resources/emery/vibrant/heartrate-2x2.png) | **HR Graph**<br>![](resources/emery/vibrant/hrgraph-2x2.png) | **Steps**<br>![](resources/emery/vibrant/steps-2x2.png) | **Steps Graph**<br>![](resources/emery/vibrant/stepsgraph-2x2.png) | **Distance**<br>![](resources/emery/vibrant/distance-2x2.png) | **Calories**<br>![](resources/emery/vibrant/calories-2x2.png) | **Sleep**<br>![](resources/emery/vibrant/sleep-2x2.png) |
| **Activity**<br>![](resources/emery/vibrant/activity-2x2.png) | **Battery**<br>![](resources/emery/vibrant/battery-2x2.png) | **Next Alarm**<br>![](resources/emery/vibrant/alarm-2x2.png) | **Year Progress**<br>![](resources/emery/vibrant/year-progress-2x2.png) | **Day Progress**<br>![](resources/emery/vibrant/day-progress-2x2.png) | **Hour Progress**<br>![](resources/emery/vibrant/hour-progress-2x2.png) | **Week Progress**<br>![](resources/emery/vibrant/week-progress-2x2.png) |
| **Phone Battery** \*<br>![](resources/emery/vibrant/phone-battery-2x2.png) | | | | | | |

## Reel Styles

Each layout picks its own reel style on the **Look** page, shown here in each style's Signature theme.

| | | | | | |
|:--:|:--:|:--:|:--:|:--:|:--:|
| **Film**<br><img src="resources/emery/style/film-signature.png" width="140" alt="Film"> | **Tape Measure**<br><img src="resources/emery/style/tape-measure-signature.png" width="140" alt="Tape Measure"> | **Greenbar**<br><img src="resources/emery/style/greenbar-signature.png" width="140" alt="Greenbar"> | **Metro Line**<br><img src="resources/emery/style/metro-line-signature.png" width="140" alt="Metro Line"> | **Radio Tuner**<br><img src="resources/emery/style/radio-tuner-signature.png" width="140" alt="Radio Tuner"> | **Neon Grid**<br><img src="resources/emery/style/neon-grid-signature.png" width="140" alt="Neon Grid"> |
| **Arcade**<br><img src="resources/emery/style/arcade-signature.png" width="140" alt="Arcade"> | **Blueprint**<br><img src="resources/emery/style/blueprint-signature.png" width="140" alt="Blueprint"> | **Pop Art**<br><img src="resources/emery/style/pop-art-signature.png" width="140" alt="Pop Art"> | **Sonar**<br><img src="resources/emery/style/sonar-signature.png" width="140" alt="Sonar"> | **Ticket Roll**<br><img src="resources/emery/style/ticket-roll-signature.png" width="140" alt="Ticket Roll"> | **Flight Tape**<br><img src="resources/emery/style/flight-tape-signature.png" width="140" alt="Flight Tape"> |

## Themes

- **Mono Dark:** High-contrast dark look.
- **Mono Light:** Inverted light look.
- **Vibrant:** Colour-codes each panel by category with a red hour pointer.
- **Signature:** The reel style's own colours, on the panels too.

## Weather Sources

- **Pebble App: Preferred Source:** Uses your preferred weather plugin in the Pebble app, such as the built-in Weather plugin or **Weather Enhanced**, and needs Location permission. It follows the Pebble app's first weather location and units, so Sidereel hides its own unit and location rows. The **Pressure** and **Dew Point** panels need a plugin that provides them, such as Weather Enhanced.
- **Open-Meteo:** Free weather data with no account or API key. Uses your phone's GPS when **Use Phone GPS** is on, or your **Manual Location** otherwise.

To use OpenWeatherMap or WeatherAPI.com, install the **Weather Enhanced** plugin (linked in the **Weather** section of settings), add your API key in its settings, and pick **Pebble App: Preferred Source**.

> [!NOTE]
> Built-in Open-Meteo weather works without plugins for now. I may remove it in a later release so weather panels use a Pebble app weather plugin instead.

The watch updates the weather every 30 minutes, and right away when you save a weather setting. If an update fails, it keeps the last good reading.

## Phone Battery

**Phone Battery** and **Watch & Phone Battery** read your phone's battery level from the Pebble app's Phone plugin. While that plugin is disabled or missing, Phone Battery shows `NO SOURCE` and Watch & Phone Battery's phone half shows `OFF`. Both show two dashes while your phone is disconnected.

## Known Limitations

- If **Pebble App: Preferred Source** is selected while the weather plugin is disabled or missing, weather displays `No Plugin` until one is active.
- On iOS, phone battery reports in 5% increments.
- The Pebble Round 2 has no heart rate sensor, so Heart Rate panels and settings are hidden.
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
