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
import weather from '../../paf/ts/weather/feature';
import settingsConfig from './config';

app.startPebbleApp({
  settingsConfig,
  features: [
    // weather with no coordinates, since this face never displays them
    weather,
    // the five saved setups are the settings page's own. the watch wears its three looks from their own keys,
    // so the library would spend a few hundred bytes of every save and preview for nothing
    phoneOnlyKeys(['APPEARANCE_SETUPS']),
  ],
});
