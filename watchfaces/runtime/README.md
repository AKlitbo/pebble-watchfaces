# Runtime

<img src="../../.github/images/runtime/desktops-classic.gif" width="100" alt="Classic" title="Classic"> <img src="../../.github/images/runtime/desktops-dark.gif" width="100" alt="Dark" title="Dark"> <img src="../../.github/images/runtime/desktops-terminal.gif" width="100" alt="Terminal" title="Terminal"> <img src="../../.github/images/runtime/desktops-amber.gif" width="100" alt="Amber" title="Amber"><br><img src="../../.github/images/runtime/desktop_vscode.png" width="100" alt="VSCode IDE: Dark" title="VSCode IDE: Dark"> <img src="../../.github/images/runtime/desktop_vscode_light.png" width="100" alt="VSCode IDE: Light" title="VSCode IDE: Light"> <img src="../../.github/images/runtime/desktop_vscode_terminal.png" width="100" alt="VSCode IDE: Terminal" title="VSCode IDE: Terminal"> <img src="../../.github/images/runtime/desktop_vscode_cyberpunk.png" width="100" alt="VSCode IDE: Cyberpunk" title="VSCode IDE: Cyberpunk"> <img src="../../.github/images/runtime/desktop_vscode_synthwave.png" width="100" alt="VSCode IDE: Synthwave '84" title="VSCode IDE: Synthwave '84"> <img src="../../.github/images/runtime/desktop_vscode_mono.png" width="100" alt="VSCode IDE: Mono" title="VSCode IDE: Mono"> <img src="../../.github/images/runtime/desktop_vscode_amber.png" width="100" alt="VSCode IDE: Amber" title="VSCode IDE: Amber">

A Pebble Time 2 watchface styled after six classic and modern computer screens, from VS Code to a DOS prompt. *(Formerly **IDE VSCode** before 2.0.0.)*

## Features

- **Desktops:** VSCode IDE, Desktop 95, Desktop 2000, DOS Norton Commander, DOS Turbo C++ IDE, and NetBeans IDE.
- **Themes:** 7 editor themes for VSCode IDE, plus Classic, Dark, green-on-black Terminal, and orange-on-black Amber for every other desktop.
- **Time and Date:** 12-hour, 24-hour, or Swatch Internet Time (.beats), with configurable date formats.
- **Customizable Readout Slots:** Fill 4 slots with weather, wind, sunrise, sunset, steps, sleep, heart rate, next alarm, and more.
- **Themed System Indicators:** Battery, phone connection, and Quiet Time styled to match each desktop.
- **Connection Alert:** Optional vibration when your phone reconnects. For hourly or disconnect vibrations, turn on **Hourly Notice** or **On Disconnect** in your watch's **Settings → Sounds & Haptics** (or **Vibrations**).

## Installation

Runs on **Pebble Time 2 (Emery)** with watch firmware **4.44.3** or later.

1. **Install Runtime.** Download `runtime-emery-<version>.pbw` from [Releases](https://github.com/AKlitbo/pebble-watchfaces/releases) and open it with the Pebble app on your phone.
2. **Allow Permissions** when the Pebble app asks (see [Permissions](#permissions)).
3. **Set Up Weather.** Phone GPS is off by default on a fresh install, so enter a **Manual Location** or turn **Enable Phone GPS** on for weather to appear.
4. **Use a Weather Plugin (Optional).** Pick **Pebble App: Preferred Source** under Data Source (shown once a weather plugin is active in the Pebble app).

## Configuration

Open Runtime's settings in the Pebble app.

| Section | Setting | What It Does |
| :-- | :-- | :-- |
| Appearance | Desktop | Choose which desktop environment to display (default: VSCode IDE). |
| Appearance | Editor Theme | Choose from 7 VSCode IDE themes, with live previews (default: Dark). |
| Appearance | Desktop Theme | Classic (default), Dark, Terminal, or Amber for all other desktops, with live previews. |
| Appearance | Battery | Icon + Percent (default), Icon Only, or Percent Only. *(DOS Norton Commander and DOS Turbo C++ IDE always show the percentage.)* |
| Readouts | Slot 1 to Slot 4 | Choose what each of the 4 slots shows (see [Readouts](#readouts)). *Default* keeps each desktop's built-in readout. |
| Bluetooth | Show Connection Icon | Shows when your phone disconnects (see [Connection and Quiet Time](#connection-and-quiet-time), default: On). |
| Bluetooth | Vibrate on Connect | Short, Long, or Double vibration when your phone reconnects (default: None). |
| Clock | Date Format | Choose from formats such as `JUN 18` (default), `2026-06-18`, `THU 18 JUN`, or `2026.169` (day of year). |
| Clock | Time Format | System Default (default), 12-hour, 24-hour, or .beats. |
| Weather | Temperature Unit | Celsius (default) or Fahrenheit. |
| Weather | Wind Speed Unit | km/h (default), mph, knots, or m/s. |
| Weather | Data Source | Open-Meteo (default) or Pebble App: Preferred Source (see [Weather Sources](#weather-sources)). Defaults to the plugin on fresh installs when one is active. |
| Location Settings | Enable Phone GPS | Uses your phone's GPS for local weather (default: Off). |
| Location Settings | Fallback to Manual Location | Uses the manual city below if GPS is unavailable (default: On). |
| Location Settings | Manual Location | City used for weather when GPS is off or unavailable. |

**Plugins This Face Supports:** An expandable section at the bottom of the settings page lists tested weather plugins and marks which ones are installed on your phone.

## Readouts

Slots are numbered left to right, then top to bottom. Any slot can display one of the options below or be left blank:

- **Weather:** Conditions, temperature, high, low, feels like, humidity, wind, UV index, rain chance, pressure, dew point, sunrise, and sunset.
- **Health:** Heart rate, steps, distance (km or mi), sleep, calories, and active time.
- **Clock:** Next alarm, week number, and day of the year.

## Connection and Quiet Time

| Desktop | Phone Disconnected | Quiet Time Active |
| :-- | :-- | :-- |
| VSCode IDE | Error count turns to `1` on a red badge | Crossed-out bell icon |
| Desktop 95 and Desktop 2000 | System tray network icon gets a red X | System tray speaker gets a red X |
| DOS Norton Commander and DOS Turbo C++ IDE | `DOWN` | `ON` |
| NetBeans IDE | `BUILD FAILED: NO PHONE` | Crossed-out bell in status bar |

VSCode IDE also flags battery at 20% or lower as a warning, and DOS Turbo C++ IDE displays `AC` while charging.

## Permissions

The Pebble app asks for each permission only when needed. All permissions are optional—allow only what you use. After an update that asks for new permissions, affected readouts stay blank until you allow them:

- **Location:** Needed for Enable Phone GPS and weather plugins.
- **Health:** Needed for heart rate, steps, distance, sleep, calories, and active time readouts.
- **Internet (`open-meteo.com`):** Needed for Open-Meteo weather and Manual Location search.

## Weather Sources

- **Open-Meteo:** Free weather data with no account or API key required.
- **Pebble App: Preferred Source:** Uses your preferred weather plugin in the Pebble app, such as the built-in Weather plugin or a store plugin. Shown once a weather plugin is active.

Want OpenWeatherMap or WeatherAPI.com? Install the **Weather Enhanced** plugin (linked under *Plugins This Face Supports* on the settings page), enter your API key in its settings, and select **Pebble App: Preferred Source**.

> [!NOTE]
> Runtime does not need plugins today. Now that plugins are on for everyone in the Pebble app, I may remove built-in Open-Meteo support in a later release, at which point weather would need a plugin.

- **Location and Units:** Uses GPS when **Enable Phone GPS** is on, or **Manual Location** otherwise. Plugin weather follows the Pebble app's first weather location and units, so Runtime hides its own unit and location rows.
- **Refresh Schedule:** Updates every 30 minutes and immediately when you save a weather setting. If a fetch fails, the watch keeps the last good reading.

## Known Limitations

- The Quiet Time indicator updates at the next minute tick rather than immediately when Quiet Time toggles.

## Credits

- **Typography:** [Teko](https://fonts.google.com/specimen/Teko), [Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono), [VT323](https://fonts.google.com/specimen/VT323), [Cousine](https://fonts.google.com/specimen/Cousine), and [Renaissance](https://github.com/pebble-dev/renaissance).
- **Icons:** Open folder, save, and hammer icons from [UXWing](https://uxwing.com). All other icons are drawn for Runtime.
- **Weather Data:** [Open-Meteo](https://open-meteo.com) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Built With:** [Pebble SDK](https://developer.repebble.com) and [Clay](https://github.com/pebble-dev/clay).

Full licence details are in [NOTICES](../../NOTICES.md).

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for release history.

## Disclaimer

Visual Studio Code is a trademark of Microsoft, Apache NetBeans and NetBeans are trademarks of The Apache Software Foundation, Norton Commander is a trademark of Gen Digital Inc., and Turbo C++ is a trademark of Embarcadero Technologies. Runtime's desktops are unaffiliated homages and are not endorsed by or associated with any of them.
