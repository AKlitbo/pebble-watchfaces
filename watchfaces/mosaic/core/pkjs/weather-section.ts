/**
 * The Weather section of the settings page.
 *
 * Both faces in the family offer the same providers and store them under the same keys, so the
 * family's wording is written once here rather than twice and drifting. The framework lays the
 * section out, with the Data Source first and the unit rows that hide while a Pebble app plugin is
 * picked under it.
 *
 * The page is the family's own, so the Data Source offers Open-Meteo with no key row, and the phone
 * adds the Pebble app plugin beside it. With no plugin on the phone the page drops a Data Source with
 * nothing to pick between.
 */

import type { ClayConfigItem } from '../../paf/ts/clay/types';
import { weatherSection as frameworkWeather } from '../../paf/ts/pkjs/config-builder';
import { select } from '../../paf/ts/pkjs/config-rows';

const HELP = "Where the weather comes from. Pebble App: Preferred Source uses the first location in the Pebble app's weather settings. For OpenWeatherMap or WeatherAPI.com, install the Weather Enhanced plugin and pick Preferred Source.";

/**
 * The whole section, ready to drop into the page.
 *
 * @return The Weather section with the source picker, the units, and the wind direction.
 */
export function weatherSection(): ClayConfigItem {
  return frameworkWeather({
    ownPage: true,
    weather: {
      description: HELP,
      link: { label: 'Get Our Weather Enhanced Plugin', url: 'https://apps.repebble.com/weather-enhanced_f62c8e74dd3c4157abf09a49' },
    },
    temperature: {},
    wind: {},
    weatherItems: [
      // the watch draws the direction itself, so this shows whatever the weather comes from
      select('WEATHER_WIND_DIRECTION', 'Wind Direction', [
        { label: 'Arrow (Blowing From)', value: 0 },
        { label: 'Arrow (Blowing Toward)', value: 1 },
        { label: 'Compass Letters', value: 2 },
      ], 0),
    ],
  }) as ClayConfigItem;
}
