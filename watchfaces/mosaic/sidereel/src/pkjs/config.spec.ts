/**
 * Specs for the config page's message keys, date formats, and layout panels.
 *
 * A key the page sends but the appinfo never declared is the quietest failure in the whole
 * settings path: Clay maps an unknown key to the literal dict key "undefined0", the watch ignores
 * it, and the setting simply never works. Nothing warns, nothing throws, and it looks like a bug
 * in whatever feature the key belonged to. Comparing the two lists catches it here instead.
 *
 * This face draws its date with plain strftime, so it has no way to fill in the .beats token the
 * shared date list can carry. A {B} format reaching this page would render on the watch as the
 * literal braces, which reads as a corrupted date rather than an option that does not apply.
 *
 * The layout palette sorts panels by group, and a panel nobody grouped falls to Other at the end
 * where nobody looks for it. Checking every placeable panel against the group list catches a new
 * panel added without one.
 *
 * The page and the round watch each leave the heart panels out on their own. A panel on one list and not the
 * other is either a blank tile on a Round 2 or one its palette never offers, so the two are read side by side.
 *
 * The family core builds the Weather Location section and the time zone row, but the face places
 * them. Weather Location belongs after Weather, and the time zone in Clock, since the clock reads it
 * whatever the weather source.
 *
 * The four face colours paint nothing until Set Face Colours Yourself is on, so they and their reset
 * hide with it off.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, test, expect } from 'vitest';
import config from './config';
import { pageKeys, layoutModules, sectionHolding } from '../../../core/pkjs/testing/page-keys';
import { PALETTE_GROUPS } from '../../../core/pkjs/clay/builder/ts/layout/palette-groups';
import { HEART_PANELS } from '../../../core/pkjs/clay/builder/ts/layout/watch';
import { allItems } from '../../../paf/ts/clay/rows';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';

const appinfo = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, '../../pebble.appinfo.json'), 'utf8')
) as { messageKeys: string[] };

/** The values the date format select offers, wherever on the page it sits. */
function dateFormatValues(items: unknown): string[] {
  const found: string[] = [];

  function walk(node: unknown): void {
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }

    if (!node || typeof node !== 'object') {
      return;
    }

    const item = node as { messageKey?: unknown; options?: unknown; items?: unknown };

    if (item.messageKey === 'CLOCK_DATE_FORMAT' && Array.isArray(item.options)) {
      for (const option of item.options as Array<{ value?: unknown }>) {
        found.push(String(option.value));
      }
    }

    if (item.items) {
      walk(item.items);
    }
  }

  walk(items);
  return found;
}

describe('layout palette groups', () => {
  /** A panel with no group drops into Other at the end of the palette, where nobody looks for it. */
  test('every placeable panel sits in one of the palette groups', () => {
    const known = new Set<string>(PALETTE_GROUPS.map((group) => group.name));

    const result = layoutModules(config)
      .filter((module) => module.value !== 0 && (module.sizes || []).length > 0 && !known.has(module.group || ''))
      .map((module) => module.label);

    expect(result).toEqual([]);
  });

  /** The filter above passes just as happily on an empty list, which would prove nothing. */
  test('the layout builder carries its panels', () => {
    const result = layoutModules(config);

    expect(result.length).toBeGreaterThan(20);
  });
});

describe('panels on a round watch', () => {
  /** The Pebble Round 2 has no heart rate sensor, so a panel only one side leaves out is a blank tile there. */
  test('the watch skips the same heart panels the palette leaves out', () => {
    const catalog = fs.readFileSync(path.resolve(import.meta.dirname, '../c/engine/catalog.c'), 'utf8');
    const check = /#if !defined\(PBL_PLATFORM_GABBRO\)([\s\S]*?)#endif/.exec(catalog);

    const result = [...(check ? check[1] : '').matchAll(/case (MOD_\w+):/g)].map((match) => match[1]);

    expect(layoutModules(config).map((module) => module.label).filter((label) => HEART_PANELS.includes(label))).toEqual(['Heart Rate', 'HR Graph']);
    expect(result).toEqual(['MOD_HEALTH_HEARTRATE', 'MOD_HEALTH_HR_GRAPH']);
  });
});

describe('config page date formats', () => {
  /** This face draws its date with plain strftime, so a {B} token would reach the watch as text. */
  test('offers no date format carrying the .beats token', () => {
    const result = dateFormatValues(config).filter((value) => value.includes('{B}'));

    expect(result).toEqual([]);
  });

  /** The filter above passes just as happily on an empty list, which would prove nothing. */
  test('offers date formats at all', () => {
    const result = dateFormatValues(config);

    expect(result.length).toBeGreaterThan(10);
  });
});

describe('config page message keys', () => {
  /** The page has to actually carry some, or the walk above is silently finding nothing. */
  test('the page declares message keys', () => {
    const result = pageKeys(config);

    expect(result.length).toBeGreaterThan(20);
  });

  /** Every key the page sends must be one the watch was built to receive. */
  test('every key on the page is declared in the appinfo', () => {
    const declared = new Set(appinfo.messageKeys);

    const result = pageKeys(config).filter((key) => !declared.has(key));

    expect(result).toEqual([]);
  });

  /**
   * The rows the family builds from one shared source. A count alone would pass just as happily
   * with a whole section gone, and a missing section is a settings page quietly short of Health,
   * Location or Weather.
   */
  test('the shared family sections are on the page', () => {
    const onPage = new Set(pageKeys(config));

    for (const key of ['HEALTH_GOAL_STEPS', 'HEALTH_GOAL_VIBE_CUSTOM', 'LOCATION_USE_GPS', 'CLOCK_TIMEZONE_1', 'WEATHER_WIND_UNIT', 'WEATHER_WIND_DIRECTION', 'WEATHER_PROVIDER']) {
      expect(onPage.has(key), `${key} missing from the config page`).toBe(true);
    }
  });

  /** The night and Quiet Time layout keys, since they span the page, the appinfo and the C schema. */
  test('the night layout keys are wired end to end', () => {
    const onPage = new Set(pageKeys(config));

    for (const key of ['LAYOUT', 'LAYOUT_NIGHT', 'LAYOUT_QUIET', 'LAYOUT_NIGHT_MODE', 'LAYOUT_NIGHT_START', 'LAYOUT_NIGHT_END']) {
      expect(onPage.has(key), `${key} missing from the config page`).toBe(true);
      expect(appinfo.messageKeys, `${key} missing from the appinfo`).toContain(key);
    }
  });
});

describe('config page order', () => {
  /** Every location row only feeds the weather, so a wearer picks the source before the place. */
  test('the Weather card comes before the Weather Location card', () => {
    const page = config as ClayConfigItem[];
    const weather = sectionHolding(page, 'WEATHER_PROVIDER');
    const location = sectionHolding(page, 'LOCATION_USE_GPS');

    const result = page.indexOf(weather as ClayConfigItem);

    expect(weather).toBeDefined();
    expect(location).toBeDefined();
    expect(result).toBeGreaterThanOrEqual(0);
    expect(result).toBeLessThan(page.indexOf(location as ClayConfigItem));
  });

  /** The clock reads the time zone whatever the weather source, so the row belongs with the other clock settings. */
  test('the Clock card holds the Alternate Time Zone', () => {
    const page = config as ClayConfigItem[];

    const result = sectionHolding(page, 'CLOCK_TIMEZONE_1');

    expect(result).toBeDefined();
    expect(result).toBe(sectionHolding(page, 'CLOCK_TIME_FORMAT'));
  });
});

describe('config page face colours', () => {
  /** A colour row left showing with the switch off reads as a setting that does something, and it does not. */
  test('the four colours and their reset show only while the switch is on', () => {
    const rows = allItems(config as ClayConfigItem[]);
    const reset = rows.find((row) => row.id === 'resetFaceColors') as ClayConfigItem & { resetKeys: string[] };
    const faceRows = [reset, ...rows.filter((row) => reset.resetKeys.includes(row.messageKey || ''))];

    const result = faceRows.map((row) => row.visibleWhen);

    expect(faceRows).toHaveLength(reset.resetKeys.length + 1);
    expect(result.every((rule) => JSON.stringify(rule) === JSON.stringify({ key: 'APPEARANCE_FACE_COLORS', in: [true] }))).toBe(true);
  });
});
