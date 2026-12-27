/**
 * A phone for Chrome: it answers the settings app the way a face's phone code would, so the app can be
 * clicked through on a computer.
 *
 * It keeps the settings in the browser's localStorage, logs what would go to the watch, and serves a few
 * made up plugins and complication picks. The page it hands over is the face's own config.ts with the
 * weather provider's plugin choice added, standing in for the fold the phone does each time the page
 * opens. Add `?platform=gabbro` to open as a round watch, or `?fail=1` to have every save fail.
 */

import { dropRows } from '../../../paf/ts/clay/rows';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import type { CopiedInstance } from '../../../paf/ts/plugin-sources/plugin-copy';
import type { PanelCatalogue } from '../../../paf/ts/readings/plugin-panels';
import type { SettingValue } from '../data';
import type { Host, Opened } from '../host';

/** What the fake phone logs, which the dev page shows in its watch log. */
export interface LogEntry {
  at: string;
  kind: 'save' | 'read' | 'link';
  text: string;
}

// how long the fake phone takes to answer, so the page shows its waiting states
const ANSWER_MS = 500;
const READ_MS = 900;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const HOME_UUID = '8a3f4c2e-1d5b-4e7a-9c0f-2b6d8e4a1c3f';
const PHONE_UUID = '3c9e7b1a-5f2d-4a8c-b6e0-9d4f1a7c2e5b';
const PEAK_UUID = '6d2a8f4c-9b1e-4c7d-a3f5-0e8b2c6d4a9f';
const SKY_UUID = '9e4b1d7a-2c5f-4a8e-b0d3-7f1a6c9e2b4d';
const ALERTS_UUID = '4f7c2a9e-8d1b-4e6a-a5c3-2b9d0e7f1a6c';
const MARKETS_UUID = '7b1e5c3a-6d9f-4b2e-8a4c-1f0d3e9b7a5c';

/**
 * The made up plugins: a home dashboard, a phone status plugin, an altitude plugin, a weather plugin with
 * a place named past the 32 bytes a panel keeps, a notifications plugin behind a permission, listed
 * as an object the way the Pebble app lists it, and a stocks and crypto plugin shaped like Stocks + Crypto,
 * one declaration serving both items with a ticker for each instance.
 */
const PLUGINS: PanelCatalogue['plugins'] = [
  {
    uuid: HOME_UUID,
    name: 'Home Hub',
    sources: [
      { category: 'home', items: ['sensors'], supportsMultiple: true, properties: { temperature: ['numericValue'], humidity: ['numericValue'], door: ['shortText'], solar: ['numericValue'], battery: ['numericValue'] } },
      { category: 'home', items: ['energy'], properties: { usedToday: ['numericValue'], cost: ['shortText'] } },
    ],
  },
  {
    uuid: PHONE_UUID,
    name: 'Phone Status',
    sources: [{ category: 'phone', items: ['battery'], properties: { level: ['numericValue'], charging: ['boolean'], network: ['shortText'] } }],
  },
  {
    uuid: PEAK_UUID,
    name: 'Peak Altimeter',
    sources: [{ category: 'outdoors', items: ['altitude'], properties: { altitude: ['numericValue'], ascentToday: ['numericValue'], pressure: ['numericValue'] } }],
  },
  {
    uuid: SKY_UUID,
    name: 'Sky Weather',
    sources: [{ category: 'weather', items: ['location'], supportsMultiple: true, properties: { temperature: ['numericValue'], condition: ['shortText'] }, callerPermissions: [{ name: 'Location' }] }],
  },
  {
    uuid: ALERTS_UUID,
    name: 'Alerts',
    sources: [{ category: 'notifications', items: ['notification'], properties: { title: ['shortText'], app: ['shortText'] }, callerPermissions: [{ name: 'Notifications', reason: 'To show your latest notification' }] }],
  },
  {
    uuid: MARKETS_UUID,
    name: 'Stocks + Crypto',
    sources: [
      {
        category: 'finance',
        items: ['stock', 'crypto'],
        supportsMultiple: true,
        properties: {
          ticker: ['shortText'],
          name: ['shortText'],
          price: ['shortText', 'longText', 'numericValue'],
          day_change: ['shortText', 'longText', 'numericValue'],
          day_change_percent: ['shortText', 'longText', 'numericValue'],
          currency: ['shortText'],
          updated: ['timestamp', 'shortText'],
          source: ['shortText', 'longText'],
          market: ['shortText'],
          status: ['shortText'],
        },
      },
    ],
  },
];

/** One quote as the phone keeps it, each change a plain number. */
function quote(ticker: string, name: string, price: string, change: string, percent: string, market: string): CopiedInstance {
  return {
    id: ticker,
    name,
    values: { ticker, name, price, day_change: change, day_change_percent: percent, currency: 'USD', updated: '4:00 PM', source: 'AlphaV', market },
    kinds: { price: 'number', day_change: 'number', day_change_percent: 'number' },
  };
}

/** The copy the phone kept from the last read of each plugin. */
function copyOf(jitter: number): PanelCatalogue['copy'] {
  const temp = (20.5 + jitter).toFixed(1);

  return {
    [HOME_UUID]: {
      name: 'Home Hub',
      sources: {
        'home/sensors': [
          { id: 'living', name: 'Living Room', values: { temperature: temp + ' C', humidity: '41%', door: 'CLOSED', solar: '3.4 kW', battery: '88%' }, kinds: { temperature: 'number', humidity: 'percent', solar: 'number', battery: 'percent' } },
          { id: 'garage', name: 'Garage', values: { temperature: '12.0 C', humidity: '63%', door: 'OPEN', solar: '0 kW', battery: '54%' }, kinds: { temperature: 'number', humidity: 'percent', solar: 'number', battery: 'percent' } },
        ],
        'home/energy': [{ id: '#0', name: '', values: { usedToday: '7.2/12 kWh', cost: '$1.84' }, kinds: { usedToday: 'range' } }],
      },
    },
    [SKY_UUID]: {
      name: 'Sky Weather',
      sources: { 'weather/location': [{ id: 'f3a1c9e2-7b4d-4e8a-9c6f-1d2e3f4a5b6c', name: 'Llanfairpwllgwyngyll, Isle of Anglesey, Wales', values: { temperature: '9 C', condition: 'RAIN' }, kinds: { temperature: 'number' } }] },
    },
    [PHONE_UUID]: {
      name: 'Phone Status',
      sources: { 'phone/battery': [{ id: '#0', name: 'Pixel', values: { level: 74 - Math.round(jitter * 2) + '%', charging: 'NO', network: '5G' }, kinds: { level: 'percent' } }] },
    },
    [ALERTS_UUID]: {
      name: 'Alerts',
      sources: { 'notifications/notification': [{ id: '#0', name: '', values: { title: 'Your parcel from the post office is out for delivery today', app: 'Messages' } }] },
    },
    [MARKETS_UUID]: {
      name: 'Stocks + Crypto',
      sources: {
        'finance/stock': [quote('AAPL', 'Apple Inc.', '$' + (150.12 + jitter).toFixed(2), '-1.25', '-0.83%', 'CLOSED'), quote('MSFT', 'Microsoft', '$98.00', '+3.40', '+3.59%', 'CLOSED')],
        'finance/crypto': [quote('BTC-USD', 'Bitcoin', '$' + (64210 + Math.round(jitter * 10)).toLocaleString('en-US'), '+812', '+1.28%', 'OPEN'), quote('ETH-USD', 'Ethereum', '$3,412', '-21', '-0.61%', 'OPEN')],
      },
    },
  };
}

/** What each complication is set to in the Pebble app, as the page names it, with its reading now. */
const COMPLICATIONS: PanelCatalogue['complications'] = [
  { number: 1, label: 'Complication 1', value: 'Weather: Temperature', reading: '21 C', pick: { category: 'weather', item: 'current', index: 0, property: 'temperature' } },
  { number: 2, label: 'Complication 2', value: 'Phone: Battery', reading: '74%', pick: { category: 'phone', item: 'battery', index: 0, property: 'level' } },
  { number: 3, label: 'Complication 3', value: 'Calendar: Next Event', reading: '2:59 PM', pick: { category: 'calendar', item: 'events', index: 0, property: 'start' } },
  { number: 4, label: 'Complication 4', value: 'Weather: Pressure', reading: '1013 hPa', pick: { category: 'weather', item: 'current', index: 0, property: 'pressure' } },
  { number: 5, label: 'Complication 5', value: '', reading: '' },
];

/** The places the fake search knows. */
const PLACES = [
  { label: 'London, England', lat: 51.51, lon: -0.13, tz: 'Europe/London', offset: 0 },
  { label: 'Tokyo, Japan', lat: 35.68, lon: 139.69, tz: 'Asia/Tokyo', offset: 540 },
  { label: 'Toronto, Ontario', lat: 43.65, lon: -79.38, tz: 'America/Toronto', offset: -300 },
  { label: 'Vancouver, British Columbia', lat: 49.28, lon: -123.12, tz: 'America/Vancouver', offset: -480 },
  { label: 'Phoenix, Arizona', lat: 33.45, lon: -112.07, tz: 'America/Phoenix', offset: -420 },
  { label: 'Sydney, Australia', lat: -33.87, lon: 151.21, tz: 'Australia/Sydney', offset: 660 },
];

/**
 * The face's page with the plugin choice added to each select that carries a plugin source and to the
 * weather's Data Source, with the notes under them, the way the plugin sources fold adds them on a phone
 * that has a plugin serving each.
 */
function fold(config: ClayConfigItem[]): ClayConfigItem[] {
  const page = JSON.parse(JSON.stringify(config)) as ClayConfigItem[];

  const walk = (items: ClayConfigItem[]) => {
    for (let index = 0; index < items.length; index++) {
      const item = items[index];

      if (item.items) {
        walk(item.items);
      }

      if (item.type === 'select' && item.pluginSource && item.messageKey && item.options) {
        item.options = [...item.options, { label: 'Pebble App: Preferred Source', value: 'plugin' }];
        items.splice(index + 1, 0, {
          type: 'pluginNote',
          tone: 'info',
          defaultValue: 'Reads from the plugin you picked for ' + item.pluginSource.category + ' in the Pebble app.',
          visibleWhen: { key: item.messageKey, in: ['plugin'] },
        } as ClayConfigItem);
        index++;
      }

      // the weather feature's fold offers the plugin on the face's own Data Source, and moves the select's
      // help into a plain note under it that hides while the plugin is picked
      if (item.type === 'select' && item.messageKey === 'WEATHER_PROVIDER' && item.options) {
        item.options = [...item.options, { label: 'Pebble App: Preferred Source', value: 'plugin' }];

        if (item.description) {
          items.splice(index + 1, 0, { type: 'pluginNote', tone: 'plain', defaultValue: item.description, visibleWhen: { key: item.messageKey, notIn: ['plugin'] } } as ClayConfigItem);
          delete item.description;
          index++;
        }
      }
    }
  };

  walk(page);
  // every plugin here is on, so no note lands under an empty mark the face left for one. the providers'
  // last pass takes those marks off, and a card left with only its heading goes too
  dropRows(page, (item) => item.type === 'text' && item.pluginSourceRows !== undefined && item.defaultValue === undefined);

  return page;
}

/** The time now as the log shows it. */
function clock(): string {
  return new Date().toLocaleTimeString();
}

/**
 * Makes the fake phone for one face.
 *
 * @param face The face's name, which keeps each face's saved settings apart.
 * @param config The face's own settings page.
 * @param log Hears every entry the fake phone logs.
 * @return The host.
 */
export function fakeHost(face: string, config: ClayConfigItem[], log: (entry: LogEntry) => void): Host {
  const storeKey = 'mosaic-settings-dev:' + face;
  const query = new URLSearchParams(location.search);
  const failing = query.get('fail') === '1';
  let reads = 0;
  const catalogue = (copy: PanelCatalogue['copy']): PanelCatalogue => ({ plugins: PLUGINS, copy, complications: COMPLICATIONS });

  const kept = (): Record<string, unknown> => {
    try {
      return JSON.parse(localStorage.getItem(storeKey) || '{}');
    } catch {
      return {};
    }
  };

  return {
    async getSettings(): Promise<Opened> {
      await wait(ANSWER_MS);

      // a key the phone has nothing for is left out, so the app reads the page's own default for it
      return { page: fold(config), values: kept(), platform: query.get('platform') || 'emery' };
    },
    async saveSettings(values: Record<string, SettingValue>) {
      await wait(ANSWER_MS);

      if (failing) {
        log({ at: clock(), kind: 'save', text: 'The phone could not be reached, so nothing was saved' });
        return { error: 'The phone did not answer' };
      }

      const before = kept();
      const changed = Object.keys(values).filter((key) => JSON.stringify(before[key]) !== JSON.stringify(values[key]));

      localStorage.setItem(storeKey, JSON.stringify({ ...before, ...values }));
      console.log('settings sent to the watch', values);
      log({ at: clock(), kind: 'save', text: changed.length === 0 ? 'Saved, nothing new' : 'Saved ' + changed.map((key) => key + ' = ' + String(values[key]).slice(0, 80)).join('\n') });

      return {};
    },
    async readCatalogue() {
      await wait(ANSWER_MS);

      return catalogue(copyOf(0));
    },
    async readPlugin(uuid: string) {
      await wait(READ_MS);
      reads += 1;
      log({ at: clock(), kind: 'read', text: 'Read ' + (PLUGINS.find((plugin) => plugin.uuid === uuid) || { name: uuid }).name });

      return catalogue(copyOf(reads * 0.3));
    },
    async searchPlaces(text: string) {
      await wait(300);

      const wanted = text.trim().toLowerCase();

      return PLACES.filter((place) => wanted && place.label.toLowerCase().includes(wanted)).map((place) => ({
        label: place.label,
        value: JSON.stringify({ lat: place.lat, lon: place.lon, label: place.label, offset: place.offset, tz: place.tz }),
      }));
    },
    openLink(url: string) {
      log({ at: clock(), kind: 'link', text: 'Opened ' + url });
      window.open(url, '_blank', 'noopener');
    },
  };
}
