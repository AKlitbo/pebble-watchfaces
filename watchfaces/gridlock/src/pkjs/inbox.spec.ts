/**
 * Specs for the size of Gridlock's inbox, the number main.c passes to appmessage_open.
 *
 * A message bigger than the inbox is dropped whole, so a save that outgrows it never reaches the watch and
 * the wearer's settings quietly stay as they were. The biggest save is every key the page sends at its
 * longest, with both long texts at their caps, and the biggest store message is the album art at the size
 * the face asks for. Both are measured here against the inbox, so a setting added later that pushes the
 * save past it fails this spec rather than a wearer's save.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, test, expect } from 'vitest';
import config from './config';
import { dictSize } from '../../../../libs/panel-kit/paf/tools/manifest/dev-settings';
import { MUSIC_ART_HEADER, WIRE_CAPS } from '../../../../libs/panel-kit/paf/ts/pkjs/wire';

const FACE = path.join(__dirname, '..', '..');
const LIB_C = path.join(FACE, '..', '..', 'libs', 'panel-kit', 'src', 'c');

/** The room a save keeps free under the inbox, for the place labels and anything the count below misses. */
const SAVE_MARGIN = 1024;

/**
 * The longest a place label from the location search is taken to be. The geocoder joins a name, a region,
 * and a country, and nothing caps the result, so this is the one figure here that is a judgement.
 */
const PLACE_LABEL = 160;

/** Reads a number a C header defines. */
function cDefine(file: string, name: string): number {
  const match = fs.readFileSync(file, 'utf8').match(new RegExp(`#define ${name}\\s+(\\d+)`));

  if (!match) {
    throw new Error(`${name} is not defined in ${file}`);
  }

  return Number(match[1]);
}

/** The inbox main.c opens. */
function inboxSize(): number {
  const match = fs.readFileSync(path.join(FACE, 'src', 'c', 'main.c'), 'utf8').match(/appmessage_open\((\d+)\)/);

  if (!match) {
    throw new Error('main.c opens no inbox this spec can read');
  }

  return Number(match[1]);
}

/** Text of a given length, which a save sends with its terminator. */
function text(length: number): string {
  return 'x'.repeat(length);
}

/**
 * The longest value each key on the page can carry, for the rows whose control does not say. The long texts
 * come from the caps the watch reads them by, and a layout from the buffer the watch keeps it in.
 */
function customCaps(): Record<string, string> {
  const colours = cDefine(path.join(LIB_C, 'look', 'custom_colors.h'), 'PANEL_KIT_CUSTOM_COLORS_LEN');
  const keys = path.join(FACE, 'src', 'c', 'persist_keys.h');
  const more = cDefine(keys, 'PANEL_KIT_CUSTOM_MORE_LEN');
  const flags = cDefine(keys, 'PANEL_KIT_CUSTOM_FLAGS_LEN');
  const layout = text(cDefine(keys, 'PANEL_KIT_LAYOUT_LEN') - 1);

  return {
    APPEARANCE_CUSTOM_COLORS: text(colours - 1 + more - 1 + 1 + flags),
    READINGS_PANELS_KEPT: text(WIRE_CAPS.READINGS_KEPT_MAX),
    READINGS_PANELS: text(WIRE_CAPS.READINGS_PANELS_TEXT_MAX),
    LAYOUT: layout,
    LAYOUT_NIGHT: layout,
    LAYOUT_QUIET: layout,
    APPEARANCE_THEME: text(3),
    LAYOUT_NIGHT_THEME: text(3),
    LAYOUT_QUIET_THEME: text(3),
    // the saved place, as JSON with its coordinates, offset, and time zone name around the label
    LOCATION_NAME: text(100 + PLACE_LABEL),
    // the offset, a comma, and the label
    CLOCK_TIMEZONE_1: text(6 + PLACE_LABEL),
  };
}

/** The keys the phone takes out of a save before it goes, each pinned by its own spec. */
const KEPT_ON_PHONE = ['LAYOUT_SLOTS', 'LAYOUT_PIN', 'READINGS_PANEL_LIBRARY'];

/** Every key the page sends, at the longest value its control allows. */
function biggestSave(): Record<string, string | number> {
  const caps = customCaps();
  const save: Record<string, string | number> = { SETTINGS_FRESH: 1, SETTINGS_PREVIEW: 1 };
  const missing: string[] = [];

  (function walk(node: unknown): void {
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }

    if (!node || typeof node !== 'object') {
      return;
    }

    const row = node as { messageKey?: string; type?: string; options?: Array<{ value: unknown }>; attributes?: { maxlength?: number }; items?: unknown };
    const key = row.messageKey;

    if (key && !KEPT_ON_PHONE.includes(key)) {
      if (key in caps) {
        save[key] = caps[key];
      } else if (row.type === 'toggle' || row.type === 'color') {
        save[key] = 1;
      } else if (row.type === 'select' && row.options) {
        // a select arrives as its value written out, so its longest option is its longest value
        save[key] = row.options.map((option) => String(option.value)).reduce((longest, value) => (value.length > longest.length ? value : longest), '');
      } else if (row.type === 'input' && row.attributes?.maxlength) {
        save[key] = text(row.attributes.maxlength);
      } else {
        missing.push(key);
      }
    }

    if (row.items) {
      walk(row.items);
    }
  })(config);

  if (missing.length > 0) {
    throw new Error(`the page sends ${missing.join(', ')} with no length this spec knows`);
  }

  return save;
}

describe('the inbox', () => {
  /** A save past the inbox is dropped whole, so the wearer's settings would never reach the watch. */
  test('holds the biggest save with a kilobyte to spare', () => {
    const save = biggestSave();

    const result = dictSize(save);

    expect(result + SAVE_MARGIN).toBeLessThanOrEqual(inboxSize());
  });

  /** Art past the inbox is dropped whole, so the now playing panel would never show its cover. */
  test('holds the album art at the size the face asks for', () => {
    const asked = fs.readFileSync(path.join(FACE, 'src', 'pkjs', 'index.ts'), 'utf8').match(/withArtwork\(\{ w: (\d+), h: (\d+) \}\)/);
    const [width, height] = [Number(asked?.[1]), Number(asked?.[2])];

    const result = 1 + 7 + MUSIC_ART_HEADER + WIRE_CAPS.MUSIC_ART_COLOURS_MAX + Math.ceil(width / 2) * height;

    expect(result).toBeLessThan(inboxSize());
  });
});
