/**
 * Specs for decoding a panel mask from its probe shots.
 *
 * The shots here are made up a pixel at a time from the committed palettes, so each test says which colour a
 * pixel shows in each shot. What is worth pinning is the decoder naming the right formula from four colours, a
 * fixed white kept apart from bright, a soft edge read as a blend of two parts the panel shows, a pixel no
 * formula paints stopping the decode by name, and the border shot marking only what the border draws. A slip
 * there paints a wearer's colour on the wrong part of a panel.
 */
import { describe, expect, test } from 'vitest';
import { decodeMask } from './decode.ts';
import { decodeLooks } from './probes.ts';
import { readPalettes } from './generate-probes.ts';
import { evaluate, parseFormula, type Look, type Picture } from './roles.ts';

const PALETTES = readPalettes();
const LOOKS = decodeLooks(PALETTES);

/** A row of pixels, each painted from a formula string, in each of the four decode looks. */
function shotsOf(formulas: string[], noBorder?: number[]): { probes: Picture[]; white: Picture; noBorder: Picture } {
  const picture = (look: Look): Picture => ({ width: formulas.length, height: 1, rgb: Uint8Array.from(formulas.map((text) => evaluate(parseFormula(text), look))) });
  const [probeA, probeB, probeC, white] = LOOKS.map(picture);

  return { probes: [probeA, probeB, probeC], white, noBorder: noBorder ? { width: formulas.length, height: 1, rgb: Uint8Array.from(noBorder) } : probeA };
}

describe('decodeMask', () => {
  /** A pick read as another slot's pick paints the wearer's colour on the wrong part. */
  test('names a pick, a worked out colour, and the background', () => {
    const result = decodeMask(shotsOf(['a0', 'v1', 'n:i0', 'L0', 'bg']), PALETTES, 'battery-1x2');

    expect(result.formulas).toEqual(['a0', 'v1', 'n:i0', 'L0', 'bg']);
  });

  /** A fixed white read as bright would turn black on Black on White, and the other way round. */
  test('keeps a fixed white apart from bright', () => {
    const result = decodeMask(shotsOf(['#3f', 'B']), PALETTES, 'battery-1x2');

    expect(result.formulas).toEqual(['#3f', 'B']);
  });

  /** An icon's soft edge over another part is neither part, so it has to come out as the two mixed. */
  test('reads a soft edge as a blend of two parts the panel shows', () => {
    const result = decodeMask(shotsOf(['i0', 'a1', 'i0/a1@2']), PALETTES, 'battery-1x2');

    expect(result.formulas).toEqual(['i0', 'a1', 'i0/a1@2']);
  });

  /** A rim word's edge with two of nine samples on the ink mixes to a colour no blend step gives, so its strip would go plain. */
  test('reads a rim word edge as a rim mix on the round watch', () => {
    const result = decodeMask(shotsOf(['a0', 'bg', 'a0/bg~2']), PALETTES, 'battery-1x2', true);

    expect(result.formulas).toEqual(['a0', 'bg', 'a0/bg~2']);
  });

  /** A pixel that fits nothing is a colour the C works out some new way, and guessing it would paint it wrong. */
  test('refuses a pixel no formula paints and names it', () => {
    const shots = shotsOf(['a0', 'a0']);

    shots.probes[1].rgb[1] = shots.probes[1].rgb[1] ^ 1;

    const call = () => decodeMask(shots, PALETTES, 'battery-1x2');

    expect(call).toThrow('battery-1x2 at 1,0 shows');
  });

  /** A pixel the border draws has to drop to the background with Border off, and nothing else may move. */
  test('marks a pixel the border shot turns to the background', () => {
    const shots = shotsOf(['a0', 'v0'], [LOOKS[0].background, evaluate(parseFormula('v0'), LOOKS[0])]);

    const result = decodeMask(shots, PALETTES, 'battery-1x2');

    expect(result.formulas).toEqual(['a0!', 'v0']);
  });

  /** A body that moves with its border would paint the wrong pixels once the wearer turns it off. */
  test('refuses a pixel the border shot changes to anything but the background', () => {
    const shots = shotsOf(['a0', 'v0'], [evaluate(parseFormula('v0'), LOOKS[0]), evaluate(parseFormula('v0'), LOOKS[0])]);

    const call = () => decodeMask(shots, PALETTES, 'battery-1x2');

    expect(call).toThrow('battery-1x2 at 0,0 changes to');
  });
});
