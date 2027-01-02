# Changelog - Sidereel

All notable changes to the Sidereel watchface are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [3.2.0] - 2027-01-01

### Added

- Added eleven reel styles on the Look page beside Film, from Tape Measure to Flight Tape.
- Added a Signature theme, which colours the reel, pointer, and panels to suit the reel style.
- Added Rest on Low Battery, which pauses the reel's scroll at 20% battery or less.

### Changed

- Changed the reel to hold still during Quiet Time, as the watch asks.

### Fixed

- Fixed the settings page showing a red pointer and white reel in the Mono themes. Only the panels had turned mono.

## [3.1.0] - 2026-12-31

### Added

- Added a picture of your layout in each theme to the theme buttons on the Look page, and a sample panel in the picked header font and panel corners at the top of the Style card.
- Added a line under a panel's move arrows on the settings page saying why they are greyed out when no spot beside it is free.
- Added a line under an unassigned complication saying where to assign it.
- Added Clear All beside Add Panels on the settings page, which takes every panel off the open layout, with Undo.

### Changed

- Moved Custom Face Colours and the hour pointer's icon switches to a Face card of their own on the Look page.
- Put the layout starters on the settings page under a Start Fresh heading, which says a starter keeps the layout's name.
- Put Replace With first on an empty layout in the Layouts sheet, with Name and Use For greyed out until something is on it.
- Made Clear in the Layouts sheet empty the layout whole, taking its name and its Night and Quiet Time jobs too. It is greyed out on the Day layout.
- Put Date Format ahead of Time Format in the Clock settings, with fuller help lines.
- Changed a panel for an unassigned complication to read UNASSIGNED on the watch, in place of NOT AVAILABLE.
- Moved the Animations card on the Settings page to between Health and Bluetooth.
- Renamed Reduce Motion to Animations, a switch that is on while the reel scrolls. Your choice carries over.

### Fixed

- Fixed the Date panel putting the month first in the narrow corners on Pebble Round 2 when your date format is all numbers with the day first, such as 18.06.2026.
- Fixed the settings page wearing Gridlock's orange. It is now red, black, and white to match the hour pointer.
- Fixed the weather units and location vanishing without a word when Pebble App is the data source. A line now says the weather follows the Pebble app's weather settings.
- Fixed a long Plugin panel reading, such as a Bitcoin price, being cut off with dots on a small panel. It now steps down a size to fit, and drops its unit if it still runs long.
- Fixed the Plugin panel editor offering the Pebble app's Preferences plugin, whose units and weather places only repeat your own settings. A panel already made from it keeps its reading.
- Fixed a panel with its border off and a background colour looking like it had a border in that colour. The background now stops where the border would be, on the watch and on the settings page.
- Fixed the ⋯ menu on a low Plugin panel card opening under the bottom bar or behind an Undo message.
- Fixed the settings page on a phone turned on its side, where the pinned watch, sheets, and panel editor left too little room.
- Fixed Back from a new Plugin panel saving it without a word. A message now says so, with Undo, and an old message no longer covers a sheet as it opens.
- Fixed a long picked city pushing Clear onto a line of its own. The city now sits under the row's name, with Clear beside it.
- Tidied the settings page's spacing, from the top bar's buttons and the Synced block to a lone filter chip stretching across its row.
- Fixed layout names losing their second word on the Layouts sheet, and a new Plugin panel offering Save & Place with no free spot.
- Fixed a setup code from another watchface, such as LCARS, being taken as a layout and leaving a stray panel on it. It is now refused.

## [3.0.1] - 2026-12-27

### Fixed

- Fixed the weather Data Source missing from the browser settings page, which left it out of backups made there. Nothing changes on the watch.

## [3.0.0] - 2026-12-27

### Added

- Added Plugin panels. Build your own panels from any plugin on your phone or your Pebble app complications, with gauges and goals, and share them with others.
- Added Plugin panels to the settings site. Make one from any plugin on the Pebble app store, or paste the link of one the site does not list, then bring it to your phone with Export All or a backup.
- Added colours of its own for every panel, background included, so panels that shared one set, such as the progress panels, can now differ. Each starts from the colours it shared.
- Added a full backup at the foot of the Settings page. Export every layout, colour, and setting as text, and import it on any phone, picking which parts to take.
- Added your colours and theme to the panel pictures on the settings page, so each one looks as it does on your watch.
- Added a wide layout to the settings page for tablets and computers, with the watch beside the page on every tab.

### Changed

- Changed the settings page to a new one that saves as you go and shows each change on the watch as you make it, with no Save button. Colours set on Look reach the watch a few seconds after you stop editing.
- Changed Look colours to show on every layout in every theme, so the Custom theme is gone.
- Renamed the Mono (White on Black) and Mono (Black on White) themes to Mono Dark and Mono Light.
- Renamed the Battery Battery panel to Watch & Phone Battery.
- Changed the settings page to link the weather plugin from the Weather section, so the list of supported plugins at the bottom is gone.
- Changed the scrolling minutes to use less battery. Only the part of the screen that moves is redrawn.

### Fixed

- Fixed dashes, minus signs, superscripts, and joined letters such as ﬁ showing as question marks in place names. They now show as the nearest plain letters.
- Fixed Phone Battery reading PLUGINS OFF, after a switch the Pebble app no longer has. It now reads NO SOURCE while the Pebble app's Phone plugin is disabled or missing.

### Notes

- The Custom theme is gone, and a layout on it changes to Mono Dark with its colours kept. Colours now show in every theme, so a panel coloured under Custom that also sits on another layout shows those colours there too. If one of those layouts uses a light theme, check it after updating, since white text picked for a dark Custom theme won't show on a white background. Change that panel's colours on Look to fix it. Old Custom colours on panels that only sat on other layouts, where they never showed, are left off, and the settings page offers to bring them back the first time it opens.

## [2.0.0] - 2026-12-21

### Added

- Added support for the Pebble Round 2. The day track runs around the rim, the panels follow its curve, and the layout builder shows your layout as the round watch draws it.
- Added 120 min to the Activity Goal, and 120, 130, and 140 bpm to the Heart Rate Limit.
- Added a theme to each layout, so the night or Quiet Time one can look different from the day one.
- Added Undo to the layout builder, which brings your layout back after Clear, a starter layout, or an import.

### Changed

- Changed your saved layouts to a list, each with a picture, a name, and buttons to copy or remove it. The Theme setting moved there from Appearance.
- Changed the settings page to be easier to read, with clearer wording, bigger text, fewer boxes, new icons for the panel groups, and each panel's name under its picture. Layout now comes first.
- Moved Reduce Motion to its own Animation section, and Show Connection Icon to Appearance.
- Dropped OpenWeatherMap and WeatherAPI.com as weather sources. The Weather Enhanced plugin offers both, and the settings page points to it.

### Fixed

- Fixed an import with no panels in it emptying your layout. The box now stays open and says so.

### Notes

- If your weather came from OpenWeatherMap or WeatherAPI.com, it comes from Open-Meteo after this update. To keep your source, install the Weather Enhanced plugin, enter your key in its settings, and pick Pebble App: Preferred Source as the Data Source. The key you had saved in the face is cleared the next time you save your settings.

## [1.8.0] - 2026-12-18

### Added

- Added Wind Direction to the Weather settings. Pick an arrow pointing where the wind comes from, one pointing where it is going, or compass letters such as NW.

### Changed

- Changed the wind arrow to a bolder one that is the same size in every direction.

### Fixed

- Fixed the wind arrow missing about half the time, with a plain wind icon in its place. In-between directions such as NNE had no arrow of their own.

## [1.7.0] - 2026-11-25

### Added

- Added Undo to the panel colour editor. Reset turns into Undo after you tap it, so a mis-tap no longer loses your colours.
- Added a note in the layout builder while Swap Day & Night Layouts is set to Never, since the Night layout only shows once that is on.

### Changed

- Changed the 2x2 Weather panel to draw its sky picture bigger, filling the space under the temperature.
- Changed a small panel with its header turned off to keep its icon level with the reading rather than down in the corner.

### Fixed

- Fixed a panel vanishing when you let go of it where it did not fit, or when the page scrolled partway through a drag. It now goes back where it was.
- Fixed pasting text with no colours in it into the colour editor's Import wiping your colours. The page now says so and leaves them as they were.
- Fixed panel headers losing letters or showing specks of noise after you changed the header font.
- Fixed a header such as Wind Speed being cut short in the wider header fonts when the panel had room for it.

## [1.6.2] - 2026-11-20

### Changed

- Changed the list of supported plugins on the settings page to say "this face" rather than "this watchface".

### Fixed

- Fixed a daily goal sometimes never buzzing on a day you met it. Yesterday's total could reach the watch just after midnight and count as today's goal already met.
- Fixed a goal buzzing hours after you met it, when the watchface opened before your activity had been read.

### Notes

- This release lists Pebble Health among the watchface's permissions, with the reason "To show your Pebble Health readings". If the Pebble app is set to ask before older apps use permissions, it asks you once after the update to allow health.

## [1.6.1] - 2026-11-14

### Fixed

- Fixed installing or updating the watchface asking for every permission at once, which held the weather until you answered. Each permission now says what it is for, and is asked for when it is first needed.

## [1.6.0] - 2026-11-13

### Added

- Added a Pebble App: Preferred Source choice to the weather Data Source, which shows the weather for the first location in the Pebble app's weather settings. While it is picked, the units and location come from the plugin, and the watchface's own unit and location settings are hidden. A weather plugin that serves the pressure, dew point, and UV fills those panels too.
- Added a list on the settings page of the Pebble app plugins this watchface works with, each with the version that has been tested.
- Added 1x2 and 2x2 Phone Battery panels showing your phone's battery beside a gauge, the way the Battery panel shows the watch's. They need plugins turned on in the Pebble app, say PLUGINS OFF while they are off, and show two dashes while your phone is away.
- Added a 1x2 Battery Battery panel showing your watch's battery and your phone's side by side. The phone's half needs plugins turned on in the Pebble app, says OFF while they are off, and shows two dashes while your phone is away.
- Added a warning under the watch in Layout when a panel you placed needs a Pebble app plugin that your phone has turned off or does not have. It says what to turn on or get in the Pebble app.
- Added a Reduce Motion setting, which shows each new minute straight away rather than scrolling the reel to it.

### Changed

- Changed the settings page to shorter headings and plainer wording, with Weather Location now below Weather.
- Changed Alternate Time Zone to sit under Clock rather than with the weather location.
- Changed the weather API Key to show only for OpenWeatherMap and WeatherAPI.com, the two sources that need one.
- Changed Fall Back to Manual Location to show only while Use Phone GPS is on.
- Changed a weather source you have never picked to start on Pebble App: Preferred Source when a plugin on your phone serves it. A source you already picked stays as it is.
- Changed the settings page buttons and tabs to be easier to tell apart from the rest of the page. Everything you can tap has a brighter edge, and the hints under each part are easier to read.
- Changed the weather API Key to keep a key for each source. Switching between OpenWeatherMap and WeatherAPI.com shows that source's own key, and switching back no longer needs the key pasted again.
- Changed the weather to catch up as soon as your phone comes back after being away, rather than at the next refresh.
- Changed the four face colours and their reset button to show only while Set Face Colours Yourself is on.

### Fixed

- Fixed the weather fetching twice each time the watchface starts.

### Notes

- The Pebble App: Preferred Source choice needs plugins turned on in the Pebble app under Settings, Plugins.
- Pebble app plugins, including my Weather Enhanced, work the same way as the weather sources on this settings page. If the Pebble app makes plugins the default, these sources may be phased out in a later release.

## [1.5.0] - 2026-11-05

### Changed

- Changed the Health settings to sit under Activity, Sleep, Heart, and Goal Alerts headings.

### Notes

- This release needs watch firmware 4.44.3 or later. On older firmware the watch lists Sidereel as incompatible until it updates.

## [1.4.0] - 2026-10-26

### Added

- Added a Colour All Panels button to the appearance editor that sets a colour on every panel at once.

### Changed

- Changed the layout editor to list its panels one group at a time, such as Weather or Health, with bigger pictures.
- Changed the layout editor's Import / Export and Clear buttons to sit beside the watch, out of the way of a drag.

## [1.3.0] - 2026-10-19

### Added

- Added 1x2 and 2x2 Year Progress, Day Progress, Hour Progress, and Week Progress panels showing how far through each you are, as a percent over a progress bar. The 2x2 also says where you are, such as day 195 of 365. The week starts on the first day of the week you picked in settings. Thanks to @SlyeghtlyRye for building them.
- Added 1x2 Step Goal, Distance Goal, Calorie Goal, Sleep Goal, and Activity Goal panels showing your reading with a bar filling toward your goal.

### Changed

- Changed the settings page to hide options that do nothing with your current choices, such as the custom goal vibration unless Goal Met Vibration is Custom, or the night start and end times while the layouts never swap.
- Changed the order of the panels in the layout editor and the appearance editor so related ones sit together, such as each goal panel beside its health panel.

### Fixed

- Fixed the Next Moon panel missing from the appearance editor, so its header and border could not be turned off.

## [1.2.4] - 2026-10-12

### Fixed

- Fixed Hourly Vibration buzzing twice when you return to the watchface in the first minute of the hour.
- Fixed the Custom Vibe Pattern box on the settings page taking more than the 120 characters the watch keeps.
- Fixed a reset or reinstalled watch staying on the default settings until you pressed Save. Its weather also stopped refreshing when due.
- Fixed a second clock showing the wrong hour for a while after its city changed its clocks.
- Fixed the settings page describing Fallback to Manual Location wrongly. It only applies when Enable Phone GPS is on but cannot find you.

## [1.2.3] - 2026-09-27

### Fixed

- Fixed the settings page stopping after the Layout description, leaving out the layout editor and every setting below it.

## [1.2.2] - 2026-09-27

### Fixed

- Fixed the temperature showing the old number with the new unit, such as 23F for 23°C, after switching units while the phone was offline, when a refresh already under way finished just after, on the first save after installing, or after the Pebble app's data was cleared.
- Fixed your settings sometimes not coming back after an update, leaving the defaults until the Pebble app restarted. Going back to an older version could leave the defaults for good.
- Fixed Goal Met Vibration still buzzing after it was set back to None.
- Fixed the heart rate graph drawn just after installing being shifted back in time.
- Fixed rain chance and UV showing 0 where the weather service had no reading for them. They show a dash instead.
- Fixed the Pressure panel reading far too low with Open-Meteo, the default weather provider, the higher you live. It now shows sea level pressure like the other providers.
- Fixed the sun panels when sunset falls after midnight, as in a northern summer. Daylight read as night, and the countdown to sunrise showed hours that were already daylight.
- Fixed the Next Moon panel jumping to 29 days partway through the night of a new or full moon.
- Fixed the Alternate Time Zone list on the settings page opening again after you picked a zone, where a stray tap could change your pick.
- Fixed the UTC offset shown for a zone on the settings page sometimes reading a minute short. Typing an offset such as UTC+5 also showed a name that read as UTC-5.
- Fixed a second finger on the screen moving or dropping the panel you were dragging in the layout editor.
- Fixed a city typed on the settings page and saved without tapping one of the suggestions being lost. The settings page now asks you to pick a place from the list.
- Fixed the Steps Graph bars shifting by an hour on the days the clocks change, with the current hour's bar near empty or doubled. An hour the clocks went back through could also read empty after the face reopened.
- Fixed clearing the alternate time zone on the settings page leaving the old city on the watch. The panel now shows dashes whenever no zone is picked.
- Fixed the wind reading 0 km/h rather than a dash when OpenWeatherMap had no wind reading.
- Fixed the heart rate graph freezing for up to an hour after the watch's clock was set back. Coming back from a watchapp also left a gap for the time you were away, or a blank graph after an hour.
- Fixed the weather showing clear skies when Open-Meteo, the default weather provider, had no reading for the current conditions.
- Fixed the steps showing 0 with Health turned off. They show dashes until there is a reading.
- Fixed sunrise and sunset, and what follows them, showing hours off when the weather location is in another time zone. Today's high, low, and rain chance could also come from the day before or after.
- Fixed yesterday's high, low, UV, and rain chance staying on the watch as today's when part of the weather refresh kept failing.
- Fixed the weather retrying when the key was wrong or out of calls, or no location was set, which used up more of the key's calls.
- Fixed the weather being fetched twice on every refresh, which used up a weather key's calls twice as fast.
- Fixed the weather readouts sometimes staying on dashes for up to half an hour after the watchface started.

### Notes

- This release clears the saved weather once. The weather readouts show dashes until the first refresh after the update, and nothing needs doing to bring them back.

## [1.2.1] - 2026-09-22

### Changed

- Changed the wording in the Clay layout builder.
- A new install now starts with no Alternate Time Zone rather than London, reading UTC until you pick a city.
- The prompt to pick a city again now stands out as a boxed note rather than a loose line of text.

### Fixed

- Fixed the Day, Night and Quiet Time pickers in the Clay layout builder being squeezed thin. Each caption now sits above its picker.
- Fixed inconsistent wording and spacing through the Clay settings page, including notes that named panels Sidereel does not have.
- Fixed the Alternate Time Zone opening empty on the settings page while the watch still showed the old zone. The place name now comes back from the watch.
- Fixed a settings page with no city chosen dropping the Alternate Time Zone to UTC under a bare TZ heading.
- Fixed a city picked for the Alternate Time Zone saving as UTC when the page was saved straight away or with no connection.
- Fixed your settings being replaced by the defaults after installing a new version.

## [1.2.0] - 2026-09-20

### Added

- Added a Quiet Time layout that takes over whenever the watch is on Quiet Time, and wins over the night layout. Leave it on None and nothing changes.
- Added a fifth slot to the layout library, so there is one more grid to keep a design in.
- Added time zones to the Alternate Time Zone picker, so UTC, a zone name such as Europe/London, or an offset like UTC+05:30 can be picked as well as a city.

### Fixed

- Fixed the night layout never taking effect. The settings page offered a Night picker and a schedule, but the watchface had nowhere to keep either.
- Fixed the layouts you build being forgotten. Only the one on screen was kept, so the rest were gone the next time you opened the settings.

## [1.1.2] - 2026-09-18

### Changed

- The Alternate Time Zone now follows daylight saving, so a city picked in winter keeps the right time through the summer. A city picked before this version has no saved time zone, so the settings page asks you to pick it again.
- Weather from OpenWeatherMap arrives sooner, since its extra readings are now fetched at the same time rather than after it. The extra readings still arrive when the OpenWeatherMap key is rejected.
- The download is smaller. It no longer carries the phone code for stocks and calendars, which Sidereel never shows.

### Fixed

- Fixed weather getting stuck until the Pebble app was restarted after an update failed to reach the watch.
- Fixed the watch starting a new weather fetch every time it asked again while one was already running.
- Fixed every settings save fetching fresh weather, even when nothing that affects the weather had changed.
- Fixed drizzle showing the N/A icon with OpenWeatherMap.
- Fixed a weather panel added while the watchface was running getting no data until it was restarted.

## [1.1.1] - 2026-09-07

### Fixed

- Fixed the bell on the Next Alarm panel turning grey when no alarm was scheduled. It now keeps the panel's colour in every theme, matching the time shown beside it.

## [1.1.0] - 2026-09-06

### Added

- Added a Next Alarm panel at both panel sizes. It shows when your next alarm goes off, and the larger size also counts down how long you have left. The panel reads the alarm straight off the watch, so nothing needs setting up.

## [1.0.1] - 2026-08-09

### Fixed

- Fixed preset buttons showing wrong labels and stale module data in the layout builder.

## [1.0.0] - 2026-08-09

### Added

- First release of the Sidereel watchface.