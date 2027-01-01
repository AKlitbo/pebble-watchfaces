/**
 * Mosaic's three probe palettes, the looks a panel is decoded under, and the formulas the probes have to tell
 * apart. The search itself is the thumbnails plugin's.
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
 * Most of what the search climbs for is each pick's colour on the two white probes: a channel at 2 somewhere,
 * and a band that takes its dimmed branch in one and its halfway branch in the other.
 *
 * The palettes are committed in core/data/mask-probes.json, since every mask is shot under them. A palette here
 * is one probe's colours slot by slot, each slot's four picks in the order of PICKS.
 */
import fs from 'node:fs';
import path from 'node:path';
import { hexFromRgb, rgbFromHex } from '../../../paf/plugins/thumbnails/masks/colours.ts';
import { dropAliases, seededRandom } from '../../../paf/plugins/thumbnails/masks/probes.ts';
import type { ProbePalettes, ProbeScheme, ProbeShape } from '../../../paf/plugins/thumbnails/masks/scheme.ts';
import {
  MOSAIC_FORMULAS,
  PICKS,
  SLOT_COUNT,
  THEME_MONO,
  THEME_MONO_INVERSE,
  baseFormulas,
  baseLook,
  type Formula,
  type Look,
  type Pick,
  type SlotColours,
} from './roles.ts';

/** mask-probes.json: each probe's four slots, with each pick as css hex. */
export type ProbeFile = Record<ProbeName, Record<Pick, string>[]>;

type ProbeName = 'A' | 'B' | 'C';

export const PROBE_NAMES: ProbeName[] = ['A', 'B', 'C'];

/** The theme each probe is shot on, A to C: Mono White on Black, then Mono Black on White twice. */
export const PROBE_THEMES: number[] = [THEME_MONO, THEME_MONO_INVERSE, THEME_MONO_INVERSE];

/** Where the committed palettes are kept. */
export const PROBES_JSON = path.resolve(import.meta.dirname, '..', '..', 'data', 'mask-probes.json');

/** How many random looks the alias check paints each formula in, on top of the flat ones. */
const ALIAS_LOOKS = 3000;

/** Three probes of four slots of four picks, each probe over its theme's background. */
export const PROBE_SHAPE: ProbeShape = {
  count: PROBE_NAMES.length,
  groups: [SLOT_COUNT, PICKS.length],
  ground: (probe) => [baseLook(PROBE_THEMES[probe]).background],
};

/**
 * One probe's colours as its four slots.
 *
 * @param palette The probe's colours, slot by slot.
 * @return The slots.
 */
export function slotsOf(palette: number[]): SlotColours[] {
  return Array.from({ length: SLOT_COUNT }, (_unused, slot) => {
    const colours = {} as SlotColours;

    PICKS.forEach((pick, at) => {
      colours[pick] = palette[slot * PICKS.length + at];
    });

    return colours;
  });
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

    return slots.flatMap((slot) => PICKS.map((pick) => rgbFromHex(slot[pick])));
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
    file[name] = slotsOf(palettes[probe]).map((slot) => {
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
 * mask-probes.json's text, one slot to a line, laid out the way Prettier writes it.
 *
 * @param file The palettes in their file form.
 * @return The file's text.
 */
function probeFileText(file: ProbeFile): string {
  const probes = PROBE_NAMES.map((name) => {
    const slots = file[name].map((slot) => '    { ' + PICKS.map((pick) => '"' + pick + '": "' + slot[pick] + '"').join(', ') + ' }');

    return '  "' + name + '": [\n' + slots.join(',\n') + '\n  ]';
  });

  return '{\n' + probes.join(',\n') + '\n}\n';
}

/**
 * Writes palettes the probe search found over the committed ones.
 *
 * @param palettes The palettes.
 */
export function savePalettes(palettes: ProbePalettes): void {
  fs.writeFileSync(PROBES_JSON, probeFileText(palettesToFile(palettes)));
}

/**
 * The committed palettes.
 *
 * @return The palettes in probe order A, B, C.
 */
export function readPalettes(): ProbePalettes {
  return palettesFromFile(JSON.parse(fs.readFileSync(PROBES_JSON, 'utf8')));
}

/**
 * The four looks the decoder reads a pixel under: the three probes, each on its own theme's background, then Mono
 * Black on White with no Look colours.
 *
 * @param palettes The palettes.
 * @return The looks, A, B, C, then the white one.
 */
export function decodeLooks(palettes: ProbePalettes): Look[] {
  const probes = palettes.map((palette, probe) => ({ background: baseLook(PROBE_THEMES[probe]).background, slots: slotsOf(palette) }));

  return [...probes, baseLook(THEME_MONO_INVERSE)];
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
 * A halfway toward the background is a step 1 blend over it, for one. A band is kept apart from that blend, since
 * it takes its dimmed branch in some looks.
 *
 * @param formulas The formulas, earliest first.
 * @return The formulas with the later name of each pair left out.
 */
export function dropMosaicAliases(formulas: Formula[]): Formula[] {
  return dropAliases(formulas, MOSAIC_FORMULAS, looksForAliases());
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

  guaranteed = dropMosaicAliases([...base, ...blends]);
  return guaranteed;
}

/** What the probe search needs from mosaic. */
export const MOSAIC_PROBES: ProbeScheme<Formula, Look> = { ...MOSAIC_FORMULAS, formulas: guaranteedFormulas, decodeLooks, probes: PROBE_SHAPE };
