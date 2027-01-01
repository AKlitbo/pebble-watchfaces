/**
 * The Clay settings page for this face.
 *
 * Built from the shared template (see paf/ts/pkjs/config-builder.ts), tuned with the scene
 * palette list and the wording this face uses for its stats row. Weather matters more here
 * than on most faces, since the condition is what the picture is drawn from.
 */
import buildConfig from '../../paf/ts/pkjs/config-builder';
import { nightScheduleRows } from '../../paf/ts/clay/night-schedule-rows';
import type { ClayConfigItem } from '../../paf/ts/clay/types';
import { SPOT_DEFAULTS, SPOT_KEYS, SPOT_OPTIONS } from '../settings-app/models/spots';

// the eight palettes, shared by the Scene Palette picker and the night and Quiet Time pickers
const paletteOptions = [
  { label: 'Sketchbook', value: 0 },
  { label: 'Daybreak', value: 1 },
  { label: 'Alpenglow', value: 2 },
  { label: 'Blueprint', value: 3 },
  { label: 'Forest', value: 4 },
  { label: 'Cyberpunk', value: 6 },
  { label: 'Neo Tokyo', value: 7 },
  { label: 'Mono (Black & White)', value: 5 },
];

// the scenes, in the Scene picker's order: the four landscapes, then the landmarks
export const sceneOptions = [
  { label: 'Ridgeline', value: 0 },
  { label: 'Shoreline', value: 1 },
  { label: 'Skyline', value: 2 },
  { label: 'Treeline', value: 3 },
  { label: 'Mount Fuji', value: 4 },
  { label: 'Giza', value: 5 },
  { label: 'Half Dome', value: 6 },
  { label: 'Uluru', value: 7 },
  { label: 'Niagara Falls', value: 8 },
  { label: 'Table Mountain', value: 9 },
  { label: 'Monument Valley', value: 10 },
];

/** One stats spot's row, offering every pick. */
function spotRow(spot: number, label: string, description: string, extra: Partial<ClayConfigItem>): ClayConfigItem {
  return {
    'type': 'select',
    'messageKey': SPOT_KEYS[spot],
    'label': label,
    'description': description,
    'defaultValue': SPOT_DEFAULTS[spot],
    'options': SPOT_OPTIONS,
    ...extra,
  };
}

/**
 * The Stats Spots: what each spot in the stats row shows. The watch spreads out the spots that are left when
 * one picks Nothing. A round build has one spot, the reading the scene carries, so the second and third rows
 * are left off there. The first row is marked for the notes on the Pebble app's complications.
 */
function statsSpotsSection(): ClayConfigItem {
  return {
    'type': 'section',
    'items': [
      { 'type': 'heading', 'defaultValue': 'Stats Spots' },
      spotRow(0, 'Spot 1', 'What the first spot in the stats row shows. On the Pebble Round 2 it is the reading the scene carries, and Heart Rate shows the temperature there.', {
        'pluginSourceRows': 'readings',
      }),
      spotRow(1, 'Spot 2', 'What the second spot shows. Nothing leaves it off, and the spots left spread out to fill the row.', {
        'capabilities': ['NOT_PLATFORM_GABBRO'],
      }),
      spotRow(2, 'Spot 3', 'What the third spot shows.', {
        'capabilities': ['NOT_PLATFORM_GABBRO'],
      }),
    ],
  };
}

/** The Animations: what plays the scene's animation, and how long a raise has to last. */
function animationSection(): ClayConfigItem {
  return {
    'type': 'section',
    'items': [
      { 'type': 'heading', 'defaultValue': 'Animations' },
      {
        'type': 'select',
        'messageKey': 'APPEARANCE_ANIMATION',
        'label': 'Animation',
        'description': 'Play a short animation of the scene when you open the watchface, and when you flick your wrist or raise it to look at the watch. The weather moves, and so do the details of the scene you picked. It holds still during Quiet Time and when the battery is low. Raise to Look uses a little more battery than a flick.',
        'defaultValue': 0,
        'options': [
          { 'label': 'Off', 'value': 0 },
          { 'label': 'Flick of the Wrist', 'value': 1 },
          { 'label': 'Raise to Look', 'value': 2 },
        ],
      },
      {
        'type': 'select',
        'messageKey': 'APPEARANCE_RAISE_DELAY',
        'visibleWhen': { 'key': 'APPEARANCE_ANIMATION', 'in': [2] },
        'label': 'Raise Delay',
        'description': 'How long the watch has to stay raised before the scene moves. Short starts sooner. Long ignores more arm swings. The watch checks for a raise twice a second, so the scene can start up to half a second after that.',
        'defaultValue': 1,
        'options': [
          // the watch has to stay raised for 2, 3, or 5 readings at 10 a second. they arrive in batches every half
          // second, which is the extra wait the description owns up to
          { 'label': 'Short (0.2 s)', 'value': 0 },
          { 'label': 'Medium (0.3 s)', 'value': 1 },
          { 'label': 'Long (0.5 s)', 'value': 2 },
        ],
      },
      // worded as LCARS's, so the two faces' settings read the same
      {
        'type': 'toggle',
        'messageKey': 'APPEARANCE_LOW_BATTERY_REST',
        'visibleWhen': { 'key': 'APPEARANCE_ANIMATION', 'in': [1, 2] },
        'label': 'Rest on Low Battery',
        'description': 'Pauses the animation at 20% battery or less, unless the watch is charging.',
        'defaultValue': true,
      },
    ],
  };
}

/**
 * The Saved Setups: when night comes, for the Night setup. The settings app's Setups sheet draws these rows under
 * Use For. They open on At Sunset & Sunrise, with 18:00 and 06:00 standing in until the weather brings the sun's
 * times, which is when the sky turns and when the Night Palette always came in.
 */
function savedSetupsSection(): ClayConfigItem {
  return {
    'type': 'section',
    'items': [
      { 'type': 'heading', 'defaultValue': 'Saved Setups' },
      ...nightScheduleRows({
        keys: { mode: 'APPEARANCE_NIGHT_MODE', start: 'APPEARANCE_NIGHT_START', end: 'APPEARANCE_NIGHT_END' },
        noun: { one: 'Setup', many: 'Setups' },
        defaults: { mode: 1, start: 36, end: 12 },
      }),
    ],
  };
}

export default buildConfig({
  heading: 'Sketchbook Horizon',
  intro: 'Pick a scene and a palette, then set up your weather so the scene knows what it is drawing.',
  // the Scene picker leads, then the palette that paints it. the palette picker is spelled out here
  // rather than handed to buildConfig's theme shorthand, since that renders it first
  appearanceItems: [
    {
      'type': 'select',
      'messageKey': 'APPEARANCE_SCENE',
      'label': 'Scene',
      'description': 'What the face draws under the clock: a mountain range, a shoreline, a city bridge, a forest, or one of the landmarks, such as Mount Fuji or the pyramids of Giza. They all share the same sky, weather, and palettes.',
      'defaultValue': 0,
      'options': sceneOptions,
    },
    // one palette picker, owning APPEARANCE_THEME. the settings app's Look tab draws its pictures
    {
      'type': 'themePreview',
      'messageKey': 'APPEARANCE_THEME',
      'label': 'Scene Palette',
      'description': 'Colours for the sky, the ground, and the linework. Each one has a day and a night version, and the face swaps between them at sunrise and sunset.',
      'defaultValue': 0,
      'options': paletteOptions,
    },
    {
      'type': 'select',
      'messageKey': 'APPEARANCE_PALETTE_MODE',
      'label': 'Palette Mode',
      'description': 'How the palette above is used. Fixed keeps it. Shuffle rotates through them all. Day / Night / Quiet keeps it by day and swaps to another after dark or while Quiet Time is on.',
      'defaultValue': 0,
      'options': [
        { 'label': 'Fixed', 'value': 0 },
        { 'label': 'Shuffle', 'value': 1 },
        { 'label': 'Day / Night / Quiet', 'value': 2 },
      ],
    },
    {
      'type': 'select',
      'messageKey': 'APPEARANCE_SHUFFLE_INTERVAL',
      'label': 'Shuffle Every',
      'description': 'How long each palette stays up on a setup that shuffles.',
      'defaultValue': 2,
      'options': [
        { 'label': '15 Minutes', 'value': 0 },
        { 'label': '30 Minutes', 'value': 1 },
        { 'label': 'Hour', 'value': 2 },
        { 'label': '3 Hours', 'value': 3 },
        { 'label': '6 Hours', 'value': 4 },
        { 'label': 'Day', 'value': 5 },
      ],
    },
    {
      'type': 'toggle',
      'messageKey': 'APPEARANCE_NIGHT_PALETTE_ON',
      'visibleWhen': { 'key': 'APPEARANCE_PALETTE_MODE', 'in': [2] },
      'label': 'Use Night Palette',
      'description': 'In Day / Night / Quiet mode, paint a different palette after dark. Off keeps the daytime one all night.',
      'defaultValue': false,
    },
    {
      'type': 'select',
      'messageKey': 'APPEARANCE_NIGHT_PALETTE',
      'visibleWhen': [{ 'key': 'APPEARANCE_PALETTE_MODE', 'in': [2] }, { 'key': 'APPEARANCE_NIGHT_PALETTE_ON', 'in': [true] }],
      'label': 'Night Palette',
      'defaultValue': 0,
      'options': paletteOptions,
    },
    {
      'type': 'toggle',
      'messageKey': 'APPEARANCE_QUIET_PALETTE_ON',
      'visibleWhen': { 'key': 'APPEARANCE_PALETTE_MODE', 'in': [2] },
      'label': 'Use Quiet Time Palette',
      'description': 'In Day / Night / Quiet mode, paint a different palette while Quiet Time is on. Quiet Time wins over night.',
      'defaultValue': false,
    },
    {
      'type': 'select',
      'messageKey': 'APPEARANCE_QUIET_PALETTE',
      'visibleWhen': [{ 'key': 'APPEARANCE_PALETTE_MODE', 'in': [2] }, { 'key': 'APPEARANCE_QUIET_PALETTE_ON', 'in': [true] }],
      'label': 'Quiet Time Palette',
      'defaultValue': 0,
      'options': paletteOptions,
    },
    {
      'type': 'select',
      'messageKey': 'APPEARANCE_LAYOUT',
      // a round build ships the balanced layout only, so the picker has nothing to offer there.
      // the firmware forces it too, so this is the tidy half of the pair rather than the load
      // bearing one
      'capabilities': ['NOT_PLATFORM_GABBRO'],
      'label': 'Layout',
      'description': 'Controls how much space the clock takes. Larger layouts move the date into the top bar and remove the readouts to give the time more room.',
      'defaultValue': 0,
      'options': [
        { 'label': 'Balanced', 'value': 0 },
        { 'label': 'Time Focused', 'value': 1 },
        { 'label': 'Clock Only', 'value': 2 },
      ],
    },
    {
      'type': 'select',
      'messageKey': 'APPEARANCE_QUICK_VIEW',
      // the round watch has one way to make room, so the choice is Pebble Time 2's alone
      'capabilities': ['NOT_PLATFORM_GABBRO'],
      'label': 'Quick View',
      'description': 'What the face does when a Quick View card covers the bottom of the screen. Keep Readouts moves the whole face up above the card. Hide Readouts hides the stats row while the card shows, so the face moves up less and more of the sky stays.',
      'defaultValue': 0,
      'options': [
        { 'label': 'Keep Readouts', 'value': 0 },
        { 'label': 'Hide Readouts', 'value': 1 },
      ],
    },
  ],
  layoutSections: [statsSpotsSection(), animationSection(), savedSetupsSection()],
  clockItems: [
    {
      'type': 'toggle',
      'messageKey': 'CLOCK_MERIDIEM',
      'label': 'Show AM/PM',
      'description': 'Show the AM/PM marker on a 12-hour clock. It sits beside the digits in the Balanced layout, and above the colon in the others and on the Pebble Round 2.',
      'defaultValue': true,
    },
  ],
  quietTime: {
    description: 'Show a speaker next to bluetooth in the top bar, muted during Quiet Time.',
  },
  // the watch's own vibration settings buzz when the phone drops, so Bluetooth offers only Vibrate on
  // Connect. the watch has no buzz for a reconnect
  bluetooth: {
    description: 'Show a bluetooth glyph in the top bar, slashed when the phone drops.',
    disconnectVibe: false,
  },
  // the date line runs through readout_date, so it can end in a .beats reading. it opens on a
  // readout-style "SAT 19 JUN" rather than the numeric default, which suits the hand-drawn lettering
  date: { beats: true, default: '%a %d %b' },
  location: { gpsDefault: true, placeholder: 'Search a city, e.g. Phoenix' },
  weather: {},
  temperature: {},
  wind: {},
  steps: {
    label: 'Tracks Readout',
    description: 'What the tracks in the stats row show: step count, or distance walked.',
    // a round build has no stats row, so there is nothing for this to pick
    capabilities: ['NOT_PLATFORM_GABBRO'],
  },
});
