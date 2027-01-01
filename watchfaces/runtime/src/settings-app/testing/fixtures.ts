/**
 * The saved settings the model's specs open on: the baseline's openings, which are what a Clay page left on the
 * phone, and the settings app's own saves in fixtures/.
 */

import fs from 'node:fs';
import path from 'node:path';
import type { Page } from '../../../paf/plugins/settings/app/rows/page';
import type { Settings } from '../../../paf/plugins/settings/app/app.models';
import type { RuntimeFace } from '../models/doc.models';
import { runtimeModel } from '../services/runtime-model';

/** What a phone keeps for the face, by key. */
export type Opening = Record<string, unknown>;

/** The openings the baseline recorded from main, with the fresh install as none at all. */
export const CLAY_OPENINGS = ['fresh', 'clay-3.0.0', 'clay-wrapped', 'clay-2.0.1', 'past-the-list', 'weather-plugin'] as const;

/** The settings app's own saves. */
export const APP_SAVES = ['app-five-full', 'app-night-empty', 'app-damaged-code'] as const;

/** Any opening a spec can name. */
export type OpeningName = (typeof CLAY_OPENINGS)[number] | (typeof APP_SAVES)[number];

const TESTING = import.meta.dirname;

/**
 * What the phone keeps when the page opens.
 *
 * @param name A Clay opening from the baseline, or one of the app's own saves.
 * @return The settings by key, a fresh copy each time.
 */
export function loadOpening(name: OpeningName): Opening {
  if (name === 'fresh') {
    return {};
  }

  const file = name.startsWith('app-')
    ? path.join(TESTING, 'fixtures', name + '.json')
    : path.join(TESTING, 'baseline', 'openings', name + '.json');

  return JSON.parse(fs.readFileSync(file, 'utf8')) as Opening;
}

/** The model reads nothing off the folded page, so its specs hand it an empty one. */
const NO_PAGE: Page = { sections: [], defaults: {}, unknown: [] };

/**
 * The part the page opens on, as the shell reads it.
 *
 * @param values What the phone keeps.
 * @return The part.
 */
export function openFace(values: Opening): RuntimeFace {
  return runtimeModel().read(values, NO_PAGE, 'emery', null).face;
}

/**
 * The values one save writes for the part, the model's keys alone.
 *
 * @param face The part.
 * @return The values by key.
 */
export function saveFace(face: RuntimeFace): Settings {
  return runtimeModel().write(face, {}, null).values;
}
