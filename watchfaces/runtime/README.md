# Runtime

<img src="../../.github/images/runtime/desktops-classic.gif" width="100" title="Classic"> <img src="../../.github/images/runtime/desktops-dark.gif" width="100" title="Dark"> <img src="../../.github/images/runtime/desktops-terminal.gif" width="100" title="Terminal"> <img src="../../.github/images/runtime/desktops-amber.gif" width="100" title="Amber"><br><img src="../../.github/images/runtime/desktop_vscode.png" width="100" title="VSCode IDE: Dark"> <img src="../../.github/images/runtime/desktop_vscode_light.png" width="100" title="VSCode IDE: Light"> <img src="../../.github/images/runtime/desktop_vscode_terminal.png" width="100" title="VSCode IDE: Terminal"> <img src="../../.github/images/runtime/desktop_vscode_cyberpunk.png" width="100" title="VSCode IDE: Cyberpunk"> <img src="../../.github/images/runtime/desktop_vscode_synthwave.png" width="100" title="VSCode IDE: Synthwave '84"> <img src="../../.github/images/runtime/desktop_vscode_mono.png" width="100" title="VSCode IDE: Mono"> <img src="../../.github/images/runtime/desktop_vscode_amber.png" width="100" title="VSCode IDE: Amber">

A watchface for the Pebble Time 2 that puts the time on an old or new computer screen, from a VS Code editor to a DOS prompt. It was called IDE VSCode before 2.0.0.

## Features

- Six desktops: VSCode IDE, Desktop 95, Desktop 2000, DOS Norton Commander, DOS Turbo C++ IDE, and NetBeans IDE.
- Seven themes for VSCode IDE, and a Classic, Dark, green on black Terminal, and orange on black Amber look for each of the others.
- The time in 12-hour, 24-hour, or Swatch Internet Time (.beats), and the date in the format you pick.
- Four readout slots you fill yourself, from the weather, wind, and sunrise to your steps, sleep, and next alarm.
- The battery, the phone connection, and Quiet Time, each shown the way that desktop would.
- Optional buzzes on the hour and when the phone connects or drops.

## Installation

1. **Install the Watchface.** Download `runtime-emery-<version>.pbw` from [Releases](https://github.com/AKlitbo/pebble-watchfaces/releases) and open it with the Pebble app on your phone. It runs on the Pebble Time 2 (Emery) only, and needs watch firmware 4.44.3 or later.
2. **Allow Its Permissions** when the Pebble app asks, as [Permissions](#permissions) covers.
3. **Set Up the Weather.** Enable Phone GPS is off on a new install, so pick a Manual Location or turn GPS on before the weather can show.
4. **Use a Weather Plugin** if you like. Pick Pebble App: Preferred Source as the Data Source, which shows once a plugin on your phone serves the weather.

## Configuration

Open Runtime's settings in the Pebble app.

| Section | Setting | What It Does |
| :-- | :-- | :-- |
| Appearance | Desktop | Which computer the watchface is drawn as. VSCode IDE by default. |
| Appearance | Editor Theme | One of seven for VSCode IDE, with a picture of each. Dark by default. |
| Appearance | Desktop Theme | Classic, Dark, Terminal, or Amber for every other desktop, with a picture of each. Classic by default. |
| Readouts | Slot 1 to Slot 4 | What each of the four readouts shows, as [Readouts](#readouts) covers. Default, the default, keeps what the desktop starts with there. |
| Bluetooth | Show Connection Icon | Shows when the phone is out of reach, as [Connection and Quiet Time](#connection-and-quiet-time) covers. On by default. |
| Bluetooth | Vibrate on Connect and Vibrate on Disconnect | A Short, Long, or Double buzz when the phone reconnects or drops. None by default. |
| Clock | Date Format | Such as JUN 18, the default, 2026-06-18, THU 18 JUN, or 2026.169 for the day of the year. |
| Clock | Time Format | System Default, the default, 12-hour, 24-hour, or .beats. |
| Clock | Hourly Vibration | A Short, Long, or Double buzz on the hour, except during Quiet Time. None by default. |
| Weather | Temperature Unit | Celsius, the default, or Fahrenheit. |
| Weather | Wind Speed Unit | Kilometres or miles per hour, knots, or metres per second. |
| Weather | Data Source | Where the weather comes from, as [Weather Sources](#weather-sources) covers. Open-Meteo by default, or the plugin on a new install while one serves the weather. |
| Weather | API Key | Your OpenWeatherMap or WeatherAPI.com key. Each source keeps its own. |
| Location Settings | Enable Phone GPS | The phone looks up where you are for the weather. Off by default. |
| Location Settings | Fallback to Manual Location | Uses the Manual Location when GPS cannot find you. On by default. |
| Location Settings | Manual Location | The city the weather is for when GPS is off or cannot find you. |
| Health | Stats Readout | Steps, the default, or the distance walked in miles or kilometres. |
| Health | Battery | Icon + Percent, the default, Icon Only, or Percent Only. DOS Norton Commander and DOS Turbo C++ IDE always show the percentage. |

**Plugins This Face Supports.** A closed panel at the foot of the page lists the weather plugins tested with Runtime and marks the ones on your phone.

## Readouts

The slots are numbered left to right, then down. Each one can show any of these, or nothing.

- **Weather:** the conditions, the temperature, the high and low, feels like, humidity, wind, UV index, rain chance, pressure, dew point, sunrise, and sunset.
- **Health:** heart rate, steps or distance, sleep, calories, and active time.
- **Clock:** the next alarm, the week number, and the day of the year.

## Connection and Quiet Time

| Desktop | Phone Out of Reach | Quiet Time |
| :-- | :-- | :-- |
| VSCode IDE | The error count turns to 1 on a red block | The bell gets a line through it |
| Desktop 95 and Desktop 2000 | The tray's network gets a red cross | The tray's speaker gets a red cross |
| DOS Norton Commander and DOS Turbo C++ IDE | DOWN | ON |
| NetBeans IDE | BUILD FAILED: NO PHONE | A crossed-out bell in the status bar |

VSCode IDE also counts a battery at 20% or lower as a warning, and DOS Turbo C++ IDE shows AC while the watch is on its charger.

## Permissions

The Pebble app asks for each of these when the face first needs it. None is required, so allow only what you use. After an update that asks for new permissions, a readout stays empty until you allow the one it needs. The health readouts need Health, and the weather needs Location or Internet.

- **Location:** for Enable Phone GPS and for a weather plugin.
- **Health:** for the heart rate, steps, sleep, calories, and active time readouts.
- **Internet for `open-meteo.com`, `openweathermap.org`, and `weatherapi.com`:** for the weather source you pick, and the Manual Location search.

## Weather Sources

- **Open-Meteo:** free, with no account or key.
- **OpenWeatherMap** and **WeatherAPI.com:** free tiers, each needing an account and an API key.
- **Pebble App: Preferred Source:** the weather plugin you prefer in the Pebble app, such as its built-in Weather or one from the Pebble app store. It shows once a plugin on your phone serves the weather.

> [!WARNING]
> Runtime does not need plugins today. Plugins are now on for everyone in the Pebble app, so its own weather sources may be removed in a later release, and the weather would then need a plugin.

**The Place.** With Enable Phone GPS on, the weather is for where the phone is, and otherwise for the Manual Location. A plugin's weather follows the Pebble app's first weather location and its units, so the face hides its own unit and location settings.

**Refreshing.** Every 30 minutes, and straight away after you save a weather setting. The watch keeps the last good weather while a fetch fails.

## Known Limitations

* The Quiet Time sign appears or goes at the next minute's redraw, not the moment Quiet Time changes.

## Credits

- **Typography:** [Teko](https://fonts.google.com/specimen/Teko), [Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono), [VT323](https://fonts.google.com/specimen/VT323), and [Cousine](https://fonts.google.com/specimen/Cousine).
- **Glyphs:** Open folder, save, and hammer icons from [UXWing](https://uxwing.com). The rest are drawn for Runtime.
- **Weather Data:** [Open-Meteo](https://open-meteo.com), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Weather data © [OpenWeather](https://openweathermap.org). Powered by [WeatherAPI.com](https://www.weatherapi.com).
- **Built With:** [Pebble SDK](https://developer.repebble.com) and [Clay](https://github.com/pebble-dev/clay).

The licences these come under are in [NOTICES](../../NOTICES.md).

## Changelog

Each release is in [CHANGELOG.md](CHANGELOG.md).

## Disclaimer

Visual Studio Code is a trademark of Microsoft, Apache NetBeans and NetBeans are trademarks of The Apache Software Foundation, Norton Commander is a trademark of Gen Digital Inc., and Turbo C++ is a trademark of Embarcadero Technologies. Runtime's desktops are unaffiliated homages and are not endorsed by or associated with any of them.
