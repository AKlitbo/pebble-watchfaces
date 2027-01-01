/**
 * PebbleKit JS entry point.
 *
 * Thin wrapper over the shared bootstrap (see paf/ts/pkjs/app.ts). This face shows no
 * coordinates, so it opts into the plain weather feature. The stocks and calendar features read
 * their panels from plugins, the phone feature brings the phone's battery, the music feature brings the
 * track and its art for Now Playing, and the readings feature brings what the Plugin panels show.
 * The settings page is the panel-kit settings app, which the build makes from settingsPage in the appinfo,
 * so no Clay components register here. config.ts stays the list of settings, their keys, and their
 * defaults, which the phone reads for the save and the restore.
 */
import app from '../../../../libs/panel-kit/paf/ts/pkjs/app';
import weather from '../../../../libs/panel-kit/paf/ts/weather/feature';
import stocks from '../../../../libs/panel-kit/paf/ts/stock/feature';
import calendar from '../../../../libs/panel-kit/paf/ts/calendar/feature';
import phone from '../../../../libs/panel-kit/paf/ts/phone/feature';
import music from '../../../../libs/panel-kit/paf/ts/music/feature';
import { phoneOnlyKeys } from '../../../../libs/panel-kit/paf/ts/pkjs/phone-only-keys';
import { BUILDER_KEYS } from '../../../../libs/panel-kit/src/pkjs/phone-only-keys';
import { FAMILY_PLUGIN_TEXTS } from '../../../../libs/panel-kit/src/pkjs/plugins/plugin-texts';
import { familyReadings } from '../../../../libs/panel-kit/src/pkjs/plugins/plugin-readings';
import settingsConfig from './config';

app.startPebbleApp({
  settingsConfig,
  // the art fills the 2x4 Now Playing panel's square, its 83px tile less 2px all round. the 1x4 draws
  // it shrunk, in music_now_playing.c
  features: [
    weather,
    stocks,
    calendar,
    phone,
    music.withArtwork({ w: 79, h: 79 }),
    familyReadings(),
    phoneOnlyKeys(BUILDER_KEYS),
  ],
  // the events and the quotes come from plugins alone. the section texts say where each is set up, and the
  // layout builder's warnings end by linking the suggested plugin
  pluginTexts: {
    ...FAMILY_PLUGIN_TEXTS,
    calendar: {
      source: '',
      noPlugin: 'Turn on the calendar plugin built into the Pebble app, or install Calendar Enhanced + iCal to add your own iCal feeds.',
      suggested: 'calendar-ical',
    },
    stocks: {
      source: '',
      noPlugin: 'Install a stock plugin, such as Stocks + Crypto, to fill these panels.',
      suggested: 'stocks-crypto',
    },
  },
});
