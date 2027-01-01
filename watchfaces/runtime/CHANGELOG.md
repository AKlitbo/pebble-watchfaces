# Changelog - Runtime

All notable changes to the Runtime watchface, formerly IDE VSCode, are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [4.0.0] - 2026-12-31

### Added

- Added five saved setups, each with its own environment, look, and readouts. Give one to Night, to swap in at sunset or at times you set, and one to Quiet Time.
- Added plugin readouts. A slot can show a reading from any plugin on your phone or one of your Pebble app complications, with a label of your own, and readouts can be shared as text.
- Added a backup to the Settings page that exports your setups, readouts, and settings as text and imports them on any phone.

### Changed

- Changed the settings page to a new one in the style of Desktop 95. It saves as you go, shows each change on the watch as you make it, and has Undo and Redo.
- Moved Data Source to the top of the Weather settings, above the units it hides.
- Renamed Desktop to Environment and Desktop Theme to Environment Theme, Location Settings to Weather Location, and Enable Phone GPS to Use Phone GPS. Fall Back to Manual Location now shows only while Use Phone GPS is on.
- Changed Use Phone GPS to start on for a new install. A switch you already saved keeps its setting.
- Dropped the list of supported plugins from the foot of the settings page.

### Fixed

- Fixed the settings page pointing to a plugins switch the Pebble app no longer has. It now says to update the Pebble app, or to enable the weather plugin from its page in the Pebble app. A Preferred Source with no plugin to serve it now reads Not Offered.

### Notes

- Your environment, theme, and readouts carry over as the setup the watch wears by day. Night and Quiet Time stay off until you give a setup to them.

## [3.0.0] - 2026-12-16

### Added

- Added a Readouts section to the settings page, with four slots that can each show something else. Pick from the weather, health, sunrise and sunset, your next alarm, and more. A Wind Speed Unit setting goes with the wind.
- Added an Amber look to every desktop, in orange on black.
- Added a scrollbar to DOS Turbo C++ IDE, and a line that reads AC while the watch is on its charger.
- Added live error and warning counts to VSCode IDE. A dropped phone is an error and a low battery is a warning.

### Changed

- Changed the bluetooth and Quiet Time icons to suit each desktop. VSCode IDE uses its error count and bell, the 95 and 2000 trays have a network and a speaker, and NetBeans IDE fails its build when the phone drops.
- Changed the 95 and 2000 trays to show the battery percentage at the right end.
- Changed the small icons and most of the lettering on every desktop to be crisper.
- Replaced the Stats Readout setting with Steps and Distance choices in the slots. A watchface that showed distance still does.
- Moved the Battery setting to Appearance.
- Dropped the Hourly Vibration and Vibrate on Disconnect settings, since the watch's own Settings now has both, under Sounds & Haptics or Vibrations. Vibrate on Connect stays.
- Dropped OpenWeatherMap and WeatherAPI.com as weather sources. The Weather Enhanced plugin offers both, and the settings page points to it.

### Notes

- If you used Hourly Vibration or Vibrate on Disconnect, turn on Hourly Notice or On Disconnect in the watch's Settings, under Sounds & Haptics or Vibrations, to keep the buzz.
- If your weather came from OpenWeatherMap or WeatherAPI.com, it comes from Open-Meteo after this update. To keep your source, install the Weather Enhanced plugin, enter your key in its settings, and pick Pebble App: Preferred Source as the Data Source. The key you had saved in the watchface is cleared.

## [2.0.1] - 2026-11-20

### Changed

- Changed the list of supported plugins on the settings page to say "this face" rather than "this watchface".

### Notes

- This release lists Pebble Health among the watchface's permissions, with the reason "To show your Pebble Health readings". If the Pebble app is set to ask before older apps use permissions, it asks you once after the update to allow health.

## [2.0.0] - 2026-11-14

### Added

- Added a Desktop setting that puts the clock on VSCode IDE, Desktop 95, Desktop 2000, DOS Norton Commander, DOS Turbo C++ IDE, or NetBeans IDE. VSCode IDE is the default and keeps its Editor Theme setting, and each of the others has a Classic look, a Dark look, and a green on black Terminal look.
- Added a picture of each look under the Editor Theme and Desktop Theme settings.
- Added a muted speaker glyph beside bluetooth that shows while Quiet Time is on. DOS Norton Commander and DOS Turbo C++ IDE write Quiet Time as ON or OFF instead.
- Added a Pebble App: Preferred Source choice to the weather Data Source, which shows the weather for the first location in the Pebble app's weather settings. While it is picked, the units and location come from the plugin, and the watchface's own unit and location settings are hidden.
- Added a list on the settings page of the Pebble app plugins this watchface works with, each with the version that has been tested.

### Changed

- Changed the watchface's name from IDE VSCode to Runtime, since it now draws six desktops rather than only VS Code. It is the same watchface, so it updates in place and keeps your settings.
- Changed the VS Code desktop to a slimmer sidebar with new icons and a bigger clock. The bluetooth glyph moves up beside the battery.
- Changed the settings page to match the desktops, with each section a 95-style window.
- Changed a weather source you have never picked to start on Pebble App: Preferred Source when a plugin on your phone serves it. A source you already picked stays as it is.
- Changed the weather API Key to show only for OpenWeatherMap and WeatherAPI.com, the two sources that need one.
- Changed the weather API Key to keep a key for each source. Switching between OpenWeatherMap and WeatherAPI.com shows that source's own key, and switching back no longer needs the key pasted again.

### Fixed

- Fixed the weather fetching twice each time the watchface starts.
- Fixed the settings page showing extra space under and beside its controls in the Pebble app on Android while plugins are on.
- Fixed installing or updating the watchface asking for every permission at once, which held the weather until you answered. Each permission now says what it is for, and is asked for when it is first needed.
- Fixed the settings page showing Location Settings above Weather. It now sits straight under Weather, so picking a weather plugin hides it right below.

### Notes

- This release needs watch firmware 4.44.3 or later. On older firmware the watch lists Runtime as incompatible until it updates.
- The Pebble App: Preferred Source choice needs plugins turned on in the Pebble app under Settings, Plugins.
- Pebble app plugins, including my Weather Enhanced, work the same way as the weather sources on this settings page. If the Pebble app makes plugins the default, these sources may be phased out in a later release.
- The first time the watchface starts after this update, your phone sends your settings to the watch once more. Nothing needs doing.

## [1.5.3] - 2026-10-12

### Fixed

- Fixed Hourly Vibration skipping some hours with the clock set to .beats in a time zone a half hour or 45 minutes off the hour, such as India or Newfoundland.
- Fixed Hourly Vibration buzzing twice when you return to the watchface in the first minute of the hour.
- Fixed the Cyberpunk, Dark, Light, and Synthwave themes using twice the memory of the others. Their artwork went past sixteen colours.
- Fixed a reset or reinstalled watch staying on the default settings until you pressed Save. Its weather also stopped refreshing when due.
- Fixed the settings page describing Fallback to Manual Location wrongly. It only applies when Enable Phone GPS is on but cannot find you.

## [1.5.2] - 2026-09-27

### Fixed

- Fixed the temperature showing the old number with the new unit, such as 23F for 23°C, after switching units while the phone was offline, when a refresh already under way finished just after, on the first save after installing, or after the Pebble app's data was cleared.
- Fixed your settings sometimes not coming back after an update, leaving the defaults until the Pebble app restarted. Going back to an older version could leave the defaults for good.
- Fixed your settings being replaced by the defaults after installing a new version.
- Fixed the settings page opening on the default for a choice such as the temperature unit, rather than what the watch was set to.
- Fixed a city typed on the settings page and saved without tapping one of the suggestions being lost. The settings page now asks you to pick a place from the list.
- Fixed the weather showing clear skies when Open-Meteo, the default weather provider, had no reading for the current conditions.
- Fixed the Stats Readout showing -1 just after the watchface opened, or 0 or 0.0 with Health turned off. It shows dashes until there is a reading.
- Fixed the weather retrying when the key was wrong or out of calls, or no location was set, which used up more of the key's calls.
- Fixed the weather being fetched twice on every refresh, which used up a weather key's calls twice as fast.
- Fixed the weather readouts sometimes staying on dashes for up to half an hour after the watchface started.

### Notes

- This release clears the saved weather once. The weather readouts show dashes until the first refresh after the update, and nothing needs doing to bring them back.

## [1.5.1] - 2026-09-18

### Changed

- The download is smaller. It no longer carries the phone code for stocks and calendars, which IDE VSCode never shows.

### Fixed

- Fixed weather getting stuck until the Pebble app was restarted after an update failed to reach the watch.
- Fixed the watch starting a new weather fetch every time it asked again while one was already running.
- Fixed every settings save fetching fresh weather, even when nothing that affects the weather had changed.

## [1.5.0] - 2026-08-03

### Changed

- The watchface no longer tracks or stores health history that it never displays, eliminating unnecessary storage writes.
- The watchface no longer reads sleep, active minutes, or calories from the watch. It has never displayed them, and reading them required an unnecessary storage access once per minute.

### Fixed

- Fixed the watchface making the watch feel slow and unresponsive. It was building and storing a full history of heart rate and step activity that it never displays, and rebuilding it every minute delayed the watch's background work. Thanks to @staindk for reporting it.
- Fixed the heart rate, step, and distance readings going stale while the watch was sitting still. They now refresh once per minute whether or not you have been moving.

## [1.4.0] - 2026-07-29

### Added

- Added a 12-hour time format without a leading zero, so 8:30 rather than 08:30.

## [1.3.1] - 2026-07-28

### Fixed

- Fixed the saved weather reading being lost whenever the watchface reloaded, leaving the watchface blank until the next weather update.
- Fixed failed weather updates not being retried until the weather reading changed.
- Weather now refreshes when the phone reconnects if the previous reading has gone stale.

## [1.3.0] - 2026-07-27

### Added

- Added an Hourly Vibration option that vibrates at the top of every hour and stays silent during Quiet Time.

### Changed

- Reorganized settings into Clock, Health, and Weather sections.
- Replaced the Fahrenheit toggle with a Temperature Unit dropdown.

## [1.2.0] - 2026-07-23

> [!IMPORTANT]
> This release corrects the watchface's message keys. As a result, some settings may reset to their defaults after updating and need to be set again.

### Fixed

- Fixed settings changes occasionally not reaching the watch.
- Fixed large settings changes occasionally failing to save.
- Fixed weather sometimes remaining blank after a failed update.
- Fixed weather sometimes remaining blank when using Fallback to Manual Location.

### Changed

- Reworked communication between the phone and watch to improve the reliability of settings, weather, and other updates.

### Notes

- This release changes how weather settings are stored. If weather appears stuck after updating, switch to a different weather provider, save, then switch back to your preferred provider and save again. This refreshes the stored weather configuration.

## [1.1.0] - 2026-07-03

### Added

- Weather now keeps its last reading when a refresh fails or the watchface reloads.
- Weather conditions now use night-specific icons after dark.

### Changed

- Updated the watchface backgrounds and settings layout to improve readability.

## [1.0.0] - 2026-06-25

### Added

- First release of the IDE VSCode watchface.