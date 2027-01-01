/**
 * Specs for cutting the face's glyph sheets from its build.
 *
 * glyphs.g.ts is committed, so the stale check cuts it again from the build and compares, which stops a font
 * change reaching the watch while the page still sets the old pixels. The sheets come from the build, so the
 * check skips until the face is built. Past that, what is worth pinning is that a sheet keeps the characters
 * asked for plus the ones the watch's layout reaches for, and that platforms built differently are refused,
 * since one sheet serves them all. The fonts here are small made-up ones.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, onTestFinished, test } from 'vitest';
import { GLYPHS_FILE, builtFonts, cutGlyphs, sheetsText } from './cut-glyphs.ts';
import { readPebbleFont } from './pebble-font.ts';
import { fontBytes, resoBytes, type FontGlyph } from './testing/pebble-fonts.ts';

/** A one pixel glyph. */
function dot(codepoint: number, advance = 3): FontGlyph {
  return { codepoint, advance, left: 0, top: 1, rows: ['#'] };
}

/** A font with a space, a hyphen, a few letters, an ellipsis, and the box. */
const FONT = fontBytes([dot(0x20, 2), dot(0x2d), dot(0x41), dot(0x61), dot(0x2026, 5), dot(0x25af, 4)], { height: 8 });

/** Writes a font resource into a platform's build the way the SDK names it. */
function writeReso(build: string, platform: string, name: string, data: Uint8Array): void {
  const folder = path.join(build, platform, 'resources', 'fonts');

  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, `MyFont.ttf.${name}.reso`), resoBytes(data));
}

/** A build folder for one test, taken away when it ends. */
function tempBuild(): string {
  const build = fs.mkdtempSync(path.join(os.tmpdir(), 'glyphs-build-'));

  onTestFinished(() => fs.rmSync(build, { recursive: true, force: true }));

  return build;
}

/** The sheets as the build cuts them, or null before the face is built. */
const CUT = cutGlyphs();

describe('glyphs.g.ts', () => {
  /** A font that changed size or file without a fresh cut would have the page set words the watch no longer draws. */
  test.skipIf(CUT === null)('is current against the build', () => {
    const result = fs.readFileSync(GLYPHS_FILE, 'utf8');

    expect(result).toBe(CUT);
  });
});

describe('sheetsText', () => {
  /**
   * A sheet keeps what the characters match, and the space, hyphen, ellipsis, and box whatever they say, since the
   * layout reaches for those on its own. Anything else would only bloat the settings page.
   */
  test('keeps the characters asked for and the ones the layout needs', () => {
    const fonts = new Map([['FONT_A', readPebbleFont(FONT)]]);

    const result = sheetsText('// header', fonts, '[A-Z]');

    expect(result).toBe(
      [
        '// header',
        '',
        "/** Each font's glyphs as the watch draws them, by resource name. */",
        'export const GLYPHS = {',
        '  FONT_A: {',
        '    height: 8,',
        '    wildcard: 0x25af,',
        '    glyphs: {',
        "      0x20: [2, 0, 1, 1, 1, 'AQ=='],",
        "      0x2d: [3, 0, 1, 1, 1, 'AQ=='],",
        "      0x41: [3, 0, 1, 1, 1, 'AQ=='],",
        "      0x2026: [5, 0, 1, 1, 1, 'AQ=='],",
        "      0x25af: [4, 0, 1, 1, 1, 'AQ=='],",
        '    },',
        '  },',
        '} as const;',
        '',
      ].join('\n')
    );
  });
});

describe('builtFonts', () => {
  /** Platforms that built a font differently cannot share a sheet, and one of them would show the wrong pixels. */
  test('refuses a font the platforms built differently', () => {
    const build = tempBuild();

    writeReso(build, 'emery', 'FONT_A', FONT);
    writeReso(build, 'gabbro', 'FONT_A', fontBytes([dot(0x41, 9)], { height: 8 }));

    expect(() => builtFonts(['FONT_A'], build)).toThrow('built FONT_A differently');
  });

  /** A mistyped font name has to say so rather than write a sheet without it. */
  test('refuses a font the build does not hold', () => {
    const build = tempBuild();

    writeReso(build, 'emery', 'FONT_A', FONT);

    expect(() => builtFonts(['FONT_B'], build)).toThrow('holds no FONT_B');
  });
});
