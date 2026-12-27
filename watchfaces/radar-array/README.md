# Radar Array

<img src="../../.github/images/radar-array/theme_default.png" width="100" alt="Default" title="Default"> <img src="../../.github/images/radar-array/theme_rescue.png" width="100" alt="Rescue" title="Rescue"> <img src="../../.github/images/radar-array/theme_neon.png" width="100" alt="Neon" title="Neon"> <img src="../../.github/images/radar-array/theme_stealth.png" width="100" alt="Stealth" title="Stealth"> <img src="../../.github/images/radar-array/theme_phosphor.png" width="100" alt="Phosphor" title="Phosphor"> <img src="../../.github/images/radar-array/theme_crimson.png" width="100" alt="Crimson" title="Crimson"> <img src="../../.github/images/radar-array/theme_mono.png" width="100" alt="Mono" title="Mono">

A radar-scope watchface for the Pebble Time 2 with the time centred in the display.

## Features

- **Time and Date:** 12-hour (with AM/PM), 24-hour, or Swatch Internet Time (.beats), paired with a configurable date format.
- **Coordinates:** Displays the latitude and longitude of your weather location, such as `34.05N 118.24W`.
- **Telemetry Readouts:** Temperature (`TEMP`), heart rate (`PULSE`), and steps or walking distance (`RANGE`).
- **Status Indicators:** 5-segment battery gauge and a Bluetooth icon that crosses out when your phone disconnects.
- **Frame Themes:** Default, Rescue, Neon, Stealth, Phosphor, Crimson, and Mono.
- **Alerts:** Optional vibrations on the hour and when your phone connects or disconnects.

## Installation

Download `radar-array-emery-<version>.pbw` from [Releases](https://github.com/AKlitbo/pebble-watchfaces/releases) and open it with the Pebble app on your phone. Runs on **Pebble Time 2 (Emery)** only.

## Configuration

Open Radar Array's settings in the Pebble app.

| Section | Setting | What It Does |
| :-- | :-- | :-- |
| Appearance | Frame Theme | Choose from the 7 themes shown above (default: Default). |
| Bluetooth | Show Connection Icon | Shows a Bluetooth icon beside the date, crossed out when your phone disconnects (default: On). |
| Bluetooth | Vibrate on Connect | Short, Long, or Double vibration when your phone reconnects (default: None). |
| Bluetooth | Vibrate on Disconnect | Short, Long, or Double vibration when your phone disconnects (default: None). |
| Clock | Date Format | Choose from formats such as `THU 18 JUN` (default), `2026.0618`, `JUN 18 2026`, or `2026.169` (day of year). |
| Clock | Time Format | System Default (default), 12-hour, 24-hour, or .beats. |
| Clock | Hourly Vibration | Short, Long, or Double vibration on the hour (default: None). Muted during Quiet Time. |
| Health | Range Readout | Steps (default), or walking distance in miles or kilometres. |
| Location Settings | Enable Phone GPS | Uses your phone's GPS for local weather (default: On). |
| Location Settings | Fallback to Manual Location | Uses the manual city below if GPS is unavailable (default: On). |
| Location Settings | Manual Location | City used for weather when GPS is off or unavailable. |
| Weather | Temperature Unit | Celsius (default) or Fahrenheit. |
| Weather | Data Source | Open-Meteo (default), OpenWeatherMap, or WeatherAPI.com. |
| Weather | API Key | Your OpenWeatherMap or WeatherAPI.com key (not needed for Open-Meteo). |

### Getting an API Key

OpenWeatherMap and WeatherAPI.com each offer a free API key when you sign up:

- **OpenWeatherMap:** Sign up at [openweathermap.org](https://openweathermap.org) and copy your key from **API Keys** in your account. New keys can take a couple of hours to start working.
- **WeatherAPI.com:** Sign up at [weatherapi.com](https://www.weatherapi.com) and copy your key from the dashboard.

> [!WARNING]
> Your API key is tied to your account. Do not share it or post it publicly.

## Weather Sources

- **Location:** Uses your phone's GPS when **Enable Phone GPS** is on. If GPS is unavailable, the phone falls back to **Manual Location** when **Fallback to Manual Location** is enabled, and skips fetching when fallback is off.
- **Refresh Schedule:** Updates every 30 minutes and immediately when you save a weather or location setting (about 50 calls a day, well inside either keyed source's free plan). If a fetch fails, the watch keeps the last good temperature.

## Credits

- **Weather Data:** [Open-Meteo](https://open-meteo.com) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Weather data © [OpenWeather](https://openweathermap.org). Powered by [WeatherAPI.com](https://www.weatherapi.com).
- **Typography:** [Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono).
- **Bluetooth Icons:** Bluetooth connected and disconnected icons from [SVG Repo](https://www.svgrepo.com).
- **Built With:** [Pebble SDK](https://developer.repebble.com) and [Clay](https://github.com/pebble-dev/clay).

Full licence details are in [NOTICES](../../NOTICES.md).

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for release history.
