# Changelog - Gridlock

All notable changes to the Gridlock watchface are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [3.1.0] - 2026-12-31

### Added

- Added a picture of your layout in each theme to the theme buttons on the Look page, and a sample panel in the picked header font and panel corners at the top of the Style card.
- Added a line under a panel's move arrows on the settings page saying why they are greyed out when no spot beside it is free.
- Added a line under an unassigned complication saying where to assign it.
- Added Clear All beside Add Panels on the settings page, which takes every panel off the open layout, with Undo.

### Changed

- Put the layout starters on the settings page under a Start Fresh heading, which says a starter keeps the layout's name.
- Renamed the HRV settings heading to Heart Rate Variability, and each HRV limit's help now names its column on the HRV Tuning panel.
- Made the Skip at Start help say that KEPT on the HRV Tuning panel counts each reading out of 100.
- Put Replace With first on an empty layout in the Layouts sheet, with Name and Use For greyed out until something is on it.
- Made Clear in the Layouts sheet empty the layout whole, taking its name and its Night and Quiet Time jobs too. It is greyed out on the Day layout.
- Put Date Format ahead of Time Format in the Clock settings, with fuller help lines.
- Changed a panel for an unassigned complication to read UNASSIGNED on the watch, in place of NOT AVAILABLE.

### Fixed

- Fixed the Date panel putting the month first in the narrow corners on Pebble Round 2 when your date format is all numbers with the day first, such as 18.06.2026.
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

- Added Plugin panels. Build them from any plugin on your phone or your Pebble app complications, at any size on both watches, give their numbers a gauge or a goal bar, and share them as text.
- Added Plugin panels to the settings site. Make one from any plugin on the Pebble app store, or paste the link of one the site does not list, then bring it to your phone with Export All or a backup.
- Added colours of its own for every panel, background included, so panels that shared one set, such as the clock panels, can now differ. Each starts from the colours it shared.
- Added a full backup at the foot of the Settings page. Export every layout, colour, and setting as text, and import it on any phone, picking which parts to take.
- Added your colours and theme to the panel pictures on the settings page, so each one looks as it does on your watch.
- Added a wide layout to the settings page for tablets and computers, with the watch beside the page on every tab.

### Changed

- Changed the settings page to a new one that saves as you go and shows each change on the watch as you make it, with no Save button. Colours set on Look reach the watch a few seconds after you stop editing.
- Changed Look colours to show on every layout in every theme, so the Custom theme is gone.
- Renamed the Mono (White on Black) and Mono (Black on White) themes to Mono Dark and Mono Light.
- Renamed the Battery Battery panel to Watch & Phone Battery.
- Changed the settings page to link each plugin from its own section, so the list of supported plugins at the bottom is gone.
- Changed the panels to use a little less battery. Each minute now redraws only the panels that changed.

### Fixed

- Fixed dashes, minus signs, superscripts, and joined letters such as ﬁ showing as question marks in calendar titles, track names, and place names. They now show as the nearest plain letters.
- Fixed Now Playing and Phone Battery reading PLUGINS OFF, after a switch the Pebble app no longer has. They now read NO SOURCE while no plugin on your phone serves them, or for Now Playing while the Music permission is not allowed.
- Fixed the Steps Graph's hourly bars freezing on the Pebble Round 2 once the watchface had been running a while, with the missing steps piling into the current hour's bar.

### Notes

- The Custom theme is gone, and a layout on it changes to Mono Dark with its colours kept. Colours now show in every theme, so a panel coloured under Custom that also sits on another layout shows those colours there too. If one of those layouts uses a light theme, check it after updating, since white text picked for a dark Custom theme won't show on a white background. Change that panel's colours on Look to fix it. Old Custom colours on panels that only sat on other layouts, where they never showed, are left off, and the settings page offers to bring them back the first time it opens.

## [2.0.0] - 2026-12-21

### Added

- Added support for the Pebble Round 2. The panels follow the curve of the watch, and the layout builder shows your layout as the round watch draws it.
- Added a 2x4 Weather Now panel with the temperature, feels like, high and low, humidity, wind, and UV index together.
- Added a 2x4 Daily Goals panel that shows your steps, calories, and active minutes filling toward their goals.
- Added 120 min to the Activity Goal, and 120, 130, and 140 bpm to the Heart Rate Limit.
- Added a theme to each layout, so the night or Quiet Time one can look different from the day one.

### Changed

- Changed your saved layouts to a list, each with a picture, a name, and buttons to copy or remove it. The Theme setting moved there from Appearance.
- Changed the settings page to be easier to read, with clearer wording, bigger text, fewer boxes, new icons for the panel groups, and each panel's name under its picture.
- Changed the 1x4 Next Event and Timeline panels to list your next two events when their header is turned off.
- Changed the calendar panels to read only from the Pebble app's calendar plugin, so they need plugins turned on. The iCal link setting is gone.
- Changed the stock panels to read only from a stock plugin, such as Stocks + Crypto, so they need plugins turned on. The stock source, key, and symbol settings are gone.
- Dropped OpenWeatherMap and WeatherAPI.com as weather sources. The Weather Enhanced plugin offers both, and the settings page points to it.

### Notes

- If you used an iCal link, paste it into the Calendar Enhanced + iCal plugin to keep those events on your calendar panels. The Plugins This Face Supports panel on the settings page links it. Until a calendar plugin reaches the face, the calendar panels keep the events they already had, and those drop off as they pass. The link you had saved in the face is cleared the next time you save your settings.
- If you used the stock panels, install the Stocks + Crypto plugin and enter your symbols, and any key, in its settings. Until then the first slot reads NO PLUGIN.
- If your weather came from OpenWeatherMap or WeatherAPI.com, it comes from Open-Meteo after this update. To keep your source, install the Weather Enhanced plugin, enter your key in its settings, and pick Pebble App: Preferred Source as the Data Source. The key you had saved in the face is cleared the next time you save your settings.

## [1.11.0] - 2026-12-18

### Added

- Added Wind Direction to the Weather settings. Pick an arrow pointing where the wind comes from, one pointing where it is going, or compass letters such as NW.

### Changed

- Changed the wind arrow to a bolder one that is the same size in every direction.

### Fixed

- Fixed the wind arrow missing about half the time, with a plain wind icon in its place. In-between directions such as NNE had no arrow of their own.

## [1.10.0] - 2026-11-25

### Added

- Added Undo to the layout builder, which brings your layout back after Clear, a preset, or an import. Reset in the panel colour editor turns into Undo the same way.
- Added a note in the layout builder while Swap Day & Night Layouts is set to Never, since the Night layout only shows once that is on.

### Changed

- Changed the 2x2 Weather panel to draw its sky picture bigger, filling the space under the temperature.
- Changed a small panel with its header turned off to keep its icon level with the reading rather than down in the corner.
- Changed the Timeline panel with its header turned off to list a fourth event in the room the header leaves.

### Fixed

- Fixed a panel vanishing when you let go of it where it did not fit, or when the page scrolled partway through a drag. It now goes back where it was.
- Fixed pasting text with no panels or colours in it into Import wiping your layout or colours. The page now says so and leaves them as they were.
- Fixed panel headers losing letters or showing specks of noise after you changed the header font.
- Fixed a header such as Wind Speed being cut short in the wider header fonts when the panel had room for it.

## [1.9.2] - 2026-11-20

### Changed

- Changed the calendar plugin's name in the list of supported plugins to Calendar Enhanced + iCal, its new name in the Pebble app store.
- Changed the list of supported plugins on the settings page to say "this face" rather than "this watchface".

### Fixed

- Fixed a daily goal sometimes never buzzing on a day you met it. Yesterday's total could reach the watch just after midnight and count as today's goal already met.
- Fixed a goal buzzing hours after you met it, when the watchface opened before your activity had been read.

### Notes

- This release lists Pebble Health among the watchface's permissions, with the reason "To show your Pebble Health readings". If the Pebble app is set to ask before older apps use permissions, it asks you once after the update to allow health.

## [1.9.1] - 2026-11-14

### Fixed

- Fixed installing or updating the watchface asking for every permission at once, which held the weather, calendar, and stocks until you answered. Each permission now says what it is for, and is asked for when it is first needed.

## [1.9.0] - 2026-11-13

### Added

- Added a Pebble App: Preferred Source choice to the weather Data Source, which shows the weather for the first location in the Pebble app's weather settings. While it is picked, the units and location come from the plugin, and the watchface's own unit and location settings are hidden. A weather plugin that serves the pressure, dew point, and UV fills those panels too.
- Added a Pebble App: Preferred Source choice for the calendar, under a new Calendar Source setting, which shows the events from the calendars switched on in the Pebble app's calendar settings in place of an iCal link.
- Added a list on the settings page of the Pebble app plugins this watchface works with, each with the version that has been tested.
- Added a Pebble App: Preferred Source choice to the stock Data Source, which shows the quotes from a stock plugin you install from the Pebble app store. The plugin keeps its own tickers, and the Stock and Watchlist panels show its first four. While no stock plugin is installed, the choice says so and where to get one.
- Added a Paid Plan switch under the stock API Key. Turn it on if your key is on a paid plan, so Gridlock fetches on your watch's interval rather than holding to the free plan's limits.
- Added a Skip at Start setting under HRV, which sets how many gaps between heartbeats each reading leaves out at the start while the sensor settles. The HRV Tuning panel shows the count in use along its bottom line.
- Added 1x2 and 2x2 Phone Battery panels showing your phone's battery beside a gauge, the way the Battery panel shows the watch's. They need plugins turned on in the Pebble app, say PLUGINS OFF while they are off, and show two dashes while your phone is away.
- Added a 1x2 Battery Battery panel showing your watch's battery and your phone's side by side. The phone's half needs plugins turned on in the Pebble app, says OFF while they are off, and shows two dashes while your phone is away.
- Added 1x4 and 2x4 Now Playing panels showing the song playing on your phone with its album art. The 2x4 adds whether it is playing or paused. They need plugins turned on in the Pebble app and say PLUGINS OFF while they are off. On an iPhone they wait for a music plugin, since the Pebble app has none built in there.
- Added a warning under the watch in Layout when a panel you placed needs a Pebble app plugin that your phone has turned off or does not have. It says what to turn on or get in the Pebble app.

### Changed

- Changed the settings page to follow the order you set the watchface up in, starting with Layout, and moved Analog Clock Style into Appearance. The wording throughout is shorter and plainer.
- Changed Alternate Time Zone to sit under Clock rather than with the weather location.
- Changed the weather API Key to show only for OpenWeatherMap and WeatherAPI.com, the two sources that need one.
- Changed Fall Back to Manual Location to show only while Use Phone GPS is on.
- Changed a weather, stock, or calendar source you have never picked to start on Pebble App: Preferred Source when a plugin on your phone serves it. Without a stock plugin, stocks start on Yahoo, which needs no API key. A source you already picked, or a saved iCal link, stays as it is.
- Changed the settings page buttons and tabs to be easier to tell apart from the rest of the page. Everything you can tap has a brighter edge, and the hints under each part are easier to read.
- Changed the weather and stock API Key to keep a key for each source. Switching source shows that source's own key, and switching back no longer needs the key pasted again.
- Changed the weather, stocks, and calendar to catch up as soon as your phone comes back after being away, rather than at the next refresh.
- Changed a stock quote that timed out to show TIMEOUT rather than NET ERROR.

### Fixed

- Fixed a RATE LIMIT replacing the last good quotes. A refused ticker now keeps its last price until the source answers again.
- Fixed Alpha Vantage showing RATE LIMIT in most slots until the next evening. Its free key refuses calls less than a second apart, so Gridlock now asks for one ticker at a time.
- Fixed Twelve Data and Alpha Vantage running past their free plans' daily limits after quick saves or a restart partway through a fetch.
- Fixed Finnhub showing INVALID KEY for a ticker its free plan does not cover, such as ^GSPC, while the same key priced the others. It now shows NO ACCESS.
- Fixed Finnhub and Yahoo fetching twice on some launches.
- Fixed the stock panels keeping another source's quotes until the next day after restoring settings that changed the stock source.
- Fixed the stock Data Source describing Twelve Data as global. Its free key covers US markets, and a paid plan adds more than 20 others.
- Fixed the weather and calendar fetching twice each time the watchface starts.
- Fixed a stock quote whose answer was lost on the way back not counting against a free Twelve Data or Alpha Vantage key's daily limit. While your phone is offline, Gridlock now tries one ticker at a time and waits longer between tries.

### Notes

- The Pebble App: Preferred Source choices need plugins turned on in the Pebble app under Settings, Plugins.
- Pebble app plugins, including my Stocks + Crypto, Calendar + iCal, and Weather Enhanced, work the same way as the weather, stock, and calendar sources on this settings page. If the Pebble app makes plugins the default, these sources may be phased out in a later release.

## [1.8.0] - 2026-11-05

### Added

- Added 1x2 HRV, HRV Trend, and Night HRV panels, which show heart rate variability in ms: how much the gap between your heartbeats changes, a number that tends to rise when you are rested. The watch only measures it every few minutes while an HRV panel is on a layout, and a nap stays out of Night HRV.
- Added 2x2 HRV History and Still vs Walking panels, showing the last two hours of HRV readings and the latest one taken still, busy, and walking.
- Added 1x4 and 2x4 HRV Today panels charting today's HRV by the hour. The 2x4 adds the day's low, average, and high and the latest reading.
- Added a 2x2 Heart panel with your heart rate, its range over the last hour, a line of that hour, and your HRV.
- Added a 2x4 HRV Tuning panel that lists each reading with how much you moved, your steps, and whether it counted, so you can set the HRV settings from your own numbers.
- Added HRV Readings, Still Up To, and Walking From settings, which decide whether a reading taken while busy or walking counts toward HRV.
- Added 1x4 and 2x4 BPM Today panels charting your heart rate through the day by the hour. The 2x4 adds the day's low, average, and high and your heart rate now.

### Changed

- Changed the Health settings to sit under Activity, Sleep, Heart, and Goal Alerts headings.

### Notes

- This release needs watch firmware 4.44.3 or later. On older firmware the watch lists Gridlock as incompatible until it updates.

## [1.7.0] - 2026-10-26

### Added

- Added a Colour All Panels button to the appearance editor that sets a colour on every panel at once.

### Changed

- Changed the layout editor to list its panels one group at a time, such as Weather or Health, with bigger pictures.
- Changed the layout editor's Import / Export and Clear buttons to sit beside the watch, out of the way of a drag.

## [1.6.0] - 2026-10-19

### Added

- Added 1x2, 2x2, and 1x4 Year Progress, Day Progress, Hour Progress, and Week Progress panels showing how far through each you are, as a percent over a progress bar. The 2x2 also says where you are, such as day 195 of 365. The week starts on the first day of the week you picked in settings. Thanks to @SlyeghtlyRye for building them.
- Added 1x2 and 1x4 Step Goal, Distance Goal, Calorie Goal, Sleep Goal, and Activity Goal panels showing your reading with a bar filling toward your goal.

### Changed

- Changed the settings page to hide options that do nothing with your current choices, such as the stock API key when Yahoo is picked, or the custom goal vibration unless Goal Met Vibration is Custom.
- Changed the order of the panels in the layout editor and the appearance editor so related ones sit together, such as each goal panel beside its health panel.
- Changed the Creator layout preset to show the Status panel in place of Battery.

### Fixed

- Fixed a full battery on the Status panel leaving a strip of empty casing at the end.
- Fixed the Next Moon panel missing from the appearance editor, so its header and border could not be turned off.

## [1.5.1] - 2026-10-12

### Fixed

- Fixed the calendar panels showing a meeting that had already finished until the next calendar refresh.
- Fixed Hourly Vibration buzzing twice when you return to the watchface in the first minute of the hour.
- Fixed the Custom Vibe Pattern box on the settings page taking more than the 120 characters the watch keeps.
- Fixed a reset or reinstalled watch staying on the default settings until you pressed Save. Its weather, stocks, and calendar also stopped refreshing when due.
- Fixed a second clock showing the wrong hour for a while after its city changed its clocks.
- Fixed the settings page describing Fallback to Manual Location wrongly. It only applies when Enable Phone GPS is on but cannot find you.

## [1.5.0] - 2026-09-27

### Added

- Added support for stock symbols outside the US, indexes, and currency pairs, such as 7203.T, ^GSPC, EURUSD=X, and BTC/USD. The watch shows the first 11 characters.

### Fixed

- Fixed the temperature showing the old number with the new unit, such as 23F for 23°C, after switching units while the phone was offline, when a refresh already under way finished just after, on the first save after installing, or after the Pebble app's data was cleared.
- Fixed your settings sometimes not coming back after an update, leaving the defaults until the Pebble app restarted. Going back to an older version could leave the defaults for good.
- Fixed Goal Met Vibration still buzzing after it was set back to None.
- Fixed the heart rate graph drawn just after installing being shifted back in time.
- Fixed rain chance and UV showing 0 where the weather service had no reading for them. They show a dash instead.
- Fixed iCloud Subscribe calendar links, the ones starting webcal://, never loading.
- Fixed the calendar no longer refreshing after its link was cleared while it was loading.
- Fixed the watchlist and calendar staying out of date when a settings change landed in the first second after the face opened.
- Fixed the calendar downloading your whole feed every 5 minutes, whatever Refresh Interval you picked. It now refreshes on your interval, which saves battery and data.
- Fixed the Pressure panel reading far too low with Open-Meteo, the default weather provider, the higher you live. It now shows sea level pressure like the other providers.
- Fixed the sun panels when sunset falls after midnight, as in a northern summer. Daylight read as night, and the countdown to sunrise showed hours that were already daylight.
- Fixed the Next Moon panel jumping to 29 days partway through the night of a new or full moon.
- Fixed the Alternate Time Zone list on the settings page opening again after you picked a zone, where a stray tap could change your pick.
- Fixed the UTC offset shown for a zone on the settings page sometimes reading a minute short. Typing an offset such as UTC+5 also showed a name that read as UTC-5.
- Fixed a second finger on the screen moving or dropping the panel you were dragging in the layout editor.
- Fixed a stock outside the US showing NET ERROR on Finnhub's free plan, which only covers US stocks. It now shows NO ACCESS, and so does a symbol outside your Twelve Data plan, which showed INVALID KEY.
- Fixed every settings save reloading the whole calendar.
- Fixed the calendar no longer updating when your feed held one event it could not read. That event is now left off.
- Fixed a city typed on the settings page and saved without tapping one of the suggestions being lost. The settings page now asks you to pick a place from the list.
- Fixed your old watchlist coming back after you changed your stock symbols, when the first fetch for the new ones failed or a fetch for the old ones answered late. Changing your calendar link could do the same with the old calendar's events.
- Fixed cancelled meetings still showing on the agenda and the Timeline.
- Fixed an emoji in an event title showing as two or more question marks and crowding out the rest of the title. It now shows as one question mark.
- Fixed the Steps Graph bars shifting by an hour on the days the clocks change, with the current hour's bar near empty or doubled. An hour the clocks went back through could also read empty after the face reopened.
- Fixed a moved meeting sometimes missing from the agenda when its series repeats many times a day, or after the series itself was changed.
- Fixed clearing the alternate time zone on the settings page leaving the old city on the watch. The panel now shows dashes whenever no zone is picked.
- Fixed the wind reading 0 km/h rather than a dash when OpenWeatherMap had no wind reading.
- Fixed a mistyped stock symbol using up a metered provider's calls for the day, one on every refresh.
- Fixed the heart rate graph freezing for up to an hour after the watch's clock was set back. Coming back from a watchapp also left a gap for the time you were away, or a blank graph after an hour.
- Fixed a missing reading from Open-Meteo, the default weather provider, showing as fog on the forecast or clear skies for the current weather. It now shows as unknown.
- Fixed the forecast panels showing hours already gone and yesterday as their first day when only the forecast part of a refresh failed, or when the forecast reached the watch late. They now start at the current hour and today.
- Fixed the steps showing 0 with Health turned off. They show dashes until there is a reading.
- Fixed an all-day event on a day the clocks change running an hour into the next day, or ending an hour early.
- Fixed the agenda dropping the evening of its last day, depending on the time of day the calendar refreshed.
- Fixed a moment without signal replacing your watchlist with NET ERROR in every slot until the next good refresh. The last good quotes stay, and they also stay through a problem on Twelve Data's side, which showed INVALID KEY. An error you need to fix, such as INVALID KEY, still shows.
- Fixed stocks not refreshing after the phone's clock was put back.
- Fixed the watchlist and calendar staying blank after the phone app's data was cleared, until the next refresh, or on Alpha Vantage until a weekday evening.
- Fixed sunrise and sunset, what follows them, and the forecast hours showing hours off when the weather location is in another time zone. Today's high, low, and rain chance could also come from the day before or after.
- Fixed yesterday's high, low, UV, and rain chance staying on the watch as today's when part of the weather refresh kept failing.
- Fixed the weather retrying when the key was wrong or out of calls, or no location was set, which used up more of the key's calls.
- Fixed the weather and the watchlist each being fetched twice on every refresh, which used up a weather key's or a stock provider's calls twice as fast.
- Fixed the weather readouts sometimes staying on dashes for up to half an hour after the watchface started.

### Notes

- This release clears the saved weather once. The weather readouts show dashes until the first refresh after the update, and nothing needs doing to bring them back.

## [1.4.1] - 2026-09-22

### Changed

- Changed the wording in the Clay layout builder.
- A new install now starts with no Alternate Time Zone rather than London, reading UTC until you pick a city.
- The prompt to pick a city again now stands out as a boxed note rather than a loose line of text.

### Fixed

- Fixed the Day, Night and Quiet Time pickers in the Clay layout builder being squeezed thin. Each caption now sits above its picker.
- Fixed inconsistent wording and spacing through the Clay settings page, including notes that named panels Gridlock does not have.
- Fixed the Alternate Time Zone opening empty on the settings page while the watch still showed the old zone. The place name now comes back from the watch.
- Fixed a settings page with no city chosen dropping the Alternate Time Zone to UTC under a bare TZ heading.
- Fixed a city picked for the Alternate Time Zone saving as UTC when the page was saved straight away or with no connection.
- Fixed a moved event replacing the same slot in every other repeating calendar event, and showing once for each of them.
- Fixed an older calendar load overwriting a newer one, such as the old feed showing after you changed the iCal address.
- Fixed the Gridlock app opening on placeholder weather until the next half hourly poll. It now asks for a reading as it opens.

## [1.4.0] - 2026-09-20

### Added

- Added a Quiet Time layout that takes over whenever the watch is on Quiet Time, and wins over the night layout. Leave it on None and nothing changes.
- Added a fifth slot to the layout library, so there is one more grid to keep a design in.
- Added time zones to the Alternate Time Zone picker, so UTC, a zone name such as Europe/London, or an offset like UTC+05:30 can be picked as well as a city.

### Fixed

- Fixed the Quiet Time readout showing the old state until the battery level or the Bluetooth connection happened to change.

## [1.3.2] - 2026-09-18

### Changed

- The Alternate Time Zone now follows daylight saving, so a city picked in winter keeps the right time through the summer. A city picked before this version has no saved time zone, so the settings page asks you to pick it again.
- Weather from OpenWeatherMap arrives sooner, since its extra readings are now fetched at the same time rather than after it. The extra readings still arrive when the OpenWeatherMap key is rejected.

### Fixed

- Fixed weather getting stuck until the Pebble app was restarted after an update failed to reach the watch.
- Fixed the watch starting a new weather fetch every time it asked again while one was already running.
- Fixed every settings save fetching fresh weather, even when nothing that affects the weather had changed.
- Fixed drizzle showing the N/A icon with OpenWeatherMap.
- Fixed a weather, stocks or calendar panel added while the watchface was running getting no data until it was restarted.
- Fixed events deleted from a calendar staying on the agenda, including when a calendar was emptied or removed.
- Fixed moved occurrences of repeating events disappearing from the agenda.
- Fixed a cleared stock watchlist staying on the watch and coming back the next time the watchface started.
- Fixed accented letters in calendar titles and stock statuses showing as different letters. The accent is now dropped and the plain letter kept.

## [1.3.1] - 2026-09-07

### Fixed

- Fixed the bell on the Next Alarm panel turning grey when no alarm was scheduled. It now keeps the panel's colour in every theme, matching the time shown beside it.

## [1.3.0] - 2026-09-06

### Added

- Added a Next Alarm panel in 1x2 and 2x2 sizes. It shows when your next alarm goes off, with a countdown in the 2x2 version. The panel reads the alarm directly from the watch, so nothing needs setting up.

## [1.2.0] - 2026-08-05

### Added

- Added a Panel Style setting under Appearance. Classic is the original square panel and Rounded softens every panel's four corners.

## [1.1.0] - 2026-08-03

> [!IMPORTANT]
> This release changes how heart rate history is stored. The saved graph is cleared once when you update, then begins filling again immediately. It will be back to a full hour within an hour.

### Changed

- Reduced what the watchface writes to storage for the heart rate graph. Everything else it was saving is already available from the watch's own health data at startup, so keeping a second copy served no purpose.

### Fixed

- Fixed the watchface making the watch feel slow and unresponsive. The health panels were rebuilding the entire day's step history from storage every minute, delaying the watch's background work. Thanks to @staindk for reporting it.
- Fixed activity readings being re-read every few seconds while walking instead of once per minute. Each read was also written back to storage, creating unnecessary work while the watch was in active use.
- Fixed the heart rate graph being written to storage on every sensor reading. It is now written once per minute, matching how often the graph gains a new point.
- Fixed the watchface taking a long time to appear, both on first load and when returning from an app or the menu. It was rebuilding the entire day's step history before drawing anything, leaving the previous screen frozen until it finished.
- Fixed the Steps Graph re-reading the current hour from storage every minute. It now works the current hour out from the daily step total, so storage is only read when each hour ends.

## [1.0.0] - 2026-07-31

### Added

- Added a library of four layouts, all editable from the same grid. Changes are kept automatically as you switch between them.
- Added Day and Night layout assignments, allowing any two layouts to be shown automatically.
- Added automatic Day/Night layout switching using either sunrise and sunset from your weather provider or manually configured times.

### Changed

- Replaced the experimental Saved Layout slots with the layout library.

### Fixed

- Fixed clearing a layout and saving leaving the previous one on the watch.

## [0.14.1] - 2026-07-28

### Fixed

- Fixed the layout builder on the settings page not matching the appearance editor, leaving part of the page in a lighter style than the rest.
- Fixed the Saved Layouts and Import / Export Layout popups on the settings page appearing as unstyled white boxes.
- Fixed the location search suggestion list on the settings page appearing as an unstyled white list.

## [0.14.0] - 2026-07-17

### Added

- Added two personal layout slots for saving and restoring layouts.
- Added a Goal Met Vibe for steps, calories, distance, and active minutes, with Short, Long, Double, five celebration rhythms, and a Custom pattern you can type in yourself.

### Changed

- Calendar feeds are now parsed with ical.js for broader iCalendar (.ics) compatibility, including recurring events, time zones, and exceptions for cancelled or rescheduled events.

### Fixed

- Fixed settings changes sometimes not reaching the watch when the configuration became too large.
- Fixed Alternate Time Zone resetting for cities with accented names.
- Fixed the Week Number panel calculating the wrong number of weeks in some years.
- Fixed the Watchlist occasionally going blank after a quote request timed out.
- Fixed newly added Stock and Watchlist panels sometimes remaining empty until the next scheduled refresh.
- Fixed stock providers occasionally exceeding their daily request limits.
- Fixed weather readings and the Show Connection Icon setting occasionally being interpreted incorrectly.
- Fixed weather sometimes remaining blank after the watchface started, including when using Fallback to Manual Location.
- Fixed icons occasionally disappearing after the watchface had been running for an extended period.
- Fixed a crash when saving settings with very little free memory.
- Fixed the 2x2 Steps panel showing the wrong caption when displaying distance.
- Fixed the UV panel clipping its risk label.
- Fixed layouts being offset when they contained an invalid panel size.
- Fixed the longitude occasionally being cleared during location updates.
- Fixed calendar events with distant end dates being handled incorrectly.
- Fixed cached weather, stock, health, and location data being reused after cache format changes.
- Fixed the 2x4 Forecast and Hourly Forecast panels misaligning their columns when fewer readings were available.
- Fixed panel headers permanently losing their patterned fill when memory was low.

### Notes

- This release changes how weather settings are stored. If weather appears stuck after updating, switch to a different weather provider, save, then switch back to your preferred provider and save again. This refreshes the stored weather configuration.
- Saved Layouts are an experimental feature. They should survive future updates, but if they prove unreliable, they may be removed in a later release.

## [0.13.0] - 2026-07-14

### Added

- Added a 2x4 Month Grid panel showing the current month with today highlighted.
- Added 1x2 Week Number and Weeks Left panels.
- Added 1x2 Day of Year and Days Left panels.
- Added a 1x2 Epoch panel showing the current Unix timestamp.
- Added a 1x2 Weekday Dots panel showing the current day of the week.
- Added a 1x2 Next Moon panel counting down to the next full or new moon.
- Added a 1x2 Julian Date panel.
- Added a 1x2 Status panel combining battery, Bluetooth, and Quiet Time.
- Added a Week Starts On setting with Sunday and Monday options for calendar panels.
- Added 2x2 Big Hour and Big Minutes panels with oversized time readouts for improved readability.
- Added a 2x4 Big Time panel showing the current time as a large HH:MM display.

### Changed

- Moved the Analog Clock Style setting to the Clock section.

### Fixed

- Fixed the Alternate Time Zone setting so choosing a city now applies its correct offset. Previously the Alternate Time module ignored the chosen city and fell back to UTC.

## [0.12.1] - 2026-07-11

### Fixed

- Fixed weather sometimes remaining blank when using Fallback to Manual Location.
- Improved weather location handling by reusing recent GPS fixes and retrying failed location requests automatically.

## [0.12.0] - 2026-07-11

### Added

- Added Roman and Grid Analog Face styles, bringing the Analog Clock to nine dial styles.

### Changed

- Redrew every Analog Face style with cleaner, more even markers and tidier corners, and the dials now fill more of the panel.

### Removed

- The Segmented Bezel Analog Face no longer lights the current hour's cell.

### Fixed

- Fixed the 2x2 Timeline drawing its event time smaller than the matching Next Event panel, so the two now use the same size.

## [0.11.0] - 2026-07-10

### Added

- Added an Hourly Vibration option with None, Short, Long, and Double patterns. It remains silent during Quiet Time.
- Added Calendar support using iCal (.ics) feeds from Google, Apple iCloud, Outlook, and other calendar providers, with configurable refresh intervals.
- Added Next Event panels in 2x2 and 1x4 sizes, showing your next event's time, title, and location.
- Added an Agenda panel in 2x4, listing your upcoming events with two-letter day labels.
- Added Timeline panels in 1x4, 2x4, and 2x2 sizes, showing your schedule for the next few hours.
- Added Calendar event reminders with 15-minute, 5-minute, and on-start alerts. Reminders respect Quiet Time and are enabled when a Calendar panel is present.

### Fixed

- Fixed weather, stock, and calendar data sometimes remaining stale after reconnecting to the phone.
- Fixed hourly and daily forecast panels sometimes loading blank when using OpenWeatherMap or WeatherAPI.
- Fixed weather and stock data sometimes remaining stale until a Bluetooth reconnect.
- Fixed the 2x2 Moon panel clipping the end of its phase name.
- Fixed the 2x2 UV Index gauge not being centred.

## [0.10.0] - 2026-07-09

### Added

- Added a Header Font option with eight font choices.
- - Fonts: Share Tech Mono, LECO, Press Start 2P, Pixelify Sans, Aldrich, Kode Mono, Electrolize, or Quantico
- Added a 2x2 Steps Graph panel showing hourly step counts, the running daily total, and your step goal.
- Added a 2x2 UV Index panel showing the current UV Index on a low to high gauge.
- Added seven Analog Face styles for all Analog Clock panels.
- Added Yahoo as a stock data source with real-time quotes and broad market coverage. It is an unofficial feed that can change or be taken offline without notice.
- Added Twelve Data as a stock data source for global markets.

### Changed

- The 2x2 Heart Rate Graph now uses a fixed 40 to 120 bpm scale that expands automatically when needed.

### Removed

- Removed the panel tap menu from the layout builder. Panels are now added, moved, swapped, and removed entirely by dragging.

### Fixed

- Weather updates now write to storage once per refresh instead of multiple times.
- Fixed stock panels occasionally freezing after a failed quote update.
- Fixed stock panels not always refreshing immediately after changing tickers or data sources.
- Fixed imported layouts sometimes placing full-width panels outside the grid.

## [0.9.2] - 2026-07-08

### Fixed

- Fixed the Moon panel's Vibrant colour not matching in the appearance editor, which still previewed the old blue instead of the purple.

## [0.9.1] - 2026-07-08

### Fixed

- Fixed the Moon panel using a blue accent colour in the Vibrant theme instead of the intended purple.
- Fixed the 2x2 Heart Rate Graph staying empty or showing only a few stray dots. It now reads the latest heart rate once a minute and builds a continuous graph over the last hour instead of relying on the watch's occasional background readings. This only reads values the watch has already measured, so it does not turn the sensor on more often or use extra battery.
- Fixed the 2x2 Digital Clock showing a placeholder icon instead of its panel preview in the layout builder.

## [0.9.0] - 2026-07-08

### Added

- Added Feels Like, Pressure, and Dew Point weather panels in 1x2.
- Added a Moon panel showing the current moon phase in 1x2 and 2x2 sizes.
- Added a 2x2 Heartrate Graph panel charting recent heart rate readings.
- Added a Bluetooth panel showing the Bluetooth connection status.
- Added a Quiet Time panel showing when Quiet Time status.
- Added a 2x2 digital clock panel variant.

### Changed

- Reduced how much work the watchface does on each update. Only the panels affected by a change are redrawn now instead of the whole screen every time, which is a little easier on the battery.

### Fixed

- Fixed stock quotes being fetched twice when the watchface starts, which could reach the Alpha Vantage daily request limit sooner than expected.
- Fixed the stock panels staying on an error for up to an hour after a failed Alpha Vantage update, rather than retrying on the next update.
- Fixed a Finnhub error sometimes showing as a network error instead of the correct Invalid Key or Rate Limit status.
- Fixed a Finnhub stock quote occasionally showing the next day's date after the US market close.
- Fixed the day of year date format option previewing the wrong separator in the settings.

## [0.8.0] - 2026-07-07

### Added

- Added Stock (2x2) and Watchlist (2x4) panels for tracking one or more stock tickers.
- Added stock data support via Finnhub (live) and Alpha Vantage (end of day).

### Changed

- Renamed several modules for clarity, including Sun to Day/Night Tracker, UV to UV Index, Hi/Low to Temperature Hi/Lo, and Time Zone 1 to Alternate Time.
- Refreshed the settings UI with the Gridlock visual style, including the layout builder and Edit Module Appearance.
- Edit Module Appearance now keeps its legend and bulk actions visible while scrolling.
- Refreshed the Weather, Sleep, and Creator layout presets.

### Fixed

- Fixed the missing Time Zone icon in the layout builder.

## [0.7.1] - 2026-07-07

### Fixed

- Fixed the 2x2 Day/Night Tracker panel so it correctly shows the moon overnight and displays the sunrise and sunset times in the correct order.
- Fixed the missing Time Zone 1 icon in the Clay layout builder.

## [0.7.0] - 2026-07-06

### Added

- Added a Day/Night Tracker panel with countdown and sun progress views.
- Added day and night weather icons to the Hourly Forecast panel.
- Added a 2x4 Hourly Forecast panel.
- Added a 2x4 Daily Forecast panel.

### Fixed

- Fixed the MI, KM, °C, and °F labels to use the smaller label font for a more consistent appearance.

## [0.6.0] - 2026-07-05

### Added

- Added a 1x4 Hourly Forecast panel.
- Added a 1x4 Daily Forecast panel.
- Added bulk Border and Header toggles to Edit Module Appearance.

## [0.5.2] - 2026-07-04

### Changed

- Moved the per-module Vibrant option into the colour picker, allowing the header, value, icon, and caption colours to be applied individually.

### Fixed

- Fixed an issue where some layouts could lose a panel when applied. Existing saved layouts are reset once with this update.

## [0.5.1] - 2026-07-04

### Fixed

- Fixed an issue where Custom theme colours and borders could be lost after customising many modules. Existing saved Custom theme colours are reset once with this update.

## [0.5.0] - 2026-07-03

### Added

- Added standalone Distance panels in 1x2 and 2x2 sizes.
- Added a per-module Vibrant option in Edit Module Appearance.
- Added a per-module Border toggle in Edit Module Appearance.
- Added a live preview to the colour picker in Edit Module Appearance.

### Changed

- Weather now retains the last successful reading until fresh data is available.
- Edit Module Appearance now previews each module instead of using generic icons.
- Steps and Distance panels now have independent distance unit settings.

## [0.4.0] - 2026-07-01

### Added

- Added UV Index, Temperature Hi/Lo, and Precipitation weather panels.
- Added 12, 3, 6, and 9 markers to the Analog Clock.

### Fixed

- Fixed panel icon alignment for a more consistent appearance.

## [0.3.0] - 2026-06-30

### Added

- Added a Mono (Black on White) theme.
- Added a fully customisable Custom theme.
- Added live module previews to the layout builder.
- Added an Analog Clock panel.
- Added a per-module Header toggle in Edit Module Appearance.

### Changed

- Renamed the Mono theme to Mono (White on Black).
- Refreshed the layout builder layout and controls.
- Time format options now display example times.

### Fixed

- Fixed panel header colours to remain readable across all themes.
- Fixed the Steps Readout setting when displaying distance.
- Fixed the default time and date settings on a fresh install.
- Fixed importing layouts containing a full-width panel.
- Fixed weather icons remaining visible after a failed update.
- Fixed unnecessary weather icon reloads after transient loading failures.

### Known Issues

- Some weather condition icons remain slightly misaligned and will be refined in a future release.

## [0.2.1] - 2026-06-29

### Fixed

- Disabled development mode, which was accidentally enabled in the previous release.
- Fixed manual weather locations not loading correctly.

## [0.2.0] - 2026-06-29

### Added

- Added an Alternate Time panel.
- Added layout import and export to the layout builder.
- Added a Vibrant colour theme.
- Added Sleep, Creator, and Default layout presets.
- Added a 12-hour time format option without a leading zero.

### Changed

- Changed the temperature unit setting to a Celsius/Fahrenheit dropdown.
- Reorganised the settings page.
- Reworked the layout builder with grouped size tabs and a more compact layout.
- Renamed the Fit layout preset to Activity.

### Removed

- Removed the previous accent colour themes.
- Removed the Show Connection Icon setting. The Bluetooth icon is now always shown.

### Fixed

- Fixed Bluetooth connection and disconnection vibration alerts.
- Fixed Heart Rate showing 0 before a reading is available.
- Fixed sunrise, sunset, and daylight times to respect the selected time format.
- Fixed sunrise and sunset times being truncated.
- Fixed corrupted weather details.
- Fixed weather remaining visible after a failed update.
- Fixed icons disappearing after many different icons had been displayed.

### Known Issues

- Some icons may appear slightly misaligned due to the grid engine refactor.

## [0.1.2] - 2026-06-28

### Fixed

- Fixed the 1x2 Weather panel displaying the Temperature panel instead.

## [0.1.1] - 2026-06-27

### Fixed

- Fixed extended weather readings not being compiled correctly when using OpenWeatherMap.
