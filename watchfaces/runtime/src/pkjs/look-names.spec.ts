/**
 * Specs for the readout table against the watch.
 *
 * The watch numbers its readouts in readout.h, and the phone's slot options and the settings app both read the
 * one table here. A readout the watch gains that the table never lists can't be picked, and an id the watch
 * does not have puts a slot on a reading that is not there.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import config from './config';
import { READOUTS } from './look-names';
import { READOUT_NOTHING } from '../settings-app/models/readouts';

/** The watch's `ReadoutId` names in their order, up to READOUT_COUNT, so each one's place is its id. */
function watchReadouts(): string[] {
  const header = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'c', 'readout', 'readout.h'), 'utf8');
  const body = /typedef enum\s*\{([^}]*)\}\s*ReadoutId;/.exec(header);

  if (!body) {
    throw new Error('readout.h has no ReadoutId');
  }

  const names = body[1].split('\n').map((line) => line.replace(/\/\/.*$/, '').trim().replace(/,$/, ''));

  return names.slice(0, names.indexOf('READOUT_COUNT')).filter((name) => name !== '');
}

/** Every value in a select's options, its groups opened out. */
function optionValues(options: unknown[]): unknown[] {
  return options.flatMap((option) => {
    const value = (option as { value: unknown }).value;

    return Array.isArray(value) ? optionValues(value) : [value];
  });
}

/** The first item anywhere in the config with the key. */
function itemFor(items: unknown, key: string): { options: unknown[] } | null {
  if (Array.isArray(items)) {
    return items.map((item) => itemFor(item, key)).find((found) => found !== null) || null;
  }

  if (items && typeof items === 'object') {
    const item = items as { messageKey?: string; items?: unknown; options: unknown[] };

    return item.messageKey === key ? item : itemFor(item.items, key);
  }

  return null;
}

const ids = (values: unknown[]) => [...values].sort((one, other) => Number(one) - Number(other));

describe('the readout table', () => {
  /** A readout on one side and not the other is a slot pick the wearer can't make, or one the watch can't draw. */
  test('lists every readout the watch numbers, and nothing past them', () => {
    const watch = watchReadouts();

    const result = ids(READOUTS.map((readout) => readout.id));

    expect(result).toEqual(watch.map((_name, id) => id));
  });

  /** Nothing has to save the watch's empty slot, or a cleared slot comes back showing a reading. */
  test("saves Nothing as the watch's empty readout", () => {
    const result = READOUT_NOTHING;

    expect(result).toBe(watchReadouts().indexOf('READOUT_EMPTY'));
  });

  /** The phone's slot options are what a restore checks a saved pick against, so they need every readout too. */
  test("gives the phone's slot options every readout the watch numbers", () => {
    const slot = itemFor(config, 'APPEARANCE_SLOT_1');

    const result = ids(optionValues(slot ? slot.options : []));

    expect(result).toEqual(watchReadouts().map((_name, id) => id));
  });
});
