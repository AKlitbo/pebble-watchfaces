/**
 * Every panel the panel-kit faces have between them: its id, the sizes it comes in, and the pictures its card on the
 * Look page shows.
 *
 * A panel that shares another's Vibrant colour names it in colourOf, the theme_alias its C def carries. An older
 * Look string kept the whole group's colours under that panel, so the page reads it to give each panel its own. A
 * panel that draws others inside it in their own colours lists them in inner, the ids its C hands to
 * grid_ctx_use_colors_of. The config specs read both out of the C, so the two lists cannot drift apart.
 *
 * A panel's sizes come in the order its Look card lists their tabs. themeRows names the picture a size shows, the
 * first row at the size winning, and marks a size that never draws a header.
 *
 * A panel keeps one id on every face, so the faces agree on what a number in a saved layout means. A face takes
 * the panels its own module-meta.ts names, at the sizes it lists there, which module-options.ts sorts out.
 */

import type { RawModule } from '../../settings-app/models/panel.models';

const modulePanels: RawModule[] = [
  { label: 'Empty', value: 0, sizes: [] },
  // the 1x4 is the headerless bar and the 2x2 is the headed time and date block. both are module 1.
  // alwaysHeaderless is per panel: only the 1x4 bar has no header so the 2x2 keeps its H toggle
  {
    label: 'Digital Clock',
    value: 1,
    sizes: ['1x4', '2x2'],
    themeRows: [
      { size: '1x4', thumb: 'Digital Clock', alwaysHeaderless: true },
      { size: '2x2', thumb: 'Time + Date' },
      { size: '2x2', thumb: 'Stacked Clock' },
      { size: '2x2', thumb: 'Big Hour' },
      { size: '2x2', thumb: 'Big Minutes' },
      { size: '2x4', thumb: 'Big Time' },
    ],
  },
  // the stacked clock and the big-digit panels take the Digital Clock's Vibrant colour (see theme_alias in C)
  { label: 'Stacked Clock', value: 78, sizes: ['2x2'], colourOf: 1 },
  { label: 'Big Hour', value: 53, sizes: ['2x2'], colourOf: 1 },
  { label: 'Big Minutes', value: 54, sizes: ['2x2'], colourOf: 1 },
  { label: 'Big Time', value: 55, sizes: ['2x4'], colourOf: 1 },
  { label: 'Time (1x2)', value: 18, sizes: ['1x2'] },
  { label: 'Analog Clock', value: 20, sizes: ['2x2'] },
  { label: 'Time Zone 1', value: 19, sizes: ['1x2'] },
  { label: 'Beats', value: 16, sizes: ['1x2', '2x2'] },
  {
    label: 'Epoch Clock',
    value: 45,
    sizes: ['1x2'],
    themeRows: [
      { size: '1x2', thumb: 'Epoch Clock' },
      { size: '1x2', thumb: 'Julian Date' },
    ],
  },
  { label: 'Julian Date', value: 50, sizes: ['1x2'], colourOf: 45 },
  {
    label: 'Day Progress',
    value: 58,
    sizes: ['1x2', '2x2', '1x4'],
    themeRows: [
      { size: '1x2', thumb: 'Day Progress' },
      { size: '2x2', thumb: 'Day Progress' },
      { size: '1x4', thumb: 'Day Progress' },
      { size: '1x2', thumb: 'Hour Progress' },
      { size: '2x2', thumb: 'Hour Progress' },
      { size: '1x4', thumb: 'Hour Progress' },
    ],
  },
  { label: 'Hour Progress', value: 59, sizes: ['1x2', '2x2', '1x4'], colourOf: 58 },
  { label: 'Date', value: 17, sizes: ['1x2'] },
  { label: 'Weekday Dots', value: 47, sizes: ['1x2'] },
  {
    label: 'Week Number',
    value: 43,
    sizes: ['1x2'],
    themeRows: [
      { size: '1x2', thumb: 'Week Number' },
      { size: '1x2', thumb: 'Weeks Left' },
      { size: '1x2', thumb: 'Week Progress' },
      { size: '2x2', thumb: 'Week Progress' },
      { size: '1x4', thumb: 'Week Progress' },
    ],
  },
  // Weeks Left takes the Week Number's Vibrant colour (see theme_alias in C)
  { label: 'Weeks Left', value: 51, sizes: ['1x2'], colourOf: 43 },
  { label: 'Week Progress', value: 60, sizes: ['1x2', '2x2', '1x4'], colourOf: 43 },
  {
    label: 'Day of Year',
    value: 44,
    sizes: ['1x2'],
    themeRows: [
      { size: '1x2', thumb: 'Day of Year' },
      { size: '1x2', thumb: 'Days Left' },
      { size: '1x2', thumb: 'Year Progress' },
      { size: '2x2', thumb: 'Year Progress' },
      { size: '1x4', thumb: 'Year Progress' },
    ],
  },
  { label: 'Days Left', value: 46, sizes: ['1x2'], colourOf: 44 },
  // Year Progress and Week Progress take the Day of Year and Week Number Vibrant colours (see theme_alias
  // in C), and Hour Progress takes Day Progress's
  { label: 'Year Progress', value: 57, sizes: ['1x2', '2x2', '1x4'], colourOf: 44 },
  { label: 'Month Grid', value: 49, sizes: ['2x4'] },
  { label: 'Next Alarm', value: 56, sizes: ['1x2', '2x2'] },
  // the three calendar panels take Next Event's Vibrant colour (see theme_alias in C)
  {
    label: 'Next Event',
    value: 40,
    sizes: ['2x2', '1x4'],
    themeRows: [
      { size: '2x2', thumb: 'Next Event' },
      { size: '1x4', thumb: 'Next Event' },
      { size: '2x4', thumb: 'Agenda' },
      { size: '2x2', thumb: 'Timeline' },
      { size: '1x4', thumb: 'Timeline' },
      { size: '2x4', thumb: 'Timeline' },
    ],
  },
  { label: 'Timeline', value: 42, sizes: ['2x2', '1x4', '2x4'], colourOf: 40 },
  { label: 'Agenda', value: 41, sizes: ['2x4'], colourOf: 40 },
  // the watchlist (2x4) takes the stock panel's (2x2) Vibrant colour (see theme_alias in C)
  {
    label: 'Stock',
    value: 29,
    sizes: ['2x2'],
    themeRows: [
      { size: '2x2', thumb: 'Stock' },
      { size: '2x4', thumb: 'Watchlist' },
    ],
  },
  { label: 'Watchlist', value: 30, sizes: ['2x4'], colourOf: 29 },
  {
    label: 'Weather',
    value: 3,
    sizes: ['1x2', '2x2'],
    themeRows: [
      { size: '1x2', thumb: 'Weather' },
      { size: '2x2', thumb: 'Weather' },
      { size: '2x4', thumb: 'Weather Now' },
    ],
  },
  { label: 'Weather Now', value: 27, sizes: ['2x4'], colourOf: 3, inner: [21] },
  { label: 'Conditions', value: 15, sizes: ['2x2'] },
  {
    label: 'Temperature',
    value: 4,
    sizes: ['1x2'],
    themeRows: [
      { size: '1x2', thumb: 'Temperature' },
      { size: '1x2', thumb: 'Feels Like' },
    ],
  },
  { label: 'Feels Like', value: 35, sizes: ['1x2'], colourOf: 4 },
  { label: 'Hi/Low', value: 22, sizes: ['1x2'] },
  { label: 'Humidity', value: 10, sizes: ['1x2'] },
  {
    label: 'Precipitation',
    value: 23,
    sizes: ['1x2'],
    themeRows: [
      { size: '1x2', thumb: 'Precipitation' },
      { size: '1x2', thumb: 'Dew Point' },
    ],
  },
  { label: 'Dew Point', value: 37, sizes: ['1x2'], colourOf: 23 },
  { label: 'Wind Speed', value: 11, sizes: ['1x2'] },
  { label: 'Pressure', value: 36, sizes: ['1x2'] },
  { label: 'UV', value: 21, sizes: ['1x2', '2x2'] },
  {
    label: 'Forecast (Hourly)',
    value: 25,
    sizes: ['1x4', '2x4'],
    themeRows: [
      { size: '1x4', thumb: 'Forecast (Hourly)' },
      { size: '2x4', thumb: 'Forecast (Hourly)' },
      { size: '1x4', thumb: 'Forecast (4-Day)' },
      { size: '2x4', thumb: 'Forecast (4-Day)' },
    ],
  },
  { label: 'Forecast (4-Day)', value: 26, sizes: ['1x4', '2x4'], colourOf: 25 },
  {
    label: 'Sun',
    value: 28,
    sizes: ['1x2', '2x2'],
    themeRows: [
      { size: '1x2', thumb: 'Sun' },
      { size: '2x2', thumb: 'Sun' },
      { size: '2x2', thumb: 'Daylight' },
    ],
  },
  { label: 'Sunrise', value: 12, sizes: ['1x2'] },
  { label: 'Sunset', value: 13, sizes: ['1x2'] },
  { label: 'Daylight', value: 14, sizes: ['2x2'], colourOf: 28 },
  // Next Moon takes the Moon panel's Vibrant colour (see theme_alias in C)
  {
    label: 'Moon',
    value: 33,
    sizes: ['1x2', '2x2'],
    themeRows: [
      { size: '1x2', thumb: 'Moon' },
      { size: '2x2', thumb: 'Moon' },
      { size: '1x2', thumb: 'Next Moon' },
    ],
  },
  { label: 'Next Moon', value: 48, sizes: ['1x2'], colourOf: 33 },
  {
    label: 'Steps',
    value: 6,
    sizes: ['1x2', '2x2'],
    themeRows: [
      { size: '1x2', thumb: 'Steps' },
      { size: '2x2', thumb: 'Steps' },
      { size: '2x2', thumb: 'Steps Graph' },
      { size: '1x2', thumb: 'Step Goal' },
      { size: '1x4', thumb: 'Step Goal' },
      { size: '2x4', thumb: 'Daily Goals' },
    ],
  },
  { label: 'Daily Goals', value: 79, sizes: ['2x4'], colourOf: 6, inner: [6, 7, 9] },
  // the goal bar panels take their health panel's Vibrant colour (see theme_alias in C)
  { label: 'Step Goal', value: 61, sizes: ['1x2', '1x4'], colourOf: 6 },
  { label: 'Steps Graph', value: 39, sizes: ['2x2'], colourOf: 6 },
  {
    label: 'Distance',
    value: 24,
    sizes: ['1x2', '2x2'],
    themeRows: [
      { size: '1x2', thumb: 'Distance' },
      { size: '2x2', thumb: 'Distance' },
      { size: '1x2', thumb: 'Distance Goal' },
      { size: '1x4', thumb: 'Distance Goal' },
    ],
  },
  { label: 'Distance Goal', value: 62, sizes: ['1x2', '1x4'], colourOf: 24 },
  {
    label: 'Calories',
    value: 7,
    sizes: ['1x2', '2x2'],
    themeRows: [
      { size: '1x2', thumb: 'Calories' },
      { size: '2x2', thumb: 'Calories' },
      { size: '1x2', thumb: 'Calorie Goal' },
      { size: '1x4', thumb: 'Calorie Goal' },
    ],
  },
  { label: 'Calorie Goal', value: 63, sizes: ['1x2', '1x4'], colourOf: 7 },
  {
    label: 'Activity',
    value: 9,
    sizes: ['1x2', '2x2'],
    themeRows: [
      { size: '1x2', thumb: 'Activity' },
      { size: '2x2', thumb: 'Activity' },
      { size: '1x2', thumb: 'Activity Goal' },
      { size: '1x4', thumb: 'Activity Goal' },
    ],
  },
  { label: 'Activity Goal', value: 65, sizes: ['1x2', '1x4'], colourOf: 9 },
  {
    label: 'Sleep',
    value: 8,
    sizes: ['1x2', '2x2'],
    themeRows: [
      { size: '1x2', thumb: 'Sleep' },
      { size: '2x2', thumb: 'Sleep' },
      { size: '1x2', thumb: 'Sleep Goal' },
      { size: '1x4', thumb: 'Sleep Goal' },
      { size: '1x2', thumb: 'Night HRV' },
    ],
  },
  { label: 'Night HRV', value: 69, sizes: ['1x2'], colourOf: 8 },
  { label: 'Sleep Goal', value: 64, sizes: ['1x2', '1x4'], colourOf: 8 },
  {
    label: 'Heart Rate',
    value: 5,
    sizes: ['1x2', '2x2'],
    themeRows: [
      { size: '1x2', thumb: 'Heart Rate' },
      { size: '2x2', thumb: 'Heart Rate' },
      { size: '2x2', thumb: 'HR Graph' },
      { size: '2x4', thumb: 'BPM Today' },
      { size: '1x2', thumb: 'HRV' },
      { size: '1x2', thumb: 'HRV Trend' },
      { size: '2x2', thumb: 'Heart' },
      { size: '2x2', thumb: 'HRV History' },
      { size: '2x2', thumb: 'Still vs Walking' },
      { size: '2x4', thumb: 'HRV Tuning' },
      { size: '2x4', thumb: 'HRV Today' },
    ],
  },
  { label: 'HR Graph', value: 32, sizes: ['2x2'], colourOf: 5 },
  { label: 'BPM Today', value: 74, sizes: ['2x4', '1x4'], colourOf: 5 },
  { label: 'HRV', value: 66, sizes: ['1x2'], colourOf: 5 },
  { label: 'HRV Trend', value: 67, sizes: ['1x2'], colourOf: 5 },
  { label: 'Heart', value: 68, sizes: ['2x2'], colourOf: 5 },
  { label: 'HRV History', value: 70, sizes: ['2x2'], colourOf: 5 },
  { label: 'Still vs Walking', value: 71, sizes: ['2x2'], colourOf: 5 },
  { label: 'HRV Today', value: 72, sizes: ['2x4', '1x4'], colourOf: 5 },
  { label: 'HRV Tuning', value: 73, sizes: ['2x4'], colourOf: 5 },
  // Status (the combined battery/bluetooth/quiet panel) and Watch & Phone Battery (the watch and phone
  // batteries side by side) take Battery's Vibrant colour (see theme_alias in C). Watch & Phone Battery's
  // phone half takes Phone Battery's colours
  {
    label: 'Battery',
    value: 2,
    sizes: ['1x2', '2x2'],
    themeRows: [
      { size: '1x2', thumb: 'Battery' },
      { size: '2x2', thumb: 'Battery' },
      { size: '1x2', thumb: 'Status' },
      { size: '1x2', thumb: 'Watch & Phone Battery' },
    ],
  },
  { label: 'Status', value: 52, sizes: ['1x2'], colourOf: 2 },
  { label: 'Watch & Phone Battery', value: 76, sizes: ['1x2'], colourOf: 2, inner: [75] },
  // the phone's battery comes from the Pebble app's Phone plugin, so it reads NO SOURCE while nothing
  // on the phone serves it. its own rows come first, since the layout builder takes a size's picture
  // from the first match
  {
    label: 'Phone Battery',
    value: 75,
    sizes: ['1x2', '2x2'],
    themeRows: [
      { size: '1x2', thumb: 'Phone Battery' },
      { size: '2x2', thumb: 'Phone Battery' },
    ],
  },
  // what the phone is playing comes from the Pebble app's music plugin. the art fills the tile's height,
  // so it only has a header on a round watch: on the 2x4, and on a 1x4 at the top or bottom, which
  // always keeps its own
  {
    label: 'Now Playing',
    value: 77,
    sizes: ['1x4', '2x4'],
    themeRows: [
      { size: '1x4', thumb: 'Now Playing', alwaysHeaderless: true },
      { size: '2x4', thumb: 'Now Playing', alwaysHeaderless: true, roundHeader: true },
    ],
  },
  {
    label: 'Connection',
    value: 31,
    sizes: ['1x2'],
    themeRows: [
      { size: '1x2', thumb: 'Connection' },
      { size: '1x2', thumb: 'Quiet Time' },
    ],
  },
  { label: 'Quiet Time', value: 34, sizes: ['1x2'], colourOf: 31 },
];

export default modulePanels;
