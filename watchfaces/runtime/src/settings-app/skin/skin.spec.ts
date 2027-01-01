/**
 * Specs for Runtime's Desktop 95 skin.
 *
 * The skin sets the shell's colours to 95's grey windows on a teal desktop, with navy title bars, white
 * fields, the tooltip yellow for the toast, and picks pressed into the 95 dither. A colour moved too close to
 * its ground leaves a title, help, or a tab's name hard to read on a phone in the sun, and nothing but the
 * contrast check notices. The colours are read out of the stylesheet itself, so the check always holds the
 * colours the page wears.
 *
 * The fonts are checked against the files on disk, since a family whose file is missing or renamed falls back
 * to the phone's plain monospace with no error anywhere.
 */

import fs from 'node:fs';
import path from 'node:path';
import * as sass from 'sass';
import { describe, expect, test } from 'vitest';
import { checkSkin, defaultTokens } from '../../../paf/plugins/settings/app/testing/skin';
import type { ContrastPair } from '../../../paf/plugins/settings/app/testing/skin';
import { RUNTIME_SKIN } from './skin';

/** The skin's first :root block, which holds every colour it sets. */
function rootBlock(): string {
  const text = fs.readFileSync(path.join(import.meta.dirname, 'skin.scss'), 'utf8');
  const block = /:root\s*\{([\s\S]*?)\n\}/.exec(text);

  return block ? block[1] : '';
}

/** Each custom property the block sets whose name starts with the prefix, by the rest of its name. */
function propertiesOf(prefix: string): Record<string, string> {
  const found: Record<string, string> = {};

  for (const match of rootBlock().matchAll(new RegExp(`--${prefix}([a-z0-9-]+):\\s*([^;]+);`, 'g'))) {
    found[match[1]] = match[2].trim();
  }

  return found;
}

const TOKENS = propertiesOf('sa-');
const WINDOW = propertiesOf('rt-');

/** The skin as the page loads it, compiled with the shell's styles it uses. */
const COMPILED = sass.compile(path.join(import.meta.dirname, 'skin.scss'), {
  loadPaths: [path.join(import.meta.dirname, '../../../paf/plugins/settings/app/styles')],
}).css;

/** Text the skin draws on grounds of its own, each pair as the page shows it. */
const WINDOW_PAIRS: Array<ContrastPair & { where: string }> = [
  { where: 'a title bar', ink: WINDOW['title-ink'], ground: WINDOW.title },
  { where: 'a raised button and a taskbar tab', ink: 'ink', ground: WINDOW.face },
  { where: 'the dither, white pixels', ink: 'ink', ground: WINDOW.hi },
  { where: 'the dither, grey pixels', ink: 'ink', ground: WINDOW.face },
  { where: 'the toast', ink: 'ink', ground: WINDOW.tip },
  { where: 'the save state while busy', ink: 'picked', ground: WINDOW.face },
  { where: 'the save state while offline', ink: 'ink', ground: WINDOW.tip },
  { where: 'the save state while refused', ink: WINDOW['refused-ink'], ground: WINDOW.refused },
  { where: 'a field and a select', ink: 'ink', ground: 'inset' },
  { where: "the Setups pill's jobs", ink: 'picked', ground: 'inset' },
  { where: 'a held back button', ink: 'ink-off', ground: WINDOW.face },
  { where: 'a held back field', ink: 'ink-off', ground: 'inset' },
  { where: 'a warning help line', ink: 'warn', ground: 'card' },
  { where: 'a warning box', ink: 'ink', ground: 'warn-tint' },
];

describe('the Desktop 95 skin', () => {
  /** A token the skin leaves out falls back on the shell's dark blue look, which would show as a stray patch on a grey window. */
  test('sets every colour token the shell has', () => {
    const colours = Object.entries(defaultTokens()).filter(([, value]) => /^(#|rgba?\()/.test(value));

    const result = colours.map(([name]) => name).filter((name) => !(name in TOKENS));

    expect(result).toEqual([]);
  });

  /** Help, row text, and the picked fill all read at 4.5 to 1, and every field's edge stands out at 3 to 1. */
  test('passes every pair the shell draws', () => {
    const result = checkSkin(TOKENS);

    expect(result).toEqual([]);
  });

  /** Words the skin sets on its own grounds, such as white on a navy title bar or black on the tooltip yellow, read at 4.5 to 1. */
  test.each(WINDOW_PAIRS)('reads on $where', ({ ink, ground }) => {
    const result = checkSkin(TOKENS, [{ ink, ground }]);

    expect(result).toEqual([]);
  });

  /** A font whose file is not in resources/settings never loads, and the page quietly draws in the phone's own monospace. */
  test.each(RUNTIME_SKIN.fonts || [])('finds the file for $family', ({ asset }) => {
    const result = fs.existsSync(path.join(import.meta.dirname, '../../../resources/settings', asset));

    expect(result).toBe(true);
  });

  /**
   * A family the stylesheet asks for first that the skin never loads draws in the next one down, so a
   * renamed font would turn every title into Runtime Mono with nothing to say so.
   */
  test('loads every family the stylesheet asks for first', () => {
    const loaded = (RUNTIME_SKIN.fonts || []).map((font) => font.family);
    const asked = [...COMPILED.matchAll(/--(?:sa-font|rt-title-font):\s*['"]([^'"]+)['"]/g)].map((match) => match[1]);

    const result = asked.filter((family) => !loaded.includes(family));

    expect(asked.length).toBeGreaterThan(0);
    expect(result).toEqual([]);
  });
});
