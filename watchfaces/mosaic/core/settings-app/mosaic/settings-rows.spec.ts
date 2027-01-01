/**
 * Specs for which of mosaic's settings rows show.
 *
 * A section with no row showing gets no card, so Weather Location has to leave nothing while a plugin is the
 * source.
 */

import { describe, expect, test } from 'vitest';
import { locationSection } from '../../../paf/ts/pkjs/config-builder';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import { readPage } from '../../../paf/plugins/settings/app/rows/page.ts';
import { rowsShown } from '../../../paf/plugins/settings/app/rows/settings-rows/settings-rows.ts';

describe('rowsShown', () => {
  /** The Weather Location section as the app reads it, after the intro section the page leads with. */
  function locationCard() {
    return readPage([locationSection({ location: { gpsDefault: true }, ownPage: true }) as ClayConfigItem], 'emery').sections[0];
  }

  /** A card the Settings page draws with no row showing stands as a Weather Location header over nothing. */
  test('leaves no Weather Location row while the weather comes from a plugin', () => {
    const result = rowsShown(locationCard(), { WEATHER_PROVIDER: 'plugin', LOCATION_USE_GPS: true });

    expect(result).toEqual([]);
  });

  /** Open-Meteo fetches for the place set here, so its rows have to stay for the wearer to set it. */
  test('keeps the Weather Location rows while Open-Meteo is the source', () => {
    const result = rowsShown(locationCard(), { WEATHER_PROVIDER: 'openmeteo', LOCATION_USE_GPS: true }).map((row) => row.key);

    expect(result).toEqual(['LOCATION_USE_GPS', 'LOCATION_GPS_FALLBACK', 'LOCATION_NAME']);
  });
});
