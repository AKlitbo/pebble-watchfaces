/**
 * PebbleKit JS entry point.
 *
 * Thin wrapper over the shared bootstrap (see paf/ts/pkjs/app.ts). This face shows the weather but no
 * coordinates, so it opts into the plain weather feature. The settings page is the face's own app in
 * src/settings-app, which the build makes from settingsPage in the appinfo, so no Clay components register here.
 * config.ts stays the list of settings, their keys, and their defaults, which the phone reads for the save and
 * the restore.
 */
import app from '../../paf/ts/pkjs/app';
import { phoneOnlyKeys } from '../../paf/ts/pkjs/phone-only-keys';
import readings from '../../paf/ts/readings/feature';
import weather from '../../paf/ts/weather/feature';
import settingsConfig from './config';

// the characters every slot's value and label fonts hold. VT323 at 20 is cut to printable ASCII, so that is the
// set they all share
const READING_CHARS = '[ -~]';

app.startPebbleApp({
  settingsConfig,
  features: [
    // weather with no coordinates, since this face never displays them
    weather,
    // a slot can show a Plugin panel, with its icon at the 12px of the face's own readout glyphs. the text comes
    // in the plugin's own case, since each desktop writes its labels its own way
    readings.with({ pluginPanels: true, iconSize: { w: 12, h: 12 }, uppercase: false, labelChars: READING_CHARS, valueChars: READING_CHARS }),
    // the five saved setups are the settings page's own. the watch wears its three looks from their own keys,
    // so the library would spend a few hundred bytes of every save and preview for nothing
    phoneOnlyKeys(['APPEARANCE_SETUPS']),
  ],
  // a plugin readout reads any plugin on the phone, so the list of the plugins the face was made for would only
  // repeat what the Plugins tab offers
  pluginTexts: { panel: false, weather: { suggested: 'weather-enhanced' }, pluginLink: 'Get Our {plugin} Plugin' },
});
