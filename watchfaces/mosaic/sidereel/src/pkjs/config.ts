import moduleThumbnails from './clay/module-thumbnails.g';
import moduleMeta, { thumbnailSizes } from './clay/module-meta';
import vibrantByType from './clay/vibrant.g';
import layoutPresets from '../data/layout-presets.json';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import { heading, toggle } from '../../../paf/ts/pkjs/config-rows';
import { healthSection } from '../../../core/pkjs/health-section';
import { locationSection } from '../../../core/pkjs/location-section';
import { weatherSection } from '../../../core/pkjs/weather-section';
import { clockSection } from '../../../core/pkjs/clock-section';
import { layoutSection } from '../../../core/pkjs/layout-section';
import { bluetoothSection } from '../../../core/pkjs/bluetooth-section';
import { moduleOptions } from '../../../core/pkjs/module-options';
import { headerFontItem, panelColoursItem, panelStyleItem } from '../../../core/pkjs/appearance-rows';

const MODULE_OPTIONS = moduleOptions(moduleMeta, thumbnailSizes, vibrantByType);

// the face colours and their reset only do anything with Set Face Colours Yourself on
const FACE_COLORS_ON = { key: 'APPEARANCE_FACE_COLORS', in: [true] };

/** A Clay colour swatch row. Sunlight is off so the grid shows the colours as the watch paints them. */
function color(messageKey: string, label: string, description: string, def: number): ClayConfigItem {
  return {
    type: 'color',
    messageKey: messageKey,
    label: label,
    description: description,
    defaultValue: def,
    sunlight: false,
  };
}

// the sections come in the family's order: build the layout, give it a look, set the clock, then make each kind
// of panel work
const config = [
  // intro lives in its own section like every other heading so it picks up the same
  // .section > .component padding. at the top level it misses that and the title bar sits cramped
  {
    type: 'section',
    items: [
      heading('Sidereel Settings'),
      {
        type: 'text',
        defaultValue: 'A reel of minutes read by an hour pointer. Build your layouts first. The sections below set up what your panels show.',
      },
    ],
  },
  layoutSection({ startLayout: layoutPresets.default, panels: MODULE_OPTIONS, thumbnails: moduleThumbnails }),
  // --- Appearance ---
  {
    type: 'section',
    items: [
      heading('Appearance'),
      // the four below paint over whichever theme is running rather than belonging to Custom, so
      // a mono face can carry a red pointer. the switch is what keeps the presets intact until
      // you ask for it, since there is no one default that suits all four themes
      toggle('APPEARANCE_FACE_COLORS', 'Set Face Colours Yourself',
        'Paint the reel and the hour pointer with four colours of your own, whichever theme is picked. Off, each theme keeps its own.', false),
      { ...color('APPEARANCE_POINTER_COLOR', 'Pointer Colour',
        'The hour pointer on the left.', 0xFF0000), visibleWhen: FACE_COLORS_ON },
      { ...color('APPEARANCE_POINTER_INK', 'Pointer Text Colour',
        'The hour and the status glyphs sitting on the pointer.', 0xFFFFFF), visibleWhen: FACE_COLORS_ON },
      { ...color('APPEARANCE_REEL_COLOR', 'Reel Colour',
        'The reel of minutes on the right, and the run of sprocket holes beside it.', 0xFFFFFF), visibleWhen: FACE_COLORS_ON },
      { ...color('APPEARANCE_REEL_INK', 'Reel Text Colour',
        'The minutes on the reel.', 0x000000), visibleWhen: FACE_COLORS_ON },
      {
        type: 'resetButton',
        id: 'resetFaceColors',
        defaultValue: 'Reset Face Colours',
        description: 'Puts the four colours above back to their starting values.',
        resetKeys: ['APPEARANCE_POINTER_COLOR', 'APPEARANCE_POINTER_INK', 'APPEARANCE_REEL_COLOR', 'APPEARANCE_REEL_INK'],
        visibleWhen: FACE_COLORS_ON,
      },
      panelColoursItem(MODULE_OPTIONS, moduleThumbnails),
      headerFontItem(),
      panelStyleItem(),
      // this face draws its own status glyphs in the hour pointer rather than carrying gridlock's
      // Quiet Time panel, so the toggle for one lives here beside the rest of the look
      toggle('APPEARANCE_QUIET_TIME_ICON', 'Show Quiet Time Icon',
        'Show a muted-speaker glyph in the hour pointer while Quiet Time is on.', false),
      toggle('APPEARANCE_REDUCE_MOTION', 'Reduce Motion',
        'Show each new minute straight away rather than scrolling the reel to it.', false),
    ],
  },
  clockSection({ dateFormat: '%b %d', weekStartHelp: 'The first day of the week for the Weekday Dots panel.' }),
  weatherSection(),
  // straight under Weather, since every row in it only feeds the weather
  locationSection(),
  healthSection(),
  // the other half of the pointer's status pair, kept with the connection settings it reports on
  bluetoothSection(toggle('CONNECTION_BLUETOOTH_ICON', 'Show Connection Icon',
    'Show a bluetooth glyph in the hour pointer, lit while the phone is connected and slashed when it drops.', true)),

  {
    type: 'submit',
    defaultValue: 'Save & Apply to Watch',
  },
];

export default config;
