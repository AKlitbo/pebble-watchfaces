/**
 * Specs for the settings rows' logic.
 *
 * A location row reads back both forms a place is kept in, and its search shows
 * only the reply to the latest ask, since the phone can answer an older one last. A note's store link
 * has to reach the phone's openLink with its own address, and stop the page loading the store in its place.
 * A section with no row showing gets no card, so Weather Location has to leave nothing while a plugin is the source.
 * A plain note is the help the phone moved out of a select, so it goes back under the select rather than
 * in the warning box, and a real warning keeps its box.
 */

import { describe, expect, test } from 'vitest';
import { followLink, inputWarning, linkName, placeLabel, placeSearch, rowsShown, withPlainHelp } from './settings-rows.ts';
import type { Place, SearchState } from './settings-rows.ts';
import { readPage } from '../../model/page.ts';
import type { RowLink } from '../../model/page.ts';
import type { ClayConfigItem } from '../../../../paf/ts/clay/types';
import { locationSection } from '../../../pkjs/location-section';

describe('placeLabel', () => {
  /** A weather location is kept as JSON, and showing the raw blob would bury the city's name. */
  test('reads the label out of a saved place', () => {
    const result = placeLabel(JSON.stringify({ lat: 43.65, lon: -79.38, label: 'Toronto, Ontario' }));

    expect(result).toBe('Toronto, Ontario');
  });

  /** A time zone row picked on the Clay page is kept as "offset,label", so the offset alone would show. */
  test('reads the label after the offset of a time zone kept as text', () => {
    const result = placeLabel('-300,New York');

    expect(result).toBe('New York');
  });

  /** An empty value is no place, so the row has to say none is picked rather than show a blank. */
  test('reads nothing for an empty value', () => {
    const result = placeLabel('');

    expect(result).toBe('');
  });
});

/** A search whose replies the test hands back by hand, in whatever order it likes. */
function heldSearch() {
  const asks: { text: string; answer: (places: Place[]) => void; fail: () => void }[] = [];
  const states: SearchState[] = [];
  const search = (text: string) =>
    new Promise<Place[]>((resolve, reject) => {
      asks.push({ text, answer: resolve, fail: () => reject(new Error('no reply')) });
    });

  return { asks, states, searcher: placeSearch(search, (state) => states.push(state)) };
}

const TORONTO: Place = { label: 'Toronto, Ontario', value: '{"label":"Toronto, Ontario"}' };
const VANCOUVER: Place = { label: 'Vancouver, British Columbia', value: '{"label":"Vancouver, British Columbia"}' };

describe('placeSearch', () => {
  /** The places the wearer asked for have to land once the phone answers. */
  test('shows searching and then the places found', async () => {
    const { asks, states, searcher } = heldSearch();

    searcher.find('Tor');
    asks[0].answer([TORONTO]);
    await Promise.resolve();

    expect(states).toEqual([{ kind: 'searching' }, { kind: 'found', places: [TORONTO] }]);
  });

  /** An older reply landing last would cover the newer search's places with the ones the wearer moved on from. */
  test('drops the reply to an older ask that lands after a newer one', async () => {
    const { asks, states, searcher } = heldSearch();

    searcher.find('Tor');
    searcher.find('Van');

    asks[1].answer([VANCOUVER]);
    asks[0].answer([TORONTO]);
    await Promise.resolve();

    const result = states[states.length - 1];

    expect(result).toEqual({ kind: 'found', places: [VANCOUVER] });
  });

  /** A failed ask has to say so, or the row sits on Searching for good. */
  test('shows a failed ask', async () => {
    const { asks, states, searcher } = heldSearch();

    searcher.find('Tor');

    asks[0].fail();
    await Promise.resolve();
    await Promise.resolve();

    const result = states[states.length - 1];

    expect(result).toEqual({ kind: 'failed' });
  });

  /** Once a place is picked the list closes, and a reply still out must not open it again. */
  test('ignores a reply that lands after the results were cleared', async () => {
    const { asks, states, searcher } = heldSearch();

    searcher.find('Tor');
    searcher.clear();

    asks[0].answer([TORONTO]);
    await Promise.resolve();

    const result = states[states.length - 1];

    expect(result).toEqual({ kind: 'idle' });
  });
});

const CALENDAR_STORE = 'https://apps.repebble.com/calendar-ical_22c2e12ca01244bfac7e2660';

/** A page with one section whose note carries the given link. */
function pageWithLink(link: unknown): ClayConfigItem[] {
  return [
    {
      type: 'section',
      items: [{ type: 'heading', defaultValue: 'Calendar' }, { type: 'text', defaultValue: 'Next Event shows your calendar.', link } as ClayConfigItem],
    },
  ];
}

describe('store links', () => {
  /** A note's link that never reaches the phone leaves the wearer tapping a button that opens nothing. */
  test("hands a note item's link to the host to open", () => {
    const row = readPage(pageWithLink({ label: 'Get Our Calendar Enhanced + iCal Plugin ›', url: CALENDAR_STORE }), 'emery').sections[0].rows[0];
    const opened: string[] = [];
    let stopped = false;

    followLink((url) => opened.push(url), row.link as RowLink)({ preventDefault: () => (stopped = true) });

    expect(opened).toEqual([CALENDAR_STORE]);
    expect(stopped).toBe(true);
  });

  /** A link to anything but a web page, such as a script, must never become a button on the page. */
  test('drops a link that is not a web address', () => {
    const result = readPage(pageWithLink({ label: 'Get It', url: 'javascript:alert(1)' }), 'emery').sections[0].rows[0].link;

    expect(result).toBeUndefined();
  });

  /** The arrow alone does not tell a screen reader the tap leaves the settings for the store. */
  test('names the link as opening the store page, without its arrow', () => {
    const result = linkName({ label: 'Get Our Stocks + Crypto Plugin ›', url: 'https://apps.repebble.com/stocks-crypto' });

    expect(result).toBe("Get Our Stocks + Crypto Plugin, opens the plugin's store page");
  });
});

describe('rowsShown', () => {
  /** The Weather Location section as the app reads it, after the intro section the page leads with. */
  function locationCard() {
    return readPage([locationSection()], 'emery').sections[0];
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

describe('withPlainHelp', () => {
  /** The Data Source as the phone's weather fold leaves it: the select with its link, and its help moved into a plain note. */
  function dataSourceRows(tone: string) {
    const page: ClayConfigItem[] = [
      {
        type: 'section',
        items: [
          { type: 'heading', defaultValue: 'Weather' },
          { type: 'select', messageKey: 'WEATHER_PROVIDER', label: 'Data Source', options: [{ label: 'Open-Meteo', value: 'openmeteo' }], link: { label: 'Get It', url: CALENDAR_STORE } } as ClayConfigItem,
          { type: 'pluginNote', tone, defaultValue: 'Where the weather comes from.' } as ClayConfigItem,
        ],
      },
    ];

    return readPage(page, 'emery').sections[0].rows;
  }

  /** Drawn on its own, the help lands in the warning box under the store link, as if something were wrong. */
  test('puts a plain note back under the select as its help', () => {
    const result = withPlainHelp(dataSourceRows('plain')).map((row) => [row.type, row.help]);

    expect(result).toEqual([['select', 'Where the weather comes from.']]);
  });

  /** A warning folded into help would read as a hint and lose the box that says something needs doing. */
  test('keeps a warning note as a row of its own', () => {
    const result = withPlainHelp(dataSourceRows('warning')).map((row) => row.type);

    expect(result).toEqual(['select', 'pluginNote']);
  });
});

describe('inputWarning', () => {
  const box = { type: 'input', key: 'HEALTH_GOAL_VIBE_CUSTOM' };

  /**
   * The Custom Vibration Pattern box took abc, 100,,200, or 99999,1 without a word. The watch skips what is not
   * a digit and holds each step to 10 to 10000 ms, so the wearer felt nothing, or a rhythm they never wrote.
   */
  test.each([
    ['abc', false],
    ['100,,200', false],
    ['99999,1', false],
    ['100,80,300', true],
    ['100, 80, 300', true],
    ['', true],
  ])('says what form %j takes when the watch would not play it as written', (text, fine) => {
    const result = inputWarning(box, text);

    expect(result === null).toBe(fine);
  });
});
