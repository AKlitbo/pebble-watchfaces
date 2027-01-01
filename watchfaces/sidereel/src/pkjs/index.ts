/**
 * PebbleKit JS entry point.
 *
 * Thin wrapper over the shared bootstrap (see paf/ts/pkjs/app.ts). This face shows no
 * coordinates, so it opts into the plain weather feature. The phone feature brings the phone's
 * battery for the two phone battery panels, and the readings feature brings what the Plugin panels
 * show. The settings page is the panel-kit settings app, which the
 * build makes from settingsPage in the appinfo, so no Clay components register here. config.ts stays
 * the list of settings, their keys, and their defaults, which the phone reads for the save and the
 * restore.
 */
import app from '../../../../libs/panel-kit/paf/ts/pkjs/app';
import weather from '../../../../libs/panel-kit/paf/ts/weather/feature';
import phone from '../../../../libs/panel-kit/paf/ts/phone/feature';
import { phoneOnlyKeys } from '../../../../libs/panel-kit/paf/ts/pkjs/phone-only-keys';
import { BUILDER_KEYS } from '../../../../libs/panel-kit/src/pkjs/phone-only-keys';
import { FAMILY_PLUGIN_TEXTS } from '../../../../libs/panel-kit/src/pkjs/plugins/plugin-texts';
import { familyReadings } from '../../../../libs/panel-kit/src/pkjs/plugins/plugin-readings';
import settingsConfig from './config';

app.startPebbleApp({
  settingsConfig,
  features: [weather, phone, familyReadings(), phoneOnlyKeys(BUILDER_KEYS)],
  pluginTexts: FAMILY_PLUGIN_TEXTS,
});
