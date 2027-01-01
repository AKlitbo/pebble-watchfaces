/**
 * Specs for the recorded saves: what Sketchbook Horizon's phone sends the watch for each save its Clay page
 * made, and the page it opens, recorded from main before the settings app work began.
 *
 * Sketchbook Horizon's wearers have to see nothing change while the Clay page gives way to the settings app.
 * What the phone sends the watch as it starts and on a save is the whole of what a setting does on the wrist,
 * and what it keeps is what the next open starts from. So every send and what the phone keeps at the end have
 * to match the recording exactly, and every key on the page each scene opens keeps its default and its
 * choices. A send that differs is a change a wearer would see.
 *
 * pages/ holds what main's real Clay page handed the phone on each Save, recorded in Chromium. This replays
 * those saves through the face's own phone code, built as the phone build builds it, so the settings app's
 * model is held to the same sends.
 *
 * RECORD_BASELINE=1 writes saves/ and folded/ afresh in place of checking them. Only do that on the commit
 * the baseline is taken from, never to make a later step pass.
 */

import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, test } from 'vitest';
import { preparePhone, runScene } from './phone.ts';
import type { PageStep, Phone, SceneRecord, SceneRun } from './phone.ts';
import { scenes } from './scenes.ts';
import { SpotPick } from '../../models/spots.ts';

const BASELINE = import.meta.dirname;
const RECORDING = process.env.RECORD_BASELINE === '1';

/** How long the face gets to compile, which tsc takes a while over. */
const COMPILE_MS = 120000;

/** How long one scene gets, the longest being the fresh install's 63 saves. */
const SCENE_MS = 60000;

/** Writes a recording in the unit's Prettier style, so paf format leaves it as it is. */
async function write(file: string, value: unknown): Promise<void> {
  const prettier = await import('prettier');
  const style = JSON.parse(fs.readFileSync(path.join(BASELINE, '../../../../paf/plugins/code-style/prettier.config.json'), 'utf8'));
  const text = await prettier.format(JSON.stringify(value), { ...style, parser: 'json', filepath: file });

  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

/** Reads a recording. */
function read(...parts: string[]): unknown {
  return JSON.parse(fs.readFileSync(path.join(BASELINE, ...parts), 'utf8'));
}

/**
 * The keys the page adds to main's, sorted: the low battery rest, when night comes for the Night setup, the Quick View choice, each stats
 * spot's pick, and the wind speed unit.
 */
const ADDED_KEYS = ['APPEARANCE_LOW_BATTERY_REST', 'APPEARANCE_NIGHT_END', 'APPEARANCE_NIGHT_MODE', 'APPEARANCE_NIGHT_START', 'APPEARANCE_QUICK_VIEW', 'STATS_SPOT_1', 'STATS_SPOT_2', 'STATS_SPOT_3', 'WEATHER_WIND_UNIT'];

/**
 * The keys the page no longer sends, sorted: the hourly and disconnect buzzes, which the watch's own vibration
 * settings have. A send from main still carries them, so the comparison leaves them out of main's side.
 */
const REMOVED_KEYS = ['CLOCK_HOURLY_VIBE', 'CONNECTION_VIBE_DISCONNECT'];

/** The third spot's pick a save sends in each scene whose Tracks Readout shows a distance. */
const TRACKS_THIRD_SPOT: Record<string, number> = {
  'tracks-miles': SpotPick.DistanceMiles,
  'tracks-kilometres': SpotPick.DistanceKilometres,
};

/** Main's record with the removed keys taken out of every send, which is what this page's phone sends now. */
function withoutRemovedKeys(record: SceneRecord): SceneRecord {
  const steps = record.steps.map((step) => ({
    step: step.step,
    sent: step.sent.map((dict) => Object.fromEntries(Object.entries(dict).filter(([key]) => !REMOVED_KEYS.includes(key)))),
  }));

  return { steps, stored: record.stored };
}

/** A record with the added keys taken out of every send, which is what main's phone would have sent. */
function withoutAddedKeys(record: SceneRecord): SceneRecord {
  const steps = record.steps.map((step) => ({
    step: step.step,
    sent: step.sent.map((dict) => Object.fromEntries(Object.entries(dict).filter(([key]) => !ADDED_KEYS.includes(key)))),
  }));

  return { steps, stored: record.stored };
}

/** One keyed row of a folded page as the watch and a restore meet it: its default, and the value of each choice. */
interface KeyedRow {
  defaultValue: unknown;
  choices: unknown[] | null;
}

/** Every value a row's choices hold, a group's own choices taken in place of the group. */
function choiceValues(options: unknown): unknown[] | null {
  if (!Array.isArray(options)) {
    return null;
  }

  return options.flatMap((option: { value?: unknown }) => (Array.isArray(option.value) ? (choiceValues(option.value) ?? []) : [option.value]));
}

/** Each keyed row of a folded page by its key, wherever it sits. */
function keyedRows(page: unknown): Record<string, KeyedRow> {
  const rows: Record<string, KeyedRow> = {};
  const visit = (items: { messageKey?: string; defaultValue?: unknown; options?: unknown; items?: unknown[] }[]) => {
    items.forEach((item) => {
      if (item.items) {
        visit(item.items as typeof items);
      } else if (item.messageKey) {
        rows[item.messageKey] = { defaultValue: item.defaultValue, choices: choiceValues(item.options) };
      }
    });
  };

  visit(page as Parameters<typeof visit>[0]);
  return rows;
}

let phone: Phone;

beforeAll(() => {
  phone = preparePhone();
}, COMPILE_MS);

describe('recorded saves', () => {
  for (const [name, scene] of Object.entries(scenes())) {
    let run: SceneRun;

    /**
     * A save that leaves the phone holding something else, or sends the watch something else, is a change a wearer
     * would see. The stats spot picks are new, so they are held to their own test rather than to main's sends.
     */
    test(`${name} sends what main sent`, async () => {
      const pages = (read('pages', name + '.json') as { steps: PageStep[] }).steps;

      run = await runScene(phone, scene, pages);
      const record = withoutAddedKeys(run.record);

      if (RECORDING) {
        await write(path.join(BASELINE, 'saves', name + '.json'), record);

        if (scene.folded) {
          await write(path.join(BASELINE, 'folded', name + '.json'), run.folded);
        }
      }

      expect(record).toEqual(withoutRemovedKeys(read('saves', name + '.json') as SceneRecord));
    }, SCENE_MS);

    /**
     * A wearer with the tracks on a distance has no third spot pick saved. The send has to carry that distance as
     * the pick, or the watch would hold Steps while the page opens on the distance.
     */
    test.runIf(name in TRACKS_THIRD_SPOT)(`${name} sends the third spot as the Tracks Readout's distance`, () => {
      const save = run.record.steps.flatMap((step) => step.sent).find((dict) => 'SETTINGS_FRESH' in dict);

      const result = save?.STATS_SPOT_3;

      expect(result).toBe(TRACKS_THIRD_SPOT[name]);
    });

    /**
     * The settings app draws its own pages, so the folded page is the list of settings alone, and its
     * title, its lead line, its pictures, and where a row sits are free to move. Each key has to keep its
     * default and its choices, or a fresh install or a restore would land the watch on something else.
     */
    test.runIf(scene.folded)(`${name} keeps every key main's page had, with its default and its choices`, () => {
      const main = keyedRows(read('folded', name + '.json'));
      const now = keyedRows(run.folded);

      const kept = Object.keys(main).filter((key) => !REMOVED_KEYS.includes(key));
      const result = Object.fromEntries(kept.map((key) => [key, now[key]]));

      expect(result).toEqual(Object.fromEntries(kept.map((key) => [key, main[key]])));
    });

    /**
     * The low battery rest, the night schedule, the stats spot picks, the Quick View choice, and the wind speed unit
     * are the only keys main's page never had.
     * Any other key the page gains is one a restore or a fresh install sends the watch for the first time.
     */
    test.runIf(scene.folded)(`${name} adds only the new settings to main's page`, () => {
      const main = keyedRows(read('folded', name + '.json'));

      const result = Object.keys(keyedRows(run.folded))
        .filter((key) => !(key in main))
        .sort();

      expect(result).toEqual(ADDED_KEYS);
    });
  }
});
