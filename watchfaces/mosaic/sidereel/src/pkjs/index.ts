/**
 * PebbleKit JS entry point.
 *
 * Thin wrapper over the shared bootstrap (see paf/ts/pkjs/app.ts). This face shows no
 * coordinates, so it opts into the plain weather feature. The phone feature brings the phone's
 * battery for the two phone battery panels, and the readings feature brings what the Plugin panels
 * show. The settings page is the mosaic settings app, which the
 * build makes from settingsPage in the appinfo, so no Clay components register here. config.ts stays
 * the list of settings, their keys, and their defaults, which the phone reads for the save and the
 * restore.
 */
import app from '../../../paf/ts/pkjs/app';
import weather from '../../../paf/ts/weather/feature';
import phone from '../../../paf/ts/phone/feature';
import { phoneOnlyKeys } from '../../../paf/ts/pkjs/phone-only-keys';
import { BUILDER_KEYS } from '../../../core/pkjs/phone-only-keys';
import { FAMILY_PLUGIN_TEXTS } from '../../../core/pkjs/plugin-texts';
import { familyReadings } from '../../../core/pkjs/plugin-readings';
import settingsConfig from './config';

app.startPebbleApp({
  settingsConfig,
  features: [weather, phone, familyReadings(), phoneOnlyKeys(BUILDER_KEYS)],
  pluginTexts: FAMILY_PLUGIN_TEXTS,
});
