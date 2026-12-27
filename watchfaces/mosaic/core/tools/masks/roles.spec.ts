/**
 * Specs for the TypeScript copy of the watch's panel colours.
 *
 * The settings page paints every mask with these functions, so each one has to land on the colour the C lands
 * on, rounding and all. The answers below are worked by hand from the C, never with the same sums. The branches
 * worth pinning are the label's flip, band's choice between dimmed and halfway, and the two blend steps, since
 * each is one comparison or one weight away from painting every header or rim track a shade off. The formula
 * strings are pinned as well, since the page reads them back from the generated data, and so is the painter
 * dropping only the border's pixels with Border off.
 */
import { describe, expect, test } from 'vitest';
import {
  RIM_STEPS,
  band,
  baseFormulas,
  baseLook,
  blend,
  dimmed,
  evaluate,
  formatFormula,
  labelColourFor,
  lit,
  paintMask,
  parseFormula,
} from './roles.ts';

const BLACK = 0;
const WHITE = 63;

describe('labelColourFor', () => {
  /** A dark green accent sits just under the line, so its header label stays white. */
  test('gives white just under the threshold', () => {
    const result = labelColourFor(0b001000);

    expect(result).toBe(WHITE);
  });

  /** One step of blue tips the same green over the line, so a label there that stayed white would not read. */
  test('gives black just over the threshold', () => {
    const result = labelColourFor(0b001001);

    expect(result).toBe(BLACK);
  });
});

describe('dimmed', () => {
  /** White dimmed on black is light grey, the colour of a rim track behind a white value. */
  test('takes a third off toward black', () => {
    const result = dimmed(WHITE, BLACK);

    expect(result).toBe(0b101010);
  });

  /** On white the rounding goes down as well, so black dims to dark grey rather than light grey. */
  test('takes a third off toward white', () => {
    const result = dimmed(BLACK, WHITE);

    expect(result).toBe(0b010101);
  });
});

describe('lit', () => {
  /** On black a pick lights toward white, and an odd step goes up, so red becomes a pale pink. */
  test('goes halfway toward white on black', () => {
    const result = lit(0b110000, BLACK);

    expect(result).toBe(0b111010);
  });

  /** On white the bright colour is black, so red lights toward black and lands on a dark red. */
  test('goes halfway toward black on white', () => {
    const result = lit(0b110000, WHITE);

    expect(result).toBe(0b010000);
  });
});

describe('band', () => {
  /** Red dimmed on black still has white words reading over it, so the band stays the dimmed red. */
  test('keeps the dimmed colour on black when words still read', () => {
    const result = band(0b110000, BLACK);

    expect(result).toBe(0b100000);
  });

  /** White dimmed on black is too pale for white words, so the band drops halfway to dark grey. */
  test('goes halfway to black when the dimmed colour is too pale', () => {
    const result = band(WHITE, BLACK);

    expect(result).toBe(0b010101);
  });

  /** Green dimmed on white still has black words reading over it, so the band stays the dimmed green. */
  test('keeps the dimmed colour on white when words still read', () => {
    const result = band(0b001100, WHITE);

    expect(result).toBe(0b011101);
  });

  /** Black dimmed on white is dark grey, which black words do not read on, so the band goes on to light grey. */
  test('goes halfway to white when the dimmed colour is too dark', () => {
    const result = band(BLACK, WHITE);

    expect(result).toBe(0b101010);
  });
});

describe('blend', () => {
  /** A third of white over black is dark grey, the faint edge of a white icon. */
  test('lays a third on at step 1', () => {
    const result = blend(WHITE, BLACK, 1);

    expect(result).toBe(0b010101);
  });

  /** Two thirds of white over black is light grey, the strong edge of a white icon. */
  test('lays two thirds on at step 2', () => {
    const result = blend(WHITE, BLACK, 2);

    expect(result).toBe(0b101010);
  });

  /** A third of black over white is light grey. Swapped weights would paint it dark grey. */
  test('weighs the top colour, not the bottom, at step 1', () => {
    const result = blend(BLACK, WHITE, 1);

    expect(result).toBe(0b101010);
  });

  /** Each channel rounds on its own, so red over blue mixes to a purple leaning the right way at each step. */
  test.each([
    [1, 0b010010],
    [2, 0b100001],
  ] as const)('mixes each channel on its own at step %i', (step, expected) => {
    const result = blend(0b110000, 0b000011, step);

    expect(result).toBe(expected);
  });

  /** A channel at 1 a third over 0 rounds down to 0, and that is the edge the probes have to find. */
  test('rounds a faint dark grey away to black', () => {
    const result = blend(0b010101, BLACK, 1);

    expect(result).toBe(BLACK);
  });
});

describe('rim steps', () => {
  /** Hit counts 4 and 6 mix like 3 and 5, so a mask naming them would carry two strings for one colour. */
  test('names each class of hit counts by its smallest', () => {
    const result = RIM_STEPS;

    expect(result).toEqual([1, 2, 3, 5, 7, 8]);
  });

  /** Three of nine samples of white over black is dark grey on the round rim's ring words. */
  test('mixes a rim ink by its hit count', () => {
    const look = { background: BLACK, slots: [{ accent: WHITE, value: WHITE, icon: WHITE, sub: WHITE }] };

    const result = evaluate(parseFormula('a0/bg~3'), look);

    expect(result).toBe(0b010101);
  });
});

describe('baseLook', () => {
  /** Mono Black on White is the decoder's fourth shot, so a wrong base palette names its pixels wrong. */
  test('gives Black on White black picks and a dark grey subtitle on white', () => {
    const slot = { accent: BLACK, value: BLACK, icon: BLACK, sub: 0b010101 };

    const result = baseLook(3);

    expect(result).toEqual({ background: WHITE, slots: [slot, slot, slot, slot] });
  });
});

describe('formula strings', () => {
  /** The page reads these back from the generated data, so a string that changes on the way back paints another colour. */
  test.each(['bg', 'a0', 'v1', 'i2', 's3', 'L0', 'B', 'd:a0', 'l:v1', 'n:i0', '#3f', '#00', 'a0/bg@1', 'L2/bg@2', 'a0/bg~3'])(
    'reads %s back to the same string',
    (text) => {
      const result = formatFormula(parseFormula(text));

      expect(result).toBe(text);
    }
  );

  /** A pick letter read as the wrong pick would paint the value where the accent goes. */
  test('reads a pick string as its slot and pick', () => {
    const result = parseFormula('v1');

    expect(result).toEqual({ kind: 'pick', slot: 1, pick: 'value' });
  });

  /** Every base formula has to survive the trip, or the page would read some mask indices as another formula. */
  test('writes every base formula as a string that reads back to it', () => {
    const formulas = baseFormulas();

    const result = formulas.map((formula) => parseFormula(formatFormula(formula)));

    expect(result).toEqual(formulas);
  });

  /** A junk string in the data has to stop the page loudly, not paint a guess. */
  test.each(['', 'x', 'a4', 'L', '#40', '#3F', 'd:L0', 'a0/bg@3', 'a0/bg~4', 'a0/bg@1/bg@1', 'a0/bg@1@1'])(
    'refuses "%s"',
    (text) => {
      const call = () => parseFormula(text);

      expect(call).toThrow('"' + text + '" is not a mask formula');
    }
  );
});

describe('paintMask', () => {
  /** Border off on the page has to drop exactly the border's pixels, and keep the rest in the wearer's colours. */
  test('paints a marked pixel as the background with the border off', () => {
    const mask = { width: 2, height: 1, formulas: ['a0!', 'v0'], indices: Uint8Array.from([0, 1]) };
    const look = { background: 63, slots: [{ accent: 48, value: 12, icon: 3, sub: 21 }] };

    const result = paintMask(mask, look, false);

    expect(Array.from(result.rgb)).toEqual([63, 12]);
  });
});
