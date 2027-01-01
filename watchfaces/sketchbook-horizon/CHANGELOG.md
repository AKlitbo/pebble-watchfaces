# Changelog - Sketchbook Horizon

All notable changes to the Sketchbook Horizon watchface are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0] - 2027-01-01

### Added

- Added saved setups. Keep up to five looks, each with its own scene, palette, layout, stats spots, and Quick View choice, and pick one for the day, one for the night, and one for Quiet Time.
- Added Rest on Low Battery, so you can keep the animation going at 20% battery or less.
- Added a pick for each stats spot: a complication from the Pebble app, one of 22 readings such as Sunrise or Next Alarm, or Nothing, which spreads the others out over the row.
- Added Quick View. The face moves up out of the way of a Quick View card, and on the Pebble Time 2 it can hide the stats row to keep more of the sky.

### Changed

- Changed Palette Mode into saved setups. A setup can shuffle the palettes, and Shuffle Every sets the pace for every setup.
- Dropped OpenWeatherMap and WeatherAPI.com as weather sources. The Weather Enhanced plugin offers both.
- Changed the Weather section of the settings page to open on Data Source, and renamed Location Settings to Weather Location.
- Removed Hourly Vibration and Vibrate on Disconnect, since the watch has both built in.
- Changed Raise Delay to show how long each choice needs the watch held up.
- Changed Tracks Readout into the third stats spot's pick, which keeps your steps or distance.

### Fixed

- Fixed the settings page pointing to a plugins switch the Pebble app no longer has. It now says to update the Pebble app, or to enable the weather plugin from its page in the Pebble app. A Preferred Source with no plugin to serve it now reads Not Offered.

### Notes

- If you used Hourly Vibration or Vibrate on Disconnect, turn on Hourly Notice or On Disconnect in the watch's Settings, under Sounds & Haptics or Vibrations, to keep the buzz.
- A Night Palette or Quiet Time Palette carries over as a setup with that job, so the watch shows the same palettes at the same hours with nothing to do.
- If your weather came from OpenWeatherMap or WeatherAPI.com, it comes from Open-Meteo after this update, with nothing to do. To keep your source, install the Weather Enhanced plugin, enter your key in its settings, and pick Pebble App: Preferred Source as the Data Source. The key saved in the watchface is cleared the next time you save your settings.

## [1.2.1] - 2026-12-16

### Fixed

- Fixed the right side of the night sky having no stars on Shoreline and Treeline on the Pebble Round 2.
- Fixed rain and snow falling in clumps, most of all on the Pebble Round 2.
- Fixed the overcast clouds on Skyline and the landmarks being cut off by the status bar, and touching the summit of Mount Fuji.
- Fixed the gulls on Shoreline flying through the clouds on an overcast day, most of all on the Pebble Round 2.
- Fixed the fog stopping partway across the Pebble Round 2, and the trees at the edges of Niagara Falls being cut off there.
- Fixed Skyline's lamp reflections starting above the water.
- Fixed Skyline's buoy and Niagara's barrel holding still in an animation on the Pebble Round 2. They now bob.
- Fixed the settings page's descriptions of the AM/PM, Quiet Time, and connection icons.

## [1.2.0] - 2026-11-23

### Added

- Added seven landmark scenes: Mount Fuji, Giza, Half Dome, Uluru, Niagara Falls, Table Mountain, and Monument Valley. On the Pebble Round 2 each one carries the temperature on part of the scene, such as a boat's sail or a roadside sign.
- Added an Animation setting that plays a short burst of the scene when you open the watchface, and when you flick your wrist or raise it to look, whichever you pick. It is off by default and stays still during Quiet Time or on a low battery.

### Changed

- Changed how the weather is drawn on every scene. Rain and snow fall from under fuller clouds, and a thunderstorm strikes three bolts.
- Changed the heart rate on the Pebble Time 2 to update at most every ten seconds during a workout, which saves battery.
- Changed the chimney smoke on Treeline to have a thin outline, so it shows against the night sky.
- Changed the Forest palette's daytime outlines on Ridgeline and Shoreline to black, so they stand out against the pale sky.
- Changed the status bar on Ridgeline to light grey under the Mono palette by day, to match the other scenes.

### Fixed

- Fixed the stats row's icons and numbers coming apart when the heart rate came or went.
- Fixed the battery gauge taking its colour from the Scene Palette rather than the palette on screen, so it could turn red under Mono.
- Fixed the passing cloud on the Pebble Round 2 stopping halfway across the sky, and on Skyline running off the left edge after sunrise or sunset.

## [1.1.2] - 2026-11-20

### Changed

- Changed the list of supported plugins on the settings page to say "this face" rather than "this watchface".
- Changed the settings page to carry only the palette pictures for your own watch, which makes it over a third smaller.

### Notes

- This release lists Pebble Health among the watchface's permissions, with the reason "To show your Pebble Health readings". If the Pebble app is set to ask before older apps use permissions, it asks you once after the update to allow health.

## [1.1.1] - 2026-11-14

### Fixed

- Fixed installing or updating the watchface asking for every permission at once, which held the weather until you answered. Each permission now says what it is for, and is asked for when it is first needed.
- Fixed the settings page showing Location Settings above Weather. It now sits straight under Weather, so picking a weather plugin hides it right below.

## [1.1.0] - 2026-11-13

### Added

- Added a Pebble App: Preferred Source choice to the weather Data Source, which shows the weather for the first location in the Pebble app's weather settings. While it is picked, the units and location come from the plugin, and the watchface's own unit and location settings are hidden.
- Added a list on the settings page of the Pebble app plugins this watchface works with, each with the version that has been tested.

### Changed

- Changed a weather source you have never picked to start on Pebble App: Preferred Source when a plugin on your phone serves it. A source you already picked stays as it is.
- Changed the weather API Key to show only for OpenWeatherMap and WeatherAPI.com, the two sources that need one.
- Changed the weather API Key to keep a key for each source. Switching between OpenWeatherMap and WeatherAPI.com shows that source's own key, and switching back no longer needs the key pasted again.
- Changed the settings page to carry its own hand lettering, so it draws in Patrick Hand without a connection and needs no font site allowed in the Pebble app.

### Fixed

- Fixed the weather fetching twice each time the watchface starts.
- Fixed the settings page opening on a numbered Date Format while the watch wrote the date in words, until you saved one. Saving without touching it switched the date to numbers.
- Fixed the settings page showing extra space under and beside its controls in the Pebble app on Android while plugins are on.
- Fixed the Save button on the settings page turning bright orange while you hold it.

### Notes

- This release needs watch firmware 4.44.3 or later. On older firmware the watch lists Sketchbook Horizon as incompatible until it updates.
- The Pebble App: Preferred Source choice needs plugins turned on in the Pebble app under Settings, Plugins.
- Pebble app plugins, including my Weather Enhanced, work the same way as the weather sources on this settings page. If the Pebble app makes plugins the default, these sources may be phased out in a later release.
- The first time the watchface starts after this update, your phone sends your settings to the watch once more. Nothing needs doing.

## [1.0.0] - 2026-10-16

### Added

- First release of the Sketchbook Horizon watchface.

### Notes

Sketchbook Horizon brings the four separate Ridgeline, Shoreline, Skyline, and Treeline faces together into one. For the history of those faces, see their changelogs below.

- [Ridgeline](../../archive/sketchbook/ridgeline/CHANGELOG.md)
- [Shoreline](../../archive/sketchbook/shoreline/CHANGELOG.md)
- [Skyline](../../archive/sketchbook/skyline/CHANGELOG.md)
- [Treeline](../../archive/sketchbook/treeline/CHANGELOG.md)
