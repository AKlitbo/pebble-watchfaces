/**
 * The three probe palettes a panel is shot under, and the check that they tell every formula apart.
 *
 * Each probe gives every slot's four picks a colour through the Look string. Probe A is shot on the black
 * background and probes B and C on white, under Mono Black on White. The decoder reads each pixel under probes
 * A, B, and C and under the Mono Black on White shot with no Look colours, and that run of four colours has to
 * name one formula.
 *
 * Both backgrounds are needed. On black a pick a third of the way over the background, its dimmed colour two
 * thirds over it, and its band two thirds over it are the same colour for every pick. They only part over white
 * with a channel at 2. On white a band reads as the dimmed colour on its dimmed branch and as the step 1 blend on
 * its halfway branch, so each pick needs a white probe on each branch, which is why two probes are white.
 *
 * The palettes are committed in core/data/mask-probes.json, since every mask is shot under them. A new search
 * would make each committed mask wrong, so it only runs when asked.
 */
import {
  PICKS,
  SLOT_COUNT,
  THEME_MONO,
  THEME_MONO_INVERSE,
  baseFormulas,
  baseLook,
  evaluate,
  formatFormula,
  type Formula,
  type Look,
  type Pick,
  type SlotColours,
} from './roles.ts';
import { argbOfCss, argbToCss } from '../../settings/theme/palette.ts';

/** Each probe's four slots, [probe][slot], with 6 bit rgb picks. */
export type ProbePalettes = SlotColours[][];

/** mask-probes.json: each probe's four slots, with each pick as css hex. */
export type ProbeFile = Record<ProbeName, Record<Pick, string>[]>;

type ProbeName = 'A' | 'B' | 'C';

export const PROBE_NAMES: ProbeName[] = ['A', 'B', 'C'];

/** The theme each probe is shot on, A to C: Mono White on Black, then Mono Black on White twice. */
export const PROBE_THEMES: number[] = [THEME_MONO, THEME_MONO_INVERSE, THEME_MONO_INVERSE];

/** How many random looks the alias check paints each formula in, on top of the flat ones. */
const ALIAS_LOOKS = 3000;

/**
 * A 6 bit colour as css hex, each channel one of 00, 55, aa, ff.
 *
 * @param rgb The colour.
 * @return Its hex, as #ff5500.
 */
export function hexFromRgb(rgb: number): string {
  return argbToCss(rgb).toLowerCase();
}

/**
 * Reads a css hex colour back to 6 bits, refusing one that is not a Pebble 64 colour.
 *
 * @param hex The colour, as #ff5500.
 * @return The 6 bit colour.
 */
export function rgbFromHex(hex: string): number {
  const byte = argbOfCss(hex);

  if (byte === 0) {
    throw new Error('"' + hex + '" is not a Pebble 64 colour');
  }

  return byte & 63;
}

/**
 * Reads mask-probes.json into palettes, checking each probe has four slots of four picks.
 *
 * @param data The parsed file.
 * @return The palettes in probe order A, B, C.
 */
export function palettesFromFile(data: ProbeFile): ProbePalettes {
  return PROBE_NAMES.map((name) => {
    const slots = data[name];

    if (!Array.isArray(slots) || slots.length !== SLOT_COUNT) {
      throw new Error('probe ' + name + ' needs ' + SLOT_COUNT + ' slots');
    }

    return slots.map((slot) => {
      const colours = {} as SlotColours;

      for (const pick of PICKS) {
        colours[pick] = rgbFromHex(slot[pick]);
      }

      return colours;
    });
  });
}

/**
 * Turns palettes into the readable form mask-probes.json keeps.
 *
 * @param palettes The palettes.
 * @return The file's contents.
 */
export function palettesToFile(palettes: ProbePalettes): ProbeFile {
  const file = {} as ProbeFile;

  PROBE_NAMES.forEach((name, probe) => {
    file[name] = palettes[probe].map((slot) => {
      const colours = {} as Record<Pick, string>;

      for (const pick of PICKS) {
        colours[pick] = hexFromRgb(slot[pick]);
      }

      return colours;
    });
  });

  return file;
}

/**
 * The three probe looks, each on its own theme's background.
 *
 * @param palettes The palettes.
 * @return The looks, A, B, C.
 */
export function probeLooks(palettes: ProbePalettes): Look[] {
  return palettes.map((slots, probe) => ({ background: baseLook(PROBE_THEMES[probe]).background, slots }));
}

/**
 * The four looks the decoder reads a pixel under: the three probes, then Mono Black on White with no Look
 * colours.
 *
 * @param palettes The palettes.
 * @return The looks, A, B, C, then the white one.
 */
export function decodeLooks(palettes: ProbePalettes): Look[] {
  return [...probeLooks(palettes), baseLook(THEME_MONO_INVERSE)];
}

/**
 * The colours a formula paints in each look.
 *
 * @param formula The formula.
 * @param looks The looks, usually decodeLooks.
 * @return One colour a look, in the same order.
 */
export function formulaTuple(formula: Formula, looks: Look[]): number[] {
  return looks.map((look) => evaluate(formula, look));
}

/** A small seeded random source, so a search and the alias check give the same answer on every machine. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);

    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** Four slots of colours from a random source. */
function randomSlots(random: () => number): SlotColours[] {
  return Array.from({ length: SLOT_COUNT }, () => {
    const colours = {} as SlotColours;

    for (const pick of PICKS) {
      colours[pick] = Math.floor(random() * 64);
    }

    return colours;
  });
}

let aliasLooks: Look[] | null = null;

/**
 * The looks the alias check paints in: every colour on every pick over each background, then random looks over
 * each. The watch only has black and white backgrounds, so those are the two tried.
 */
function looksForAliases(): Look[] {
  if (aliasLooks) {
    return aliasLooks;
  }

  const random = seededRandom(1);
  const looks: Look[] = [];

  for (const background of [0, 63]) {
    for (let rgb = 0; rgb < 64; rgb++) {
      looks.push({ background, slots: Array.from({ length: SLOT_COUNT }, () => ({ accent: rgb, value: rgb, icon: rgb, sub: rgb })) });
    }

    for (let index = 0; index < ALIAS_LOOKS; index++) {
      looks.push({ background, slots: randomSlots(random) });
    }
  }

  aliasLooks = looks;
  return looks;
}

/**
 * Drops each formula that paints the same as an earlier one in every look the watch can have, keeping the first.
 * Two such formulas are one formula under two names, as a halfway toward the background is a step 1 blend over
 * it. A band is kept apart from that blend, since it takes its dimmed branch in some looks.
 *
 * @param formulas The formulas, earliest first.
 * @return The formulas with the later name of each pair left out.
 */
export function dropAliases(formulas: Formula[]): Formula[] {
  const looks = looksForAliases();
  const seen = new Set<string>();

  return formulas.filter((formula) => {
    const key = formulaTuple(formula, looks).join(',');

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

let guaranteed: Formula[] | null = null;

/**
 * The formulas the probes have to tell apart: every base formula, then each base formula that is not a fixed
 * colour drawn over the background at steps 1 and 2, with aliases dropped.
 *
 * @return The formulas.
 */
export function guaranteedFormulas(): Formula[] {
  // a blend over anything but the background is not on the list, since a pick over another pick multiplies past
  // what three probes can split. the decoder only tries one where nothing here fits, and the mask check against
  // the Vibrant and Mono (White on Black) shots catches one it names wrong
  if (guaranteed) {
    return guaranteed;
  }

  const base = baseFormulas();
  const blends: Formula[] = [];

  for (const step of [1, 2] as const) {
    for (const over of base) {
      if (over.kind !== 'fixed') {
        blends.push({ kind: 'blend', over, under: { kind: 'bg' }, step });
      }
    }
  }

  guaranteed = dropAliases([...base, ...blends]);
  return guaranteed;
}

/**
 * A run of colours packed into one number, the way the decoder compares a pixel's shots with a formula's
 * colours.
 *
 * @param colours One colour a look, at most four.
 * @return The packed key.
 */
export function colourKey(colours: number[]): number {
  return colours.reduce((key, colour) => key * 64 + colour, 0);
}


/**
 * The pairs of guaranteed formulas the palettes cannot tell apart, as formula strings. Empty means every
 * pixel the decoder sees names one formula.
 *
 * @param palettes The palettes.
 * @return Each colliding pair, the earlier formula first.
 */
export function collisions(palettes: ProbePalettes): Array<[string, string]> {
  const looks = decodeLooks(palettes);
  const firstByKey = new Map<number, Formula>();
  const pairs: Array<[string, string]> = [];

  for (const formula of guaranteedFormulas()) {
    const key = colourKey(formulaTuple(formula, looks));
    const first = firstByKey.get(key);

    if (first) {
      pairs.push([formatFormula(first), formatFormula(formula)]);
    } else {
      firstByKey.set(key, formula);
    }
  }

  return pairs;
}

/** The squared distance between two colours, a channel step counting one. */
function distance(first: number, second: number): number {
  const red = ((first >> 4) & 3) - ((second >> 4) & 3);
  const green = ((first >> 2) & 3) - ((second >> 2) & 3);
  const blue = (first & 3) - (second & 3);

  return red * red + green * green + blue * blue;
}

/**
 * How close a probe's colours sit to each other and to its background, so the search can push them apart.
 * Two colours a squared distance of 3 or more apart cost nothing, and closer ones cost more the closer they are.
 */
function crowding(palettes: ProbePalettes): number {
  let cost = 0;

  for (const look of probeLooks(palettes)) {
    const colours = [look.background, ...look.slots.flatMap((slot) => PICKS.map((pick) => slot[pick]))];

    for (let first = 0; first < colours.length; first++) {
      for (let second = first + 1; second < colours.length; second++) {
        const gap = Math.max(0, 3 - distance(colours[first], colours[second]));

        cost += gap * gap;
      }
    }
  }

  return cost;
}

/** The palettes with one pick of one probe set to a random colour. */
function changeOne(palettes: ProbePalettes, random: () => number): ProbePalettes {
  const changed = palettes.map((slots) => slots.map((colours) => ({ ...colours })));
  const probe = Math.floor(random() * changed.length);
  const slot = Math.floor(random() * SLOT_COUNT);
  const pick = PICKS[Math.floor(random() * PICKS.length)];

  changed[probe][slot][pick] = Math.floor(random() * 64);
  return changed;
}

/** What the search found, and how many changes it tried to get there. */
export type SearchResult = { palettes: ProbePalettes; iterations: number };

/** The budget of tries to reach no collisions. */
const CLEAR_TRIES = 20000;

/** Tries spent pushing the colours apart once nothing collides. */
const SPREAD_TRIES = 50000;

/**
 * Searches for palettes with no collisions. It changes one pick in one probe at a time and keeps the change when
 * it does no worse. Once nothing collides it spends a while longer pushing the colours apart, keeping only changes
 * that collide no more.
 *
 * Most of what the climb looks for is each pick's colour on the two white probes: a channel at 2 somewhere, and a
 * band that takes its dimmed branch in one and its halfway branch in the other.
 *
 * @param seed Seeds the random source, so the same seed finds the same palettes.
 * @return The palettes and the number of changes tried.
 */
export function searchPalettes(seed: number): SearchResult {
  const random = seededRandom(seed);
  let iterations = 0;
  let palettes: ProbePalettes = Array.from({ length: PROBE_NAMES.length }, () => randomSlots(random));
  let collided = collisions(palettes).length;

  for (let tries = 0; tries < CLEAR_TRIES && collided > 0; tries++) {
    iterations++;

    const changed = changeOne(palettes, random);
    const changedCollided = collisions(changed).length;

    if (changedCollided <= collided) {
      palettes = changed;
      collided = changedCollided;
    }
  }

  if (collided > 0) {
    throw new Error('no probe palettes without collisions after ' + iterations + ' tries. Try another seed');
  }

  let crowded = crowding(palettes);

  for (let tries = 0; tries < SPREAD_TRIES; tries++) {
    iterations++;

    const changed = changeOne(palettes, random);
    const changedCrowded = crowding(changed);

    if (changedCrowded <= crowded && collisions(changed).length === 0) {
      palettes = changed;
      crowded = changedCrowded;
    }
  }

  return { palettes, iterations };
}
