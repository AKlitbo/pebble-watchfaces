/**
 * The checks both faces run on their settings page.
 *
 * A key the page sends but the appinfo never declared is the quietest failure in the whole settings path: Clay
 * maps an unknown key to the literal dict key "undefined0", the watch ignores it, and the setting never works.
 * Nothing warns and nothing throws, so it looks like a bug in whatever the key belongs to. Comparing the two
 * lists catches it here.
 *
 * Both faces draw their date with plain strftime, so they have no way to fill in the .beats token the shared date
 * list can carry. A {B} format on the page would show on the watch as the braces themselves.
 *
 * The layout palette sorts panels by group, and a panel nobody grouped falls to Other at the end where nobody
 * looks for it. A panel's name is also what ties a face's module-meta.ts to the family's list, so a name spelled
 * two ways takes the panel off the page without a word.
 *
 * The core builds the Weather Location section and the time zone row, but each face places them. Weather Location
 * belongs after Weather, and the time zone in Clock, since the clock reads it whatever the weather source.
 */

import fs from 'node:fs';
import { describe, expect, test } from 'vitest';
import { allItems } from '../../../paf/ts/clay/rows';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import { messageKeysFrom } from '../../../paf/tools/pkjs/settings-page.ts';
import { PALETTE_GROUPS } from '../../settings-app/layout/palette-groups';
import { layoutModules, pageKeys, sectionHolding } from './page-keys';

/** A face's settings page and the files it has to agree with. */
export interface PageFace {
  config: ClayConfigItem[];
  /** Where its pebble.appinfo.json is. */
  appinfoPath: string;
  /** Its module-meta.ts, by panel label. */
  meta: object;
}

/**
 * Adds the checks to a face's own spec.
 *
 * @param face The face's page and files.
 */
export function checkPage(face: PageFace): void {
  const page = face.config;
  const panels = layoutModules(page);

  describe('config page message keys', () => {
    const onPage = pageKeys(page);

    /** The page has to actually carry some, or the walk is silently finding nothing. */
    test('the page declares message keys', () => {
      const result = onPage.length;

      expect(result).toBeGreaterThan(20);
    });

    /** Every key the page sends must be one the watch was built to receive, its own or one a plugin define brings. */
    test('every key on the page is one the build gives the watch', () => {
      const declared = Object.keys(messageKeysFrom(face.appinfoPath));

      const result = onPage.filter((key) => !declared.includes(key));

      expect(result).toEqual([]);
    });

    /**
     * The rows the family builds from one shared source. A count alone would pass just as happily with a whole
     * section gone, and a missing section is a settings page quietly short of Health, Location, or Weather.
     */
    test('the shared family sections are on the page', () => {
      const result = onPage;

      expect(result).toEqual(expect.arrayContaining(['HEALTH_GOAL_STEPS', 'HEALTH_GOAL_VIBE_CUSTOM', 'LOCATION_USE_GPS', 'CLOCK_TIMEZONE_1', 'WEATHER_WIND_UNIT', 'WEATHER_WIND_DIRECTION', 'WEATHER_PROVIDER']));
    });

    /**
     * The night and Quiet Time layout keys in particular, since they span the page, the appinfo, and the C schema.
     * A layout key missing from the page has no default to save, so the watch keeps the old layout after the
     * wearer clears it.
     */
    test('the night layout keys are wired end to end', () => {
      const keys = ['LAYOUT', 'LAYOUT_NIGHT', 'LAYOUT_QUIET', 'LAYOUT_NIGHT_MODE', 'LAYOUT_NIGHT_START', 'LAYOUT_NIGHT_END'];

      const result = JSON.parse(fs.readFileSync(face.appinfoPath, 'utf8')) as { messageKeys: string[] };

      expect(onPage).toEqual(expect.arrayContaining(keys));
      expect(result.messageKeys).toEqual(expect.arrayContaining(keys));
    });
  });

  describe('layout panels', () => {
    /** A panel with no group drops into Other at the end of the palette, where nobody looks for it. */
    test('every placeable panel sits in one of the palette groups', () => {
      const known = new Set<string>(PALETTE_GROUPS.map((group) => group.name));

      const result = panels
        .filter((panel) => panel.value !== 0 && (panel.sizes || []).length > 0 && !known.has(panel.group || ''))
        .map((panel) => panel.label);

      expect(result).toEqual([]);
    });

    /** The filter above passes just as happily on an empty list, which would prove nothing. */
    test('the layout builder carries its panels', () => {
      const result = panels.length;

      expect(result).toBeGreaterThan(20);
    });

    /** A name in module-meta.ts that matches no panel or row means a misspelled one, whose panel is off the page. */
    test('every name in module-meta.ts is on the page', () => {
      const named = new Set(panels.flatMap((panel) => [panel.label, ...(panel.themeRows || []).map((row) => row.thumb)]));

      const result = Object.keys(face.meta).filter((label) => !named.has(label));

      expect(result).toEqual([]);
    });
  });

  describe('config page date formats', () => {
    const formats = allItems(page)
      .filter((row) => row.messageKey === 'CLOCK_DATE_FORMAT')
      .flatMap((row) => (row.options || []).map((option) => String(option.value)));

    /** The watch fills its date in with plain strftime, so a {B} token would reach it as text. */
    test('offers no date format carrying the .beats token', () => {
      const result = formats.filter((format) => format.includes('{B}'));

      expect(result).toEqual([]);
    });

    /** The filter above passes just as happily on an empty list, which would prove nothing. */
    test('offers date formats at all', () => {
      const result = formats.length;

      expect(result).toBeGreaterThan(10);
    });
  });

  describe('config page order', () => {
    /**
     * Every location row only feeds the weather, so a wearer picks the source before the place. Nothing moves the
     * card on a build without the plugin, so the face's own order is the one they see.
     */
    test('the Weather card comes before the Weather Location card', () => {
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
      const result = sectionHolding(page, 'CLOCK_TIMEZONE_1');

      expect(result).toBeDefined();
      expect(result).toBe(sectionHolding(page, 'CLOCK_TIME_FORMAT'));
    });
  });
}
