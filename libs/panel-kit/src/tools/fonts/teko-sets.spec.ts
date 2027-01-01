/**
 * Specs for the Teko character sets in teko_sets.h against the fonts each face ships.
 *
 * A reading picks its Teko size from the TEKO_xx_INK rows in grid_helpers.c, by the characters each row says
 * its size carries, and pebble.appinfo.json decides what the size really carries. The two compile apart, so a
 * regex trimmed in the appinfo without the row following would let the watch pick a size that draws a box for
 * a letter. Each row is checked against the font of its size in every face that ships it.
 */

import { describe, test, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const LIB = path.resolve(import.meta.dirname, '..', '..', '..');
const HEADER = fs.readFileSync(path.join(LIB, 'src', 'c', 'draw', 'teko_sets.h'), 'utf8');
const HELPERS = fs.readFileSync(path.join(LIB, 'src', 'c', 'draw', 'grid_helpers.c'), 'utf8');

/** The characters a C string literal holds, joined across the pieces a macro pastes together. */
function macroText(name: string): string {
  const line = HEADER.split('\n').find((text) => text.startsWith(`#define ${name} `));

  if (!line) {
    throw new Error(`${name} is not in teko_sets.h`);
  }

  const pieces = line.replace(/\/\/\/<.*$/, '').slice(`#define ${name} `.length);
  let text = '';

  for (const token of pieces.matchAll(/"([^"]*)"|([A-Z_]+)/g)) {
    text += token[1] !== undefined ? token[1].replace(/\\'/g, "'") : macroText(token[2]);
  }

  return text;
}

/** Each TEKO_xx_INK row's font and the set it names, or null when it names none and so carries every character. */
const INK_ROWS = [...HELPERS.matchAll(/^#define TEKO_\d+_INK \{ (FONT_TEKO_\d+), [^}]*, (TEKO_SET_[A-Z]+|NULL) \}/gm)].map((match) => ({
  font: match[1],
  set: match[2] === 'NULL' ? null : macroText(match[2]),
}));

/** Every character a font's characterRegex allows, out of printable ASCII. */
function regexChars(regex: string): string {
  const pattern = new RegExp(`^${regex}$`);
  let chars = '';

  for (let code = 32; code < 127; code++) {
    const char = String.fromCharCode(code);

    if (pattern.test(char)) {
      chars += char;
    }
  }

  return chars;
}

function sorted(text: string): string {
  return [...new Set(text)].sort().join('');
}

// the faces come from the lib's own list, so a listed face that is not there fails to read rather than
// dropping out of the checks
const faces: string[] = JSON.parse(fs.readFileSync(path.join(LIB, 'paf.lib.json'), 'utf8')).faces.map((face: string) => path.resolve(LIB, face));

describe.each(faces.map((face) => [path.basename(face), face]))('%s', (_faceName, face) => {
  const appinfo = JSON.parse(fs.readFileSync(path.join(face, 'pebble.appinfo.json'), 'utf8'));
  const tekos = (appinfo.resources.media as Array<{ type: string; name: string; characterRegex?: string }>).filter(
    (media) => media.type === 'font' && /^FONT_TEKO_\d+$/.test(media.name)
  );

  // a row whose font the face does not ship never draws on it, so only the fonts it ships are checked
  const shipped = INK_ROWS.flatMap((row) => tekos.filter((media) => media.name === row.font).map((media) => [row.font, row, media] as const));

  /** A row naming a letter its font was trimmed of would let the watch draw a box in its place. */
  test.each(shipped)('%s carries what its ink row says', (_name, row, media) => {
    const result = row.set === null ? null : sorted(row.set);

    expect(result).toBe(media.characterRegex ? sorted(regexChars(media.characterRegex)) : null);
  });
});

/** A row written in a shape the pattern above misses would drop out of the check without failing it. */
test('reads every TEKO_xx_INK row in grid_helpers.c', () => {
  const rows = HELPERS.split('\n').filter((line) => /^#define TEKO_\d+_INK /.test(line)).length;

  const result = INK_ROWS.length;

  expect(result).toBe(rows);
});
