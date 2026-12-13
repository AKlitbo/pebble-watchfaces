/**
 * The Clay settings page for this face.
 *
 * Built from the shared template (see paf/ts/pkjs/config-builder.ts), tuned with the
 * desktop and editor theme pickers, the readout slots, and a compact date default that fits the
 * terminal panel.
 */
import buildConfig from '../../paf/ts/pkjs/config-builder';
import { allItems } from '../../paf/ts/clay/rows';
import type { ClayOption } from '../../paf/ts/clay/types';
import previews from './clay/previews.g';

// what a readout slot can show, grouped the way the dropdown lists them. each value is the watch's
// ReadoutId, so these are never renumbered
const READOUTS = [
  { 'label': 'Default', 'value': 0 },
  {
    'label': 'Weather',
    'value': [
      { 'label': 'Weather', 'value': 1 },
      { 'label': 'Temperature', 'value': 2 },
      { 'label': 'High and Low', 'value': 5 },
      { 'label': 'Feels Like', 'value': 6 },
      { 'label': 'Humidity', 'value': 7 },
      { 'label': 'Wind', 'value': 8 },
      { 'label': 'UV Index', 'value': 9 },
      { 'label': 'Rain Chance', 'value': 10 },
      { 'label': 'Pressure', 'value': 11 },
      { 'label': 'Dew Point', 'value': 12 },
      { 'label': 'Sunrise', 'value': 13 },
      { 'label': 'Sunset', 'value': 14 },
    ],
  },
  {
    'label': 'Health',
    'value': [
      { 'label': 'Heart Rate', 'value': 3 },
      { 'label': 'Steps', 'value': 4 },
      { 'label': 'Distance (Kilometres)', 'value': 22 },
      { 'label': 'Distance (Miles)', 'value': 23 },
      { 'label': 'Sleep', 'value': 15 },
      { 'label': 'Calories', 'value': 16 },
      { 'label': 'Active Time', 'value': 17 },
    ],
  },
  {
    'label': 'Clock',
    'value': [
      { 'label': 'Next Alarm', 'value': 18 },
      { 'label': 'Week Number', 'value': 19 },
      { 'label': 'Day of Year', 'value': 20 },
    ],
  },
  { 'label': 'Nothing', 'value': 21 },
];

/** One readout slot's dropdown, which starts on what the desktop shows there. */
function slot(number: number) {
  return {
    'type': 'select',
    'messageKey': `APPEARANCE_SLOT_${number}`,
    'label': `Slot ${number}`,
    'defaultValue': 0,
    // Clay and the framework both read grouped options, which ClayOption has no shape for
    'options': READOUTS as unknown as ClayOption[],
  };
}

const config = buildConfig({
  heading: 'Runtime Settings',
  intro: 'Pick a desktop for the watchface, then set up the weather so its readouts have something to show.',
  // the Desktop dropdown leads, then the look for the chosen desktop with a shot of it, the way
  // Sketchbook's scene and palette pickers sit. the theme picker is spelled out here rather than
  // handed to buildConfig's theme shorthand, since that renders it first and cannot hide it
  appearanceItems: [
    {
      'type': 'select',
      'messageKey': 'APPEARANCE_DESKTOP',
      'label': 'Desktop',
      'description': 'Which computer the watchface is drawn as. Its look and a picture of it are below.',
      'defaultValue': 0,
      'options': [
        { 'label': 'VSCode IDE', 'value': 0 },
        { 'label': 'Desktop 95', 'value': 1 },
        { 'label': 'Desktop 2000', 'value': 2 },
        { 'label': 'DOS Norton Commander', 'value': 3 },
        { 'label': 'DOS Turbo C++ IDE', 'value': 4 },
        { 'label': 'NetBeans IDE', 'value': 5 },
      ],
    },
    // only VS Code has themes, so the picker hides for the other desktops and keeps its choice
    {
      'type': 'themePreview',
      'messageKey': 'APPEARANCE_THEME',
      'visibleWhen': { 'key': 'APPEARANCE_DESKTOP', 'in': [0] },
      'label': 'Editor Theme',
      'description': 'The colours of the VS Code desktop.',
      'defaultValue': 0,
      'options': [
        { 'label': 'Dark', 'value': 0 },
        { 'label': 'Light', 'value': 1 },
        { 'label': 'Terminal', 'value': 2 },
        { 'label': 'Cyberpunk', 'value': 3 },
        { 'label': "Synthwave '84", 'value': 4 },
        { 'label': 'Mono (Black & White)', 'value': 5 },
        { 'label': 'Amber', 'value': 6 },
      ],
      'previews': previews.theme,
    },
    // every other desktop has a Classic, a Dark, a Terminal, and an Amber look, kept apart from the VS
    // Code theme so each choice survives a switch between desktops. each value is the watch's
    // DesktopTheme, so these are never renumbered. the shots under it follow the Desktop picker
    {
      'type': 'themePreview',
      'messageKey': 'APPEARANCE_DESKTOP_THEME',
      'visibleWhen': { 'key': 'APPEARANCE_DESKTOP', 'notIn': [0] },
      'label': 'Desktop Theme',
      'description': "Classic keeps the desktop's own colours. Dark darkens its chrome and keeps its accents. Terminal draws it in green on black, and Amber in orange on black.",
      'defaultValue': 0,
      'options': [
        { 'label': 'Classic', 'value': 0 },
        { 'label': 'Dark', 'value': 2 },
        { 'label': 'Terminal', 'value': 1 },
        { 'label': 'Amber', 'value': 3 },
      ],
      'previews': previews.desktopTheme,
      'previewsByKey': 'APPEARANCE_DESKTOP',
    },
    // spelled out here, since the framework's battery row opens a Health section that nothing else is in
    {
      'type': 'select',
      'messageKey': 'BATTERY_DISPLAY',
      'label': 'Battery',
      'description': 'How the battery shows. DOS Norton Commander and DOS Turbo C++ IDE give the percentage a line of its own, so it always shows there.',
      'defaultValue': 0,
      'options': [
        { 'label': 'Icon + Percent', 'value': 0 },
        { 'label': 'Icon Only', 'value': 1 },
        { 'label': 'Percent Only', 'value': 2 },
      ],
    },
  ],
  layoutSections: [
    {
      'type': 'section',
      'items': [
        { 'type': 'heading', 'defaultValue': 'Readouts' },
        {
          'type': 'text',
          'defaultValue': 'What the four readouts show. The slots are numbered left to right, then down, and Default keeps what the desktop starts with there.',
        },
        slot(1),
        slot(2),
        slot(3),
        slot(4),
      ],
    },
  ],
  // the watch's own vibration settings buzz when the phone drops, so this leaves only Vibrate on Connect
  bluetooth: {
    disconnectVibe: false,
    description: 'Show when the phone is out of reach, the way each desktop would. VSCode IDE counts an error, the 95 and 2000 trays cross out their network, the DOS ones say DOWN, and NetBeans IDE fails its build.',
  },
  location: { gpsDefault: false, placeholder: 'Search a city, e.g. Phoenix' },
  weather: {},
  temperature: {},
  wind: {},
  date: {
    default: '%b %d',
  },
});

// the face offers Open-Meteo and the plugin, so the line above the weather's Data Source says where
// the other two providers went
const WEATHER_LEAD = 'Choose where your watch pulls its weather data. Open-Meteo works right out of the box with no setup required. '
  + 'For OpenWeatherMap or WeatherAPI.com, install the Weather Enhanced plugin, which Plugins This Face Supports links, '
  + 'and pick Pebble App: Preferred Source.';

allItems(config).forEach((item) => {
  if (item.pluginSourceLead === 'WEATHER_PROVIDER') {
    item.defaultValue = WEATHER_LEAD;
  }
});

export default config;
