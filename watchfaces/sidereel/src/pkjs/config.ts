import moduleMeta, { thumbnailSizes } from './module-meta';
import { REEL_STYLE_KEYS } from './reel-style-keys';
import vibrantByType from './vibrant.g';
import layoutPresets from '../data/layout-presets.json';
import type { ClayConfigItem } from '../../../../libs/panel-kit/paf/ts/clay/types';
import { heading, select, toggle } from '../../../../libs/panel-kit/paf/ts/pkjs/config-rows';
import { healthSection } from '../../../../libs/panel-kit/src/pkjs/sections/health-section';
import { bluetoothSection, clockSection, locationSection } from '../../../../libs/panel-kit/paf/ts/pkjs/config-builder';
import { weatherSection } from '../../../../libs/panel-kit/src/pkjs/sections/weather-section';
import { layoutSection } from '../../../../libs/panel-kit/src/pkjs/sections/layout-section';
import { phoneSection } from '../../../../libs/panel-kit/src/pkjs/sections/phone-section';
import { moduleOptions } from '../../../../libs/panel-kit/src/pkjs/panels/module-options';
import { PLUGIN_FIRST_ID, headerFontItem, panelColoursItem, panelStyleItem } from '../../../../libs/panel-kit/src/pkjs/sections/appearance-rows';

const MODULE_OPTIONS = moduleOptions(moduleMeta, thumbnailSizes, vibrantByType);

// the face colours and their reset only do anything with Custom Face Colours on
const FACE_COLORS_ON = { key: 'APPEARANCE_FACE_COLORS', in: [true] };

/** A colour swatch row. */
function color(messageKey: string, label: string, description: string, def: number): ClayConfigItem {
  return {
    type: 'color',
    messageKey: messageKey,
    label: label,
    description: description,
    defaultValue: def,
  };
}

// the sections come in the family's order: build the layout, give it a look, set the clock, then make each kind
// of panel work
const config = [
  layoutSection({ startLayout: layoutPresets.default, panels: MODULE_OPTIONS, styleKeys: REEL_STYLE_KEYS }),
  // --- Appearance ---
  {
    type: 'section',
    items: [
      heading('Appearance'),
      // the four below paint over whichever theme is running rather than belonging to Custom, so
      // a mono face can carry a red pointer. the switch is what keeps the presets intact until
      // you ask for it, since there is no one default that suits all four themes
      toggle('APPEARANCE_FACE_COLORS', 'Custom Face Colours',
        'Your own colours for the reel and the hour pointer, over any theme. Off, each theme uses its own.', false),
      { ...color('APPEARANCE_POINTER_COLOR', 'Pointer Colour',
        'The background of the hour pointer.', 0xFF0000), visibleWhen: FACE_COLORS_ON },
      { ...color('APPEARANCE_POINTER_INK', 'Pointer Text Colour',
        'The hour and the status icons on the pointer.', 0xFFFFFF), visibleWhen: FACE_COLORS_ON },
      { ...color('APPEARANCE_REEL_COLOR', 'Reel Colour',
        'The background of the minutes and the strip beside them.', 0xFFFFFF), visibleWhen: FACE_COLORS_ON },
      { ...color('APPEARANCE_REEL_INK', 'Reel Text Colour',
        'The minutes on the reel.', 0x000000), visibleWhen: FACE_COLORS_ON },
      {
        type: 'resetButton',
        id: 'resetFaceColors',
        defaultValue: 'Reset Face Colours',
        description: 'Puts the four face colours back to their defaults.',
        resetKeys: ['APPEARANCE_POINTER_COLOR', 'APPEARANCE_POINTER_INK', 'APPEARANCE_REEL_COLOR', 'APPEARANCE_REEL_INK'],
        visibleWhen: FACE_COLORS_ON,
      },
      // the Plugin panels pick their own colours on the Plugins page
      panelColoursItem(PLUGIN_FIRST_ID),
      headerFontItem(),
      panelStyleItem(),
      // this face draws its own status glyphs in the hour pointer rather than carrying gridlock's
      // Connection and Quiet Time panels, so the toggles for both live here with the rest of the look
      toggle('CONNECTION_BLUETOOTH_ICON', 'Show Connection Icon',
        'A Bluetooth icon on the hour pointer, crossed out when the phone disconnects.', true),
      toggle('APPEARANCE_QUIET_TIME_ICON', 'Show Quiet Time Icon',
        'A speaker on the hour pointer, muted during Quiet Time.', false),
    ],
  },
  {
    type: 'section',
    items: [
      heading('Animations'),
      // the settings app shows this switch the other way round, so it reads on while Reduce Motion is off
      {
        ...toggle('APPEARANCE_REDUCE_MOTION', 'Animations',
          'Scrolls the reel to each new minute. Turned off, the reel jumps straight there. Paused during Quiet Time.', false),
        inverted: true,
      },
      // worded as the other Null Syntax faces word it, so their settings read the same
      {
        ...toggle('APPEARANCE_LOW_BATTERY_REST', 'Rest on Low Battery',
          'Pauses the animation at 20% battery or less, unless the watch is charging.', true),
        visibleWhen: { key: 'APPEARANCE_REDUCE_MOTION', in: [false] },
      },
    ],
  },
  clockSection({
    date: { default: '%b %d' },
    clock: { timeZone: true, timeZonePanel: 'Time Zone 1', beats: false },
    hourlyVibe: {},
    clockItems: [
      select('CLOCK_WEEK_START', 'Week Starts On', [
        { label: 'Sunday', value: 0 },
        { label: 'Monday', value: 1 },
      ], 0, 'The first day of the week for the Weekday Dots panel.'),
    ],
  }),
  weatherSection(),
  // straight under Weather, since every row in it only feeds the weather
  // GPS starts on, so a fresh watch has weather wherever the wearer is
  locationSection({ location: { gpsDefault: true } }) as ClayConfigItem,
  phoneSection(),
  healthSection(),
  // Show Connection Icon sits with the pointer's look above
  bluetoothSection({ bluetooth: { icon: false } }),
];

export default config;
