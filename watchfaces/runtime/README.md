# Runtime

<img src="../../.github/images/runtime/desktops-classic.gif" width="100" alt="Classic" title="Classic"> <img src="../../.github/images/runtime/desktops-dark.gif" width="100" alt="Dark" title="Dark"> <img src="../../.github/images/runtime/desktops-terminal.gif" width="100" alt="Terminal" title="Terminal"> <img src="../../.github/images/runtime/desktops-amber.gif" width="100" alt="Amber" title="Amber"><br><img src="../../.github/images/runtime/desktop_vscode.png" width="100" alt="VSCode IDE: Dark" title="VSCode IDE: Dark"> <img src="../../.github/images/runtime/desktop_vscode_light.png" width="100" alt="VSCode IDE: Light" title="VSCode IDE: Light"> <img src="../../.github/images/runtime/desktop_vscode_terminal.png" width="100" alt="VSCode IDE: Terminal" title="VSCode IDE: Terminal"> <img src="../../.github/images/runtime/desktop_vscode_cyberpunk.png" width="100" alt="VSCode IDE: Cyberpunk" title="VSCode IDE: Cyberpunk"> <img src="../../.github/images/runtime/desktop_vscode_synthwave.png" width="100" alt="VSCode IDE: Synthwave '84" title="VSCode IDE: Synthwave '84"> <img src="../../.github/images/runtime/desktop_vscode_mono.png" width="100" alt="VSCode IDE: Mono" title="VSCode IDE: Mono"> <img src="../../.github/images/runtime/desktop_vscode_amber.png" width="100" alt="VSCode IDE: Amber" title="VSCode IDE: Amber">

A Pebble Time 2 watchface styled after six classic and modern computer screens, from VS Code to a DOS prompt.

## Features

- **Desktops:** VSCode IDE, Desktop 95, Desktop 2000, DOS Norton Commander, DOS Turbo C++ IDE, and NetBeans IDE.
- **Themes:** 7 editor themes for VSCode IDE, plus Classic, Dark, green-on-black Terminal, and orange-on-black Amber for every other desktop.
- **Time and Date:** 12-hour, 24-hour, or Swatch Internet Time (.beats), with configurable date formats.
- **Customizable Readout Slots:** Fill 4 slots with weather, wind, sunrise, sunset, steps, sleep, heart rate, next alarm, and more.
- **Saved Setups:** Save up to 5 setups, each with its own desktop, theme, and readouts, with automatic switching for Night and Quiet Time.
- **Plugin Readouts:** Show a reading from any plugin on your phone or your Pebble app complications in any slot, with a label of your own, and share them with others.
- **Themed System Indicators:** Battery, phone connection, and Quiet Time styled to match each desktop.
- **Connection Alert:** Optional vibration when your phone reconnects. For hourly or disconnect vibrations, turn on **Hourly Notice** or **On Disconnect** in your watch's **Settings → Sounds & Haptics** (or **Vibrations**).

## Installation

Runs on **Pebble Time 2 (Emery)** with watch firmware **4.44.3** or later.

1. **Install Runtime.** Download `runtime-emery-<version>.pbw` from [Releases](https://github.com/AKlitbo/pebble-watchfaces/releases) and open it with the Pebble app on your phone.
2. **Allow Permissions.** Allow what you use when the Pebble app asks (see [Permissions](#permissions)).
3. **Set Up Weather.** **Use Phone GPS** is on by default, so weather appears once you allow Location. For a fixed city instead, turn it off and enter a **Manual Location**.
4. **Check Plugins (If Needed).** Plugin weather and plugin readouts use Pebble app plugins (Pebble app 2.0.0 or later). If a readout stays empty, check that its plugin is enabled in the Pebble app's **Apps** list and that Runtime has permission to use it. Everything else works without plugins.

## Configuration

Open Runtime's settings in the Pebble app. **Look** opens first, and the taskbar along the bottom opens **Build**, **Plugins**, and **Settings**. Changes reach the watch as you make them, and Undo and Redo sit in the top bar.

### Look

| Setting | What It Does |
| :-- | :-- |
| Desktop | Desktop for the open setup, with a picture of each (default: VSCode IDE). |
| Editor Theme | Choose from 7 VSCode IDE themes (default: Dark). |
| Desktop Theme | Classic (default), Dark, Terminal, or Amber for all other desktops. |
| Battery | Icon + Percent (default), Icon Only, or Percent Only, for every setup. *(DOS Norton Commander and DOS Turbo C++ IDE always show the percentage.)* |
| Show Connection Icon | Shows when your phone disconnects, for every setup (see [Connection and Quiet Time](#connection-and-quiet-time), default: On). |

### Build

| Setting | What It Does |
| :-- | :-- |
| Add Readouts | Tap a slot's button under the watch to pick what it shows (see [Readouts](#readouts)), swap it with another slot, or put back the desktop's own readout. |

### Setups

Tap the setup pill in the top bar to switch between your 5 setups. Look and Build edit the open one. The sheet also renames it, starts it from a desktop, and copies, clears, imports, or exports it.

| Setting | What It Does |
| :-- | :-- |
| Use For | Assigns the open setup to Day, Night, or Quiet Time. The watch always has a Day setup. Night and Quiet Time stay off until you assign one. |
| Swap Day & Night Setups | When the watch switches between the Day and Night setups: Never (default), At Sunset & Sunrise, or At Custom Times. |
| Night Starts and Night Ends | Custom switch times (defaults: 21:00 and 07:00). At Sunset & Sunrise also uses them until the weather has sunrise and sunset times. |

### Plugins

| Setting | What It Does |
| :-- | :-- |
| Complications | Show what you assign in the Pebble app under **Settings**, **Plugins**, **Complications**. Place one in a slot from that slot's readout sheet. |
| Plugin Panels | **New Plugin Panel** builds a readout from any plugin on your phone, with a label of your own. **Import Panels** and **Export All** share them with others. |

### Settings

| Section | Setting | What It Does |
| :-- | :-- | :-- |
| Clock | Date Format | Choose from formats such as `JUN 18` (default), `2026-06-18`, `THU 18 JUN`, or `2026.169` (day of year). |
| Clock | Time Format | System Default (default), 12-hour, 24-hour, or .beats. |
| Weather | Data Source | **Open-Meteo** (default) or **Pebble App: Preferred Source** (see [Weather Sources](#weather-sources)). A new install starts on **Pebble App: Preferred Source** when a weather plugin is active. |
| Weather | Temperature Unit | Celsius (default) or Fahrenheit. |
| Weather | Wind Speed Unit | km/h (default), mph, knots, or m/s. |
| Weather Location | Use Phone GPS | Uses your phone's GPS for local weather (default: On). |
| Weather Location | Fall Back to Manual Location | Uses the manual city below if GPS is unavailable (default: On). |
| Weather Location | Manual Location | City used for weather when GPS is off or unavailable. |
| Bluetooth | Vibrate on Connect | Short, Long, or Double vibration when your phone reconnects (default: None). For hourly or disconnect vibrations, turn on **Hourly Notice** or **On Disconnect** in your watch's **Settings**, **Sounds & Haptics** (or **Vibrations**). |
| Backup | Export All Settings and Import Settings | Copies every setup, plugin readout, and setting as text, to bring back later or on another phone. |

## Readouts

Slots are numbered left to right, then top to bottom. Each slot can show one of the options below, a plugin readout or complication, or stay blank:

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

The Pebble app asks for each permission when needed. All permissions are optional, so allow only what you use:

- **Location:** Needed for **Use Phone GPS** and weather plugins.
- **Health:** Needed for heart rate, steps, distance, sleep, calories, and active time readouts.
- **Internet (`open-meteo.com`):** Needed for Open-Meteo weather and **Manual Location** search.

## Weather Sources

- **Open-Meteo:** Free, with no account or API key. Uses your phone's GPS when **Use Phone GPS** is on, or your **Manual Location** otherwise.
- **Pebble App: Preferred Source:** Uses your preferred weather plugin in the Pebble app, such as the built-in Weather plugin or a store plugin. Shown once a weather plugin is active. It follows the Pebble app's first weather location and units, so Runtime hides its own unit and location rows.

To use OpenWeatherMap or WeatherAPI.com, install the **Weather Enhanced** plugin, enter your API key in its settings, and pick **Pebble App: Preferred Source**.

> [!NOTE]
> Built-in Open-Meteo weather works without plugins for now. I may remove it in a later release so weather uses a Pebble app weather plugin instead.

The watch updates weather every 30 minutes and right away when you save a weather setting. If an update fails, it keeps the last good reading.

## Known Limitations

- The Quiet Time indicator updates on the next minute rather than right away when you turn Quiet Time on or off.

## Credits

- **Typography:** [Teko](https://fonts.google.com/specimen/Teko), [Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono), [VT323](https://fonts.google.com/specimen/VT323), [Cousine](https://fonts.google.com/specimen/Cousine), and [Renaissance](https://github.com/pebble-dev/renaissance).
- **Icons:** Open folder, save, and hammer icons from [UXWing](https://uxwing.com). All other icons are drawn for Runtime.
- **Weather Data:** [Open-Meteo](https://open-meteo.com) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Built With:** [Pebble SDK](https://developer.repebble.com) and [Preact](https://preactjs.com).

Full licence details are in [NOTICES](../../NOTICES.md).

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for release history. Runtime was called **IDE VSCode** before 2.0.0.

## Disclaimer

Visual Studio Code is a trademark of Microsoft, Apache NetBeans and NetBeans are trademarks of The Apache Software Foundation, Norton Commander is a trademark of Gen Digital Inc., and Turbo C++ is a trademark of Embarcadero Technologies. Runtime's desktops are unaffiliated homages and are not endorsed by or associated with any of them.
