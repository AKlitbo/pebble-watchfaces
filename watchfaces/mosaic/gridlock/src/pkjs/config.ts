import moduleMeta, { thumbnailSizes } from './clay/module-meta';
import vibrantByType from './clay/vibrant.g';
import layoutPresets from '../data/layout-presets.json';
import type { ClayConfigItem, ClayOption } from '../../../paf/ts/clay/types';
import { select, heading } from '../../../paf/ts/pkjs/config-rows';
import { healthSection } from '../../../core/pkjs/health-section';
import { locationSection } from '../../../paf/ts/pkjs/config-builder';
import { weatherSection } from '../../../core/pkjs/weather-section';
import { clockSection } from '../../../core/pkjs/clock-section';
import { layoutSection } from '../../../core/pkjs/layout-section';
import { bluetoothSection } from '../../../core/pkjs/bluetooth-section';
import { phoneSection } from '../../../core/pkjs/phone-section';
import { moduleOptions } from '../../../core/pkjs/module-options';
import { PLUGIN_FIRST_ID, headerFontItem, panelColoursItem, panelStyleItem } from '../../../core/pkjs/appearance-rows';

const MODULE_OPTIONS = moduleOptions(moduleMeta, thumbnailSizes, vibrantByType);

// the buzz pattern for a calendar reminder. no None here since the mode dropdown above decides
// which reminders fire (values match VIBE_OPTIONS so they land on the same VibeChoice)
const VIBE_TYPE_OPTIONS: ClayOption[] = [
  { label: 'Short', value: 1 },
  { label: 'Long', value: 2 },
  { label: 'Double', value: 3 },
];

// which event reminders fire. the per-reminder pattern selects sit under this
const CALENDAR_VIBE_MODE_OPTIONS: ClayOption[] = [
  { label: 'None', value: 0 },
  { label: '15 min, 5 min, and Start', value: 1 },
  { label: '5 min and Start', value: 2 },
  { label: 'Start Only', value: 3 },
];

// the sections follow how a wearer sets the face up. build the layout, give it a look, set the
// clock, then make each kind of panel work. the panels that need a plugin come ahead of Health, whose
// defaults work untouched
const config = [
  layoutSection({ startLayout: layoutPresets.default, panels: MODULE_OPTIONS }),
  // --- Appearance ---
  {
    type: 'section',
    items: [
      heading('Appearance'),
      // the Plugin panels pick their own colours on the Plugins page
      panelColoursItem(PLUGIN_FIRST_ID),
      headerFontItem(),
      panelStyleItem(),
      // the Pebble Round 2 has one dial, whose marks follow the panel's edges
      { ...select('APPEARANCE_ANALOG_STYLE', 'Analog Clock Style', [
        { label: 'Classic (Round)', value: 0 },
        { label: 'Square Frame', value: 1 },
        { label: 'Starburst', value: 2 },
        { label: 'Perimeter Track', value: 3 },
        { label: 'Segmented Bezel', value: 4 },
        { label: 'Railroad', value: 5 },
        { label: 'Dots', value: 6 },
        { label: 'Roman', value: 7 },
        { label: 'Grid', value: 8 },
      ], 0, 'The dial style on the Analog Clock panel.'), capabilities: ['NOT_PLATFORM_GABBRO'] },
    ],
  },
  clockSection({
    dateFormat: '%a %b %d',
    weekStartHelp: 'The first day of the week on the Month Grid, Weekday Dots, and Week Progress panels.',
  }),
  weatherSection(),
  // straight under Weather, so the plugin choice folds this card away right below the select that hides it
  // GPS starts on, so a fresh watch has weather wherever the wearer is
  locationSection({ location: { gpsDefault: true }, ownPage: true }) as ClayConfigItem,
  // --- Calendar ---
  {
    type: 'section',
    items: [
      heading('Calendar'),
      // the page adds where the events come from, or how to get a calendar plugin, under the marked row
      {
        type: 'text',
        defaultValue: 'Next Event, Agenda, and Timeline are panels made for your calendar. They show events from a calendar plugin in the Pebble app. Calendar Enhanced + iCal adds your own iCal feeds.',
        pluginSourceRows: 'calendar',
        // the settings app draws this as a button to our plugin's store page. Clay ignores the field
        link: { label: 'Get Our Calendar Enhanced + iCal Plugin', url: 'https://apps.repebble.com/calendar-ical_22c2e12ca01244bfac7e2660' },
      },
      select('CALENDAR_VIBE_MODE', 'Event Reminders', CALENDAR_VIBE_MODE_OPTIONS, 0, 'Vibrates before timed events while a calendar panel is on your Day, Night, or Quiet Time layout. Stays quiet during Quiet Time.'),
      // each pattern shows only under the reminder modes that fire it
      { ...select('CALENDAR_VIBE_15MIN', '15-Minute Reminder', VIBE_TYPE_OPTIONS, 1), visibleWhen: { key: 'CALENDAR_VIBE_MODE', in: [1] } },
      { ...select('CALENDAR_VIBE_5MIN', '5-Minute Reminder', VIBE_TYPE_OPTIONS, 3), visibleWhen: { key: 'CALENDAR_VIBE_MODE', in: [1, 2] } },
      { ...select('CALENDAR_VIBE_START', 'Start Reminder', VIBE_TYPE_OPTIONS, 2), visibleWhen: { key: 'CALENDAR_VIBE_MODE', in: [1, 2, 3] } },
    ],
  },
  // --- Stocks ---
  // the tickers live in the plugin, so the page only says where the quotes come from, under the marked row
  {
    type: 'section',
    items: [
      heading('Stocks'),
      {
        type: 'text',
        defaultValue: "Stock and Watchlist are panels made for your stocks. They show the first four tickers on a stock plugin's watchlist. Stocks + Crypto adds crypto, market status, and your own API key.",
        pluginSourceRows: 'stocks',
        // the settings app draws this as a button to our plugin's store page. Clay ignores the field
        link: { label: 'Get Our Stocks + Crypto Plugin', url: 'https://apps.repebble.com/stocks-crypto_aabbca2fe4f441deb2b5ace7' },
      },
    ],
  },
  phoneSection({ music: true }),
  healthSection({ hrv: true }),
  bluetoothSection(),
];

export default config;
