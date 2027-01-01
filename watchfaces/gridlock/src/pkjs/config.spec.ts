/**
 * Specs for Gridlock's settings page. page-checks.ts in panel-kit holds the checks it shares with
 * Sidereel, and the rest are about what only this page has.
 *
 * Picking the Pebble app as the weather source has to take every row that only feeds the
 * phone's own fetch off the page, and fold the Weather Location card away whole. The marks that do
 * it sit in the face and panel-kit, and one unmarked row added to the card leaves it on screen
 * doing nothing. Running the framework's page hook over the real page catches that here.
 *
 * The page saves each panel by its id and offers it at the sizes it lists, and the watch draws that
 * id from its own catalogue at the sizes its C allows. Both compile on their own, so a panel added to
 * one and not the other, or at different sizes, leaves a blank tile where the wearer placed it.
 * Reading the C catalogue beside the page's panel list catches that. watch-catalogue.ts in
 * panel-kit reads the C, and checks for both faces the colours each panel borrows and paints inside it, that
 * the colours for every panel fit the watch, and that both sides leave out the same heart panels on a
 * round watch.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, test, expect } from 'vitest';
import config from './config';
import moduleMeta from './module-meta';
import { checkPage } from '../../../../libs/panel-kit/src/pkjs/testing/page-checks';
import { checkHeartPanels, checkPanelColours, readWatchCatalogue } from '../../../../libs/panel-kit/src/settings-app/testing/watch-catalogue';
import type { WatchPanel } from '../../../../libs/panel-kit/src/settings-app/testing/watch-catalogue';
import { layoutModules, sectionHolding } from '../../../../libs/panel-kit/src/pkjs/testing/page-keys';
import type { PageModule } from '../../../../libs/panel-kit/src/pkjs/testing/page-keys';
import { serializeAppearance, setFlag } from '../../../../libs/panel-kit/src/settings-app/services/codec/look-codec';
import type { FlagMap } from '../../../../libs/panel-kit/src/settings-app/models/panel.models';
import { pluginSourcePage } from '../../../../libs/panel-kit/paf/ts/plugin-sources/page';
import { WEATHER_STANDARD } from '../../../../libs/panel-kit/paf/ts/plugin-sources/standard';
import { allItems, conditionsOf, ruleNames } from '../../../../libs/panel-kit/paf/ts/clay/rows';
import { messageKeysFrom } from '../../../../libs/panel-kit/paf/tools/pkjs/settings-page.ts';
import type { ClayConfigItem, VisibilityCondition, VisibilityRule } from '../../../../libs/panel-kit/paf/ts/clay/types';

const appinfoPath = path.resolve(import.meta.dirname, '../../pebble.appinfo.json');

// the face's own keys plus the ones its plugin defines bring, such as WEATHER_PROVIDER, which the
// build adds to the manifest the way the page sees them
const messageKeys = messageKeysFrom(appinfoPath);

checkPage({ config: config as ClayConfigItem[], appinfoPath: appinfoPath, meta: moduleMeta });
checkPanelColours(config, path.resolve(import.meta.dirname, '../..'));
checkHeartPanels(config, path.resolve(import.meta.dirname, '../..'));

/** A phone with the Pebble app's built-in weather plugin. */
const BUILT_IN_PLUGINS = [
  { uuid: '00000000-0000-0000-0001-000000000002', name: 'Weather', sources: [{ category: 'weather', items: ['location'], properties: {} }] },
];

/** The page as the phone opens it on a plugin build, with the weather's page hook run over a copy. */
function pluginPage(): ClayConfigItem[] {
  const page = JSON.parse(JSON.stringify(config)) as ClayConfigItem[];
  const state = { pluginUuid: null, lastError: null, lastEmpty: false };

  pluginSourcePage(page, {
    selectKey: 'WEATHER_PROVIDER',
    category: 'weather',
    item: 'location',
    plugins: BUILT_IN_PLUGINS,
    messageKeys,
    state,
    standard: WEATHER_STANDARD,
    texts: {},
    movesBelow: 'LOCATION_USE_GPS',
  });
  return page;
}

/**
 * The message keys of the rows hidden under the given picks, read the way the page's
 * dependentVisibility reads them. A control not picked holds its default.
 */
function hiddenKeys(page: ClayConfigItem[], picks: Record<string, unknown>): string[] {
  const rows = allItems(page);
  const values: Record<string, unknown> = {};

  rows.forEach((row) => {
    if (row.messageKey) {
      values[row.messageKey] = row.defaultValue;
    }
  });
  Object.assign(values, picks);

  return rows
    .filter((row) => row.messageKey && !conditionsOf(row).every((rule) => ruleHolds(rule, values)))
    .map((row) => row.messageKey as string);
}

/** Whether a visibleWhen entry lets its row show, a plain condition holding or any one inside its anyOf. */
function ruleHolds(rule: VisibilityRule, values: Record<string, unknown>): boolean {
  if ('anyOf' in rule) {
    return rule.anyOf.some((condition) => conditionHolds(condition, values[condition.key]));
  }

  return conditionHolds(rule, values[rule.key]);
}

/** Whether a row's condition lets it show for a value, an in list naming it or a notIn list leaving it out. */
function conditionHolds(condition: VisibilityCondition, value: unknown): boolean {
  const named = (list: Array<string | number | boolean>) => list.some((listed) => String(listed) === String(value));

  return 'notIn' in condition ? !named(condition.notIn) : named(condition.in);
}

describe('config page with the Pebble app plugins', () => {
  /** A row left showing under the plugin does nothing, and reads as a setting the watch still uses. */
  test('picking Preferred Source hides the unit and location rows', () => {
    const page = pluginPage();

    const result = hiddenKeys(page, { WEATHER_PROVIDER: 'plugin' });

    expect(result).toEqual(expect.arrayContaining(['WEATHER_TEMPERATURE_UNIT', 'WEATHER_WIND_UNIT', 'LOCATION_USE_GPS', 'LOCATION_GPS_FALLBACK', 'LOCATION_NAME']));
  });

  /** The clock reads the time zone whatever the weather source, so the plugin must never take it off the page. */
  test('picking Preferred Source keeps the alternate time zone', () => {
    const page = pluginPage();

    const result = hiddenKeys(page, { WEATHER_PROVIDER: 'plugin' });

    expect(result).not.toContain('CLOCK_TIMEZONE_1');
  });

  /** Switching back has to bring every row the plugin hid, or an Open-Meteo wearer loses their city. */
  test('switching back to Open-Meteo shows the rows again', () => {
    const page = pluginPage();

    const result = hiddenKeys(page, { WEATHER_PROVIDER: 'openmeteo' });

    expect(result).not.toContain('LOCATION_USE_GPS');
    expect(result).not.toContain('LOCATION_NAME');
  });

  /**
   * Clay draws a section as a card and only the hook's hideWhenEmpty folds one away. A heading or a
   * row in the card without the mark leaves an empty card behind once the plugin is picked.
   */
  test('the Weather Location card folds away whole', () => {
    const page = pluginPage();

    const result = sectionHolding(page, 'LOCATION_USE_GPS');

    expect(result?.hideWhenEmpty).toBe(true);
    expect((result?.items || []).every((row) => conditionsOf(row).some((rule) => ruleNames(rule, 'WEATHER_PROVIDER')))).toBe(true);
  });
});

describe('config page plugin notes', () => {
  /**
   * The events, quotes, phone battery, track, and complications only come from plugins, so the page's notes
   * are the one place a wearer learns how to get them. With no row marked for a kind its note lands in a
   * card of its own at the foot of the page, which the settings app titles Settings beside the real one.
   */
  test.each(['calendar', 'stocks', 'phone', 'music', 'readings'])('one row is marked to take the %s notes', (kind) => {
    const result = allItems(config as ClayConfigItem[]).filter((row) => row.pluginSourceRows === kind);

    expect(result).toHaveLength(1);
  });
});

describe('layout panels against the watch catalogue', () => {
  const { ids, defs, panels } = readWatchCatalogue(path.resolve(import.meta.dirname, '../..'));
  const modules = layoutModules(config) as PageModule[];
  const placeable = modules.filter((module) => module.value !== 0 && (module.sizes || []).length > 0);

  /** The page saves a panel's id, so an id the watch draws nothing for leaves a blank tile where the wearer placed it. */
  test('every panel on the page is one the watch draws', () => {
    const result = placeable.filter((module) => !defs.has(ids[module.value])).map((module) => `${module.label} (${module.value})`);

    expect(result).toEqual([]);
  });

  /**
   * The watch drops a cell whose panel does not allow its size, so a size the page offers and the C
   * leaves out lets the wearer place a panel that never shows.
   */
  test('every panel offers the sizes the watch draws it at', () => {
    const result = placeable
      .filter((module) => panels.has(defs.get(ids[module.value]) || ''))
      .filter((module) => {
        const watch = panels.get(defs.get(ids[module.value]) as string) as WatchPanel;

        return [...(module.sizes || [])].sort().join(',') !== watch.sizes.join(',');
      })
      .map((module) => module.label);

    expect(result).toEqual([]);
  });

  /**
   * The watch cuts a list of header and border switches too long for its buffer, so the last panel would
   * lose its switches for a wearer who changed them all.
   */
  test('the switches for every panel at once fit the watch', () => {
    const keys = fs.readFileSync(path.resolve(import.meta.dirname, '../c/persist_keys.h'), 'utf8');
    const room = Number((/#define PANEL_KIT_CUSTOM_FLAGS_LEN\s+(\d+)/.exec(keys) || [])[1]);
    const borderless: FlagMap = {};

    placeable.forEach((module) => (module.sizes || []).forEach((size) => setFlag(borderless, module.value, size, true)));

    const result = serializeAppearance({}, {}, borderless).split('|')[1];

    expect(result.length).toBeGreaterThan(placeable.length * 3);
    expect(result.length).toBeLessThan(room);
  });

  /** The size and colour checks pass just as happily on panels they could not read, which would prove nothing. */
  test('the C reading finds every panel on the page', () => {
    const result = placeable.filter((module) => !panels.has(defs.get(ids[module.value]) || '')).map((module) => module.label);

    expect(result).toEqual([]);
  });

});
