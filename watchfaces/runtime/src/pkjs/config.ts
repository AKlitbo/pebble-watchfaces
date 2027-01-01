/**
 * The list of this face's settings, their keys, and their defaults.
 *
 * Built from the shared template (see paf/ts/pkjs/config-builder.ts). The settings page is the face's own app
 * in src/settings-app, which draws the rows here: Build and Look draw the desktop, its looks, and the readout slots
 * for each saved setup, Look draws Battery, the Setups sheet draws the night schedule, and Settings draws the
 * rest. The phone reads this list for the save
 * and the restore, so every key keeps its form and its default.
 */
import buildConfig from '../../paf/ts/pkjs/config-builder';
import { nightScheduleRows } from '../../paf/ts/clay/night-schedule-rows';
import { pluginPanelRows } from '../../paf/ts/readings/plugin-panels';
import type { ClayOption } from '../../paf/ts/clay/types';
import { DESKTOP_NAMES, DESKTOP_THEME_NAMES, DESKTOP_THEME_ORDER, READOUTS, THEME_NAMES } from './look-names';

/** What a readout slot can show, with each group's readouts gathered under it in the order the table lists them. */
function readoutOptions(): ClayOption[] {
  const options: unknown[] = [];
  const groups = new Map<string, { label: string; value: unknown[] }>();

  for (const readout of READOUTS) {
    const option = { 'label': readout.name, 'value': readout.id };

    if (!readout.group) {
      options.push(option);
      continue;
    }

    let group = groups.get(readout.group);

    if (!group) {
      group = { 'label': readout.group, 'value': [] };
      groups.set(readout.group, group);
      options.push(group);
    }

    group.value.push(option);
  }

  // Clay and the framework both read grouped options, which ClayOption has no shape for
  return options as ClayOption[];
}

const READOUT_OPTIONS = readoutOptions();

/** A list of names as a select's options, each valued by its number. */
function namedOptions(names: readonly string[], order: readonly number[] = names.map((_name, value) => value)) {
  return order.map((value) => ({ 'label': names[value], 'value': value }));
}

/** One readout slot's dropdown, which starts on what the desktop shows there. */
function slot(number: number) {
  return {
    'type': 'select',
    'messageKey': `APPEARANCE_SLOT_${number}`,
    'label': `Slot ${number}`,
    'defaultValue': 0,
    'options': READOUT_OPTIONS,
    // the settings app saves a pick past the list for each plugin readout's watch number
    'pluginPicks': true,
  };
}

// the face offers Open-Meteo and the plugin, so the help under the weather's Data Source says where the
// other two providers went
const WEATHER_HELP = "Where the weather comes from. Pebble App: Preferred Source uses the first location in the Pebble app's weather settings. "
  + 'For OpenWeatherMap or WeatherAPI.com, install the Weather Enhanced plugin and pick Preferred Source.';

const config = buildConfig({
  // the settings app draws its own title and no lead line or search hints
  ownPage: true,
  // the Day setup's look, which the settings app's model writes from the setup the watch wears by day. the
  // theme row is spelled out here rather than handed to buildConfig's theme shorthand, since that puts it first
  appearanceItems: [
    {
      'type': 'select',
      'messageKey': 'APPEARANCE_DESKTOP',
      'label': 'Desktop',
      'defaultValue': 0,
      'options': namedOptions(DESKTOP_NAMES),
    },
    // only VS Code has themes, and a setup keeps its choice while it wears another desktop
    {
      'type': 'select',
      'messageKey': 'APPEARANCE_THEME',
      'label': 'Editor Theme',
      'defaultValue': 0,
      'options': namedOptions(THEME_NAMES),
    },
    // every other desktop has a Classic, a Dark, a Terminal, and an Amber look, kept apart from the VS
    // Code theme so each choice survives a switch between desktops
    {
      'type': 'select',
      'messageKey': 'APPEARANCE_DESKTOP_THEME',
      'label': 'Desktop Theme',
      'defaultValue': 0,
      'options': namedOptions(DESKTOP_THEME_NAMES, DESKTOP_THEME_ORDER),
    },
  ],
  layoutSections: [
    // what the four slots show in the Day setup, numbered left to right and then down
    {
      'type': 'section',
      'items': [
        { 'type': 'heading', 'defaultValue': 'Readouts' },
        slot(1),
        slot(2),
        slot(3),
        slot(4),
      ],
    },
    // the plugin readout stores and the list the plugin editor reads the phone's plugins from, which the settings
    // app writes. the phone puts its notes on the plugins under the marked line, and the Plugins tab shows them
    {
      'type': 'section',
      'items': [
        { 'type': 'heading', 'defaultValue': 'Plugin Readouts' },
        ...pluginPanelRows(),
        {
          'type': 'text',
          'defaultValue': 'A slot can show a reading from any plugin on your phone, or one you picked in the Pebble app under Watch Settings, Complications.',
          'pluginSourceRows': 'readings',
        },
      ],
    },
    // one setting for the whole face, which the Look page draws under Style for every setup. spelled out here,
    // since the framework's battery row opens a Health section that nothing else is in
    {
      'type': 'section',
      'items': [
        { 'type': 'heading', 'defaultValue': 'Style' },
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
    },
    // when the Night setup takes over, which the Setups sheet draws under Use For. the rows start on Never,
    // so a Night setup does nothing until the wearer says when
    {
      'type': 'section',
      'items': [
        { 'type': 'heading', 'defaultValue': 'Saved Setups' },
        ...nightScheduleRows({
          keys: { mode: 'APPEARANCE_NIGHT_MODE', start: 'APPEARANCE_NIGHT_START', end: 'APPEARANCE_NIGHT_END' },
          noun: { one: 'Setup', many: 'Setups' },
        }),
      ],
    },
  ],
  // the watch's own vibration settings buzz when the phone drops, so this leaves only Vibrate on Connect
  bluetooth: {
    disconnectVibe: false,
    description: 'Show when the phone is out of reach, the way each desktop would. VSCode IDE counts an error, the 95 and 2000 trays cross out their network, the DOS ones say DOWN, and NetBeans IDE fails its build.',
  },
  location: { gpsDefault: false, placeholder: 'Search a city, e.g. Phoenix' },
  weather: { description: WEATHER_HELP },
  temperature: {},
  wind: {},
  date: {
    default: '%b %d',
  },
});

export default config;
