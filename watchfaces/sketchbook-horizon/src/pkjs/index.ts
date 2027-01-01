/**
 * PebbleKit JS entry point.
 *
 * Thin wrapper over the shared bootstrap (see paf/ts/pkjs/app.ts). This face draws the
 * weather rather than spelling it out, and it needs the sunrise and sunset to place the sun
 * on its arc, which is why its appinfo declares the extra weather keys. Everything else is
 * shared.
 */
import app from '../../paf/ts/pkjs/app';
import { phoneOnlyKeys } from '../../paf/ts/pkjs/phone-only-keys';
import weather from '../../paf/ts/weather/feature';
import readings from '../../paf/ts/readings/feature';
import settingsConfig from './config';
import { SPOT_CHARS } from './reading-chars';
import statsSpots from './stats-spots';

app.startPebbleApp({
  settingsConfig,
  // weather with no coordinates, since this face never displays them, the Pebble app's complications as
  // text for the stats spots, fitted to what the spot fonts hold, and the third spot opened on the
  // distance the Tracks Readout shows. the five saved setups are the settings page's own, and the watch wears its
  // three looks from their own keys, so the library would spend a few hundred bytes of every save and preview for
  // nothing
  features: [weather, readings.with({ labelChars: SPOT_CHARS, valueChars: SPOT_CHARS }), statsSpots, phoneOnlyKeys(['APPEARANCE_SETUPS'])],
});
