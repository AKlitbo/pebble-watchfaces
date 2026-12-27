/**
 * The Weather section of the settings page.
 *
 * Both faces in the family offer the same units and the same providers and store them under the
 * same keys, so the rows are built once here rather than written out twice and drifting.
 *
 * Open-Meteo is the default because it needs no key, so a fresh install shows real weather
 * without anyone having to sign up for anything. Each face's providers list adds the Pebble app plugin
 * beside it, and with no plugin on the phone the page drops a Data Source with nothing to pick between.
 *
 * The Data Source comes first. On a face built with the weather plugin, the framework's page hook puts
 * the select first anyway, so the section reads the same with the plugin or without it.
 * The plugin's weather comes in the plugin's own units, so the unit rows hide while it is picked.
 */

import type { ClayConfigItem } from '../../paf/ts/clay/types';
import { select, heading, WIND_UNIT_OPTIONS } from '../../paf/ts/pkjs/config-rows';

// the units only mean something for a fetch, so they hide while the weather comes from a Pebble app
// plugin. a face built without a plugin define ignores the mark
const HIDES = { pluginSourceHides: 'WEATHER_PROVIDER' };

/**
 * The source picker. The settings app draws its link as a button to our plugin's store page under the
 * help, and Clay ignores the field. The type carries the link, since a Clay item declares no such field.
 */
function dataSource(): ClayConfigItem & { link: { label: string; url: string } } {
  return {
    ...select('WEATHER_PROVIDER', 'Data Source', [
      { label: 'Open-Meteo (Free, No Key)', value: 'openmeteo' },
    ], 'openmeteo', "Where the weather comes from. Pebble App: Preferred Source uses the first location in the Pebble app's weather settings. For OpenWeatherMap or WeatherAPI.com, install the Weather Enhanced plugin and pick Preferred Source."),
    link: { label: 'Get Our Weather Enhanced Plugin', url: 'https://apps.repebble.com/weather-enhanced_f62c8e74dd3c4157abf09a49' },
  };
}

/**
 * The whole section, ready to drop into the page.
 *
 * @return The Weather section with the source picker and the units.
 */
export function weatherSection(): ClayConfigItem {
  return {
    type: 'section',
    items: [
      heading('Weather'),
      dataSource(),
      {
        ...select('WEATHER_TEMPERATURE_UNIT', 'Temperature Unit', [
          { label: 'Celsius (°C)', value: 0 },
          { label: 'Fahrenheit (°F)', value: 1 },
        ], 0),
        ...HIDES,
      },
      { ...select('WEATHER_WIND_UNIT', 'Wind Speed Unit', WIND_UNIT_OPTIONS, 0), ...HIDES },
      // the watch draws the direction itself, so this shows whatever the weather comes from
      select('WEATHER_WIND_DIRECTION', 'Wind Direction', [
        { label: 'Arrow (Blowing From)', value: 0 },
        { label: 'Arrow (Blowing Toward)', value: 1 },
        { label: 'Compass Letters', value: 2 },
      ], 0),
    ],
  };
}
