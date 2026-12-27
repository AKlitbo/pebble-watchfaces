/**
 * The colours a mosaic panel paints, worked out the way the watch works them out, and the short strings a
 * mask uses to name each one.
 *
 * Every colour here is a 6 bit rgb value from 0 to 63, packed as r << 4 | g << 2 | b with each channel 0 to 3.
 * That is a Pebble 64 colour with its two alpha bits dropped, so 0 is black and 63 is white.
 *
 * The functions copy the C they are named after: theme.c for the base palette, panel_engine.c for the header
 * label, grid_helpers.c for the dimmed, lit, and band colours, rim.c for the round rim's nine sample mix, and
 * PebbleOS for gcolor_legible_over and its two bit alpha blend. The settings page paints masks with these, so a
 * slip here paints a colour the watch never shows. paintMask at the end paints a whole mask with them. It needs
 * no DOM and no node, since the page runs it too.
 *
 * A formula string is one of these, with a slot from 0 to 3 and a pick letter of a (accent), v (value),
 * i (icon), or s (subtitle):
 *
 *   bg        the background
 *   a0        a pick of a slot
 *   L0        the header label colour over a slot's accent
 *   B         bright, the colour that reads over the background
 *   d:a0      a pick dimmed toward the background
 *   l:a0      a pick lit toward bright
 *   n:a0      a pick as a band
 *   #3f       a fixed colour no pick moves, as two hex digits of its 6 bit rgb
 *   a0/bg@1   the first drawn over the second at blend step 1 (a third of the way) or 2 (two thirds)
 *   a0/bg~3   the first rim ink over the second at a rim step, named by its smallest hit count
 *
 * A blend's or a rim's two sides are always one of the plain forms above, never another blend or rim.
 */

/** One of the four colours a slot carries. */
export type Pick = 'accent' | 'value' | 'icon' | 'sub';

/** A slot's four colours, each a 6 bit rgb value. */
export type SlotColours = Record<Pick, number>;

/** What a panel is painted with: the background and four slots, slot 0 the panel and 1 to 3 its inside parts. */
export type Look = { background: number; slots: SlotColours[] };

/** A formula that names a colour without mixing two. */
export type PlainFormula =
  | { kind: 'bg' }
  | { kind: 'pick'; slot: number; pick: Pick }
  | { kind: 'label'; slot: number }
  | { kind: 'bright' }
  | { kind: 'dim' | 'lit' | 'band'; slot: number; pick: Pick }
  | { kind: 'fixed'; rgb: number };

/** Every formula a mask pixel can carry. */
export type Formula =
  | PlainFormula
  | { kind: 'blend'; over: PlainFormula; under: PlainFormula; step: 1 | 2 }
  | { kind: 'rim'; ink: PlainFormula; under: PlainFormula; hits: number };

export const BLACK = 0;
export const DARK_GRAY = 21;
export const LIGHT_GRAY = 42;
export const WHITE = 63;

/**
 * The themes' numbers, as theme.h on the watch numbers them. THEME_MONO_INVERSE, Mono Black on White, is the one
 * with a white background. The page's picker leaves Custom out. The watch draws it as Mono, and a layout saved
 * with it keeps the number until the wearer picks a theme.
 */
export const THEME_MONO = 0;
export const THEME_VIBRANT = 1;
export const THEME_CUSTOM = 2;
export const THEME_MONO_INVERSE = 3;

/** How many theme numbers the watch knows, THEME_COUNT in theme.h. Custom counts, so a saved 3 reads as itself. */
export const THEME_COUNT = 4;

export const PICKS: Pick[] = ['accent', 'value', 'icon', 'sub'];
export const SLOT_COUNT = 4;

const PICK_LETTERS: Record<Pick, string> = { accent: 'a', value: 'v', icon: 'i', sub: 's' };
const LETTER_PICKS: Record<string, Pick> = { a: 'accent', v: 'value', i: 'icon', s: 'sub' };
const WORKED_LETTERS = { dim: 'd', lit: 'l', band: 'n' } as const;
const LETTER_WORKED: Record<string, 'dim' | 'lit' | 'band'> = { d: 'dim', l: 'lit', n: 'band' };

/** Splits a colour into its red, green, and blue channels, each 0 to 3. */
function channels(rgb: number): [number, number, number] {
  return [(rgb >> 4) & 3, (rgb >> 2) & 3, rgb & 3];
}

/** Mixes two colours one channel at a time. */
function mixChannels(first: number, second: number, mix: (from: number, to: number) => number): number {
  const [firstRed, firstGreen, firstBlue] = channels(first);
  const [secondRed, secondGreen, secondBlue] = channels(second);

  return (mix(firstRed, secondRed) << 4) | (mix(firstGreen, secondGreen) << 2) | mix(firstBlue, secondBlue);
}

/**
 * The header label colour over an accent, as label_color_for in panel_engine.c. Black over a bright accent,
 * white over a dark one.
 *
 * @param accent The slot's accent.
 * @return Black or white.
 */
export function labelColourFor(accent: number): number {
  const [red, green, blue] = channels(accent);

  return red * 21 + green * 72 + blue * 7 >= 150 ? BLACK : WHITE;
}

/**
 * The colour that reads over another, as PebbleOS's gcolor_legible_over.
 *
 * @param background The colour under the text.
 * @return Black or white.
 */
export function legibleOver(background: number): number {
  const [red, green, blue] = channels(background);

  return Math.floor((2126 * red + 7152 * green + 722 * blue) / 3) >= 4510 ? BLACK : WHITE;
}

/** Halfway from one channel to another, with an odd step going toward the second, as grid_helpers.c. */
function halfway(from: number, to: number): number {
  return Math.floor((from + to + (to > from ? 1 : 0)) / 2);
}

/**
 * A pick lit toward the colour that reads over the background, as gh_lit.
 *
 * @param colour The pick.
 * @param background The theme background.
 * @return The lit colour.
 */
export function lit(colour: number, background: number): number {
  return mixChannels(colour, legibleOver(background), halfway);
}

/**
 * A pick a third of the way to the background, as gh_dimmed.
 *
 * @param colour The pick.
 * @param background The theme background.
 * @return The dimmed colour.
 */
export function dimmed(colour: number, background: number): number {
  return mixChannels(colour, background, (from, under) => Math.floor((from * 2 + under) / 3));
}

/**
 * A pick as a band behind words, as gh_band. It is the dimmed colour while words still read over it the way
 * they read over the background, and halfway to the background when the dimmed colour is still too pale.
 *
 * @param colour The pick.
 * @param background The theme background.
 * @return The band colour.
 */
export function band(colour: number, background: number): number {
  const dim = dimmed(colour, background);

  if (legibleOver(dim) === legibleOver(background)) {
    return dim;
  }

  return mixChannels(colour, background, halfway);
}

/**
 * PebbleOS's two bit alpha blend of one colour over another, rounded to the nearest of the 64. Step 1 lays a
 * third of the top colour on and step 2 two thirds. Each channel is the nearest whole number to the mix, which
 * in integers is (2 * mix + 3) / 6 with mix the weighted sum over three.
 *
 * @param over The colour drawn on top.
 * @param under The colour already there.
 * @param step 1 or 2.
 * @return The blended colour.
 */
export function blend(over: number, under: number, step: 1 | 2): number {
  const overWeight = step;
  const underWeight = 3 - step;

  return mixChannels(over, under, (top, bottom) => Math.floor((2 * (top * overWeight + bottom * underWeight) + 3) / 6));
}

/** rim.c's mix of an ink over the colour under it, from the number of its nine samples that land on the ink. */
function rimMix(ink: number, under: number, hits: number): number {
  return mixChannels(ink, under, (top, bottom) => Math.floor((bottom * (9 - hits) + top * hits + 4) / 9));
}

/** Each class of hit counts from 1 to 8 that mix every pair of channels alike, named by its smallest count. */
function rimSteps(): number[] {
  const seen = new Set<string>();
  const steps: number[] = [];

  for (let hits = 1; hits <= 8; hits++) {
    const mixes: number[] = [];

    for (let under = 0; under < 4; under++) {
      for (let ink = 0; ink < 4; ink++) {
        mixes.push(Math.floor((under * (9 - hits) + ink * hits + 4) / 9));
      }
    }

    const key = mixes.join(',');

    if (!seen.has(key)) {
      seen.add(key);
      steps.push(hits);
    }
  }

  return steps;
}

/** The hit count that names each rim step, smallest first. */
export const RIM_STEPS: number[] = rimSteps();

/**
 * The colour a formula paints in a look.
 *
 * @param formula What the pixel is.
 * @param look The background and each slot's picks.
 * @return The 6 bit rgb colour.
 */
export function evaluate(formula: Formula, look: Look): number {
  switch (formula.kind) {
    case 'bg':
      return look.background;
    case 'pick':
      return look.slots[formula.slot][formula.pick];
    case 'label':
      return labelColourFor(look.slots[formula.slot].accent);
    case 'bright':
      return legibleOver(look.background);
    case 'dim':
      return dimmed(look.slots[formula.slot][formula.pick], look.background);
    case 'lit':
      return lit(look.slots[formula.slot][formula.pick], look.background);
    case 'band':
      return band(look.slots[formula.slot][formula.pick], look.background);
    case 'fixed':
      return formula.rgb;
    case 'blend':
      return blend(evaluate(formula.over, look), evaluate(formula.under, look), formula.step);
    case 'rim':
      return rimMix(evaluate(formula.ink, look), evaluate(formula.under, look), formula.hits);
  }
}

/** A plain formula's string. */
function formatPlain(formula: PlainFormula): string {
  switch (formula.kind) {
    case 'bg':
      return 'bg';
    case 'pick':
      return PICK_LETTERS[formula.pick] + formula.slot;
    case 'label':
      return 'L' + formula.slot;
    case 'bright':
      return 'B';
    case 'dim':
    case 'lit':
    case 'band':
      return WORKED_LETTERS[formula.kind] + ':' + PICK_LETTERS[formula.pick] + formula.slot;
    case 'fixed':
      return '#' + formula.rgb.toString(16).padStart(2, '0');
  }
}

/**
 * The short string a mask carries for a formula. parseFormula reads it back.
 *
 * @param formula The formula.
 * @return Its string, as the file header lists them.
 */
export function formatFormula(formula: Formula): string {
  if (formula.kind === 'blend') {
    return formatPlain(formula.over) + '/' + formatPlain(formula.under) + '@' + formula.step;
  }

  if (formula.kind === 'rim') {
    return formatPlain(formula.ink) + '/' + formatPlain(formula.under) + '~' + formula.hits;
  }

  return formatPlain(formula);
}

/** Reads one plain formula, or null when the text is not one. */
function parsePlain(text: string): PlainFormula | null {
  if (text === 'bg') {
    return { kind: 'bg' };
  }

  if (text === 'B') {
    return { kind: 'bright' };
  }

  const pick = text.match(/^([avis])([0-3])$/);

  if (pick) {
    return { kind: 'pick', slot: Number(pick[2]), pick: LETTER_PICKS[pick[1]] };
  }

  const label = text.match(/^L([0-3])$/);

  if (label) {
    return { kind: 'label', slot: Number(label[1]) };
  }

  const worked = text.match(/^([dln]):([avis])([0-3])$/);

  if (worked) {
    return { kind: LETTER_WORKED[worked[1]], slot: Number(worked[3]), pick: LETTER_PICKS[worked[2]] };
  }

  // lowercase only, so each colour has one spelling and a string always reads back the same
  const fixed = text.match(/^#([0-3][0-9a-f])$/);

  if (fixed) {
    return { kind: 'fixed', rgb: parseInt(fixed[1], 16) };
  }

  return null;
}

/**
 * Reads a formula string back, refusing anything formatFormula would not write.
 *
 * @param text The string.
 * @return The formula.
 */
export function parseFormula(text: string): Formula {
  const refused = new Error('"' + text + '" is not a mask formula');
  const mixed = text.match(/^([^/]+)\/([^/@~]+)([@~])(\d)$/);

  if (!mixed) {
    const plain = parsePlain(text);

    if (!plain) {
      throw refused;
    }

    return plain;
  }

  const top = parsePlain(mixed[1]);
  const under = parsePlain(mixed[2]);
  const amount = Number(mixed[4]);

  if (!top || !under) {
    throw refused;
  }

  if (mixed[3] === '@') {
    if (amount !== 1 && amount !== 2) {
      throw refused;
    }

    return { kind: 'blend', over: top, under, step: amount };
  }

  if (!RIM_STEPS.includes(amount)) {
    throw refused;
  }

  return { kind: 'rim', ink: top, under, hits: amount };
}

/**
 * A theme's background with its base palette on every slot, as theme.c gives them before any Vibrant or Look
 * colour goes on.
 *
 * @param theme The theme number.
 * @return The look.
 */
export function baseLook(theme: number): Look {
  const inverse = theme === THEME_MONO_INVERSE;
  const slot: SlotColours = inverse
    ? { accent: BLACK, value: BLACK, icon: BLACK, sub: DARK_GRAY }
    : { accent: WHITE, value: WHITE, icon: WHITE, sub: LIGHT_GRAY };

  return {
    background: inverse ? WHITE : BLACK,
    slots: Array.from({ length: SLOT_COUNT }, () => ({ ...slot })),
  };
}

/**
 * Every formula that is not a blend or a rim: the background, each slot's picks and label, bright, each pick
 * dimmed, lit, and as a band, and all 64 fixed colours. Picks come first, so a later formula that paints the
 * same as a pick everywhere gives way to the pick.
 *
 * @return The formulas, in that order.
 */
export function baseFormulas(): PlainFormula[] {
  const formulas: PlainFormula[] = [{ kind: 'bg' }];

  for (let slot = 0; slot < SLOT_COUNT; slot++) {
    for (const pick of PICKS) {
      formulas.push({ kind: 'pick', slot, pick });
    }
  }

  for (let slot = 0; slot < SLOT_COUNT; slot++) {
    formulas.push({ kind: 'label', slot });
  }

  formulas.push({ kind: 'bright' });

  for (const kind of ['dim', 'lit', 'band'] as const) {
    for (let slot = 0; slot < SLOT_COUNT; slot++) {
      for (const pick of PICKS) {
        formulas.push({ kind, slot, pick });
      }
    }
  }

  for (let rgb = 0; rgb < 64; rgb++) {
    formulas.push({ kind: 'fixed', rgb });
  }

  return formulas;
}

/** A picture as one 6 bit rgb value a pixel, row by row. */
export type Picture = { width: number; height: number; rgb: Uint8Array };

/** A mask: each pixel's index, and the formula string each index stands for. */
export type Mask = { width: number; height: number; formulas: string[]; indices: Uint8Array };

/** The mark after a formula for a pixel the border draws, which paints the background with the border off. */
export const BORDER_MARK = '!';

/**
 * Paints a mask in a look, as 6 bit rgb a pixel.
 *
 * @param mask The mask.
 * @param look The background and each slot's colours.
 * @param border Whether the border shows. With it off a marked pixel paints the background.
 * @return The painted picture.
 */
export function paintMask(mask: Mask, look: Look, border: boolean): Picture {
  const colours = mask.formulas.map((text) => {
    const marked = text.endsWith(BORDER_MARK);

    return marked && !border ? look.background : evaluate(parseFormula(marked ? text.slice(0, -1) : text), look);
  });

  return { width: mask.width, height: mask.height, rgb: mask.indices.map((index) => colours[index]) };
}
