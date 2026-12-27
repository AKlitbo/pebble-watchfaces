/**
 * Works a panel's mask out of its probe shots.
 *
 * Each pixel is read under four looks: probe A on black, probes B and C on white, and the Mono Black on White
 * shot with no Look colours. The four colours it shows name its formula, since the probes are picked so every
 * guaranteed formula reads as its own four. A pixel no guaranteed formula explains is tried as a blend of two
 * formulas the panel shows solid elsewhere, which is how an icon's soft edge over another part reads. On the
 * round watch it is tried as a rim mix too, since the rim words mix their edges over nine samples. A pixel
 * that is neither stops the decode with the panel and the pixel named, which is how a new colour helper in the
 * C, or a panel that drew differently between its shots, gets noticed.
 *
 * The border shot is probe A with the border off. A pixel it changes gets a border mark, a `!` after its
 * formula, and it has to show the background there, since nothing on the watch moves with the border.
 */
import { BORDER_MARK, RIM_STEPS, evaluate, formatFormula, type Formula, type Look, type Mask, type Picture, type PlainFormula } from './roles.ts';
import { colourKey, decodeLooks, dropAliases, guaranteedFormulas, hexFromRgb, type ProbePalettes } from './probes.ts';

/** The shots one mask is decoded from. */
export type MaskShots = {
  /** Probes A, B, and C, in that order. */
  probes: Picture[];
  /** Mono Black on White with no Look colours. */
  white: Picture;
  /** Probe A with the border off. */
  noBorder: Picture;
};

let guaranteedKeys: { palettes: ProbePalettes; byKey: Map<number, Formula> } | null = null;

/** Each guaranteed formula by the four colours it paints, worked out once a set of palettes. */
function byKeyFor(palettes: ProbePalettes, looks: Look[]): Map<number, Formula> {
  if (guaranteedKeys?.palettes !== palettes) {
    const byKey = new Map<number, Formula>();

    for (const formula of guaranteedFormulas()) {
      const key = colourKey(looks.map((look) => evaluate(formula, look)));

      if (!byKey.has(key)) {
        byKey.set(key, formula);
      }
    }

    guaranteedKeys = { palettes, byKey };
  }

  return guaranteedKeys.byKey;
}

/**
 * Every blend of two different formulas the panel shows solid, and on the round watch every rim mix of them, with
 * aliases dropped, by the four colours each paints. A rim mix of few or many samples rounds onto one of its two
 * colours in every probe, so it decodes as that colour, and a wearer's pick a full step away paints that edge pixel
 * a step off.
 */
function blendsOf(solid: PlainFormula[], looks: Look[], rims: boolean): Map<number, Formula> {
  const blends: Formula[] = [];

  for (const over of solid) {
    for (const under of [{ kind: 'bg' } as PlainFormula, ...solid]) {
      if (formatFormula(over) !== formatFormula(under)) {
        blends.push({ kind: 'blend', over, under, step: 1 }, { kind: 'blend', over, under, step: 2 });

        if (rims) {
          blends.push(...RIM_STEPS.map((hits): Formula => ({ kind: 'rim', ink: over, under, hits })));
        }
      }
    }
  }

  const byKey = new Map<number, Formula>();

  for (const formula of dropAliases(blends)) {
    const key = colourKey(looks.map((look) => evaluate(formula, look)));

    if (!byKey.has(key)) {
      byKey.set(key, formula);
    }
  }

  return byKey;
}

/**
 * Decodes one panel's mask.
 *
 * @param shots The panel's probe, white, and border shots, all the same size.
 * @param palettes The probe palettes the shots were taken in.
 * @param name The panel and size, such as `battery-1x2`, which a refusal names.
 * @param rims Whether a pixel can be a rim mix as well as a blend, which only the round watch's rim words draw.
 * @return The mask, its indices in the order each formula first appears.
 */
export function decodeMask(shots: MaskShots, palettes: ProbePalettes, name: string, rims = false): Mask {
  const pictures = [...shots.probes, shots.white];
  const { width, height } = shots.white;

  if ([...pictures, shots.noBorder].some((picture) => picture.width !== width || picture.height !== height)) {
    throw new Error(`${name}: its shots are not all the same size`);
  }

  const looks = decodeLooks(palettes);
  const guaranteed = byKeyFor(palettes, looks);
  const count = width * height;
  const keys = new Array<number>(count);
  const found = new Array<Formula | undefined>(count);
  const solid = new Map<string, PlainFormula>();

  for (let pixel = 0; pixel < count; pixel++) {
    keys[pixel] = colourKey(pictures.map((picture) => picture.rgb[pixel]));
    found[pixel] = guaranteed.get(keys[pixel]);

    const formula = found[pixel];

    if (formula && formula.kind !== 'blend' && formula.kind !== 'rim') {
      solid.set(formatFormula(formula), formula);
    }
  }

  const blends = found.includes(undefined) ? blendsOf([...solid.values()], looks, rims) : new Map<number, Formula>();
  const background = looks[0].background;
  const formulas: string[] = [];
  const indices = new Uint8Array(count);

  for (let pixel = 0; pixel < count; pixel++) {
    const formula = found[pixel] ?? blends.get(keys[pixel]);
    const at = `${name} at ${pixel % width},${Math.floor(pixel / width)}`;

    if (!formula) {
      throw new Error(`${at} shows ${pictures.map((picture) => hexFromRgb(picture.rgb[pixel])).join(' ')}, which no formula paints. A new colour in the C, or a panel that drew differently between its shots`);
    }

    // a pixel the border shot changes is the border's, and has to show the background with it off
    const bordered = shots.noBorder.rgb[pixel] !== shots.probes[0].rgb[pixel];

    if (bordered && shots.noBorder.rgb[pixel] !== background) {
      throw new Error(`${at} changes to ${hexFromRgb(shots.noBorder.rgb[pixel])} with the border off rather than to the background, so something moves with the border`);
    }

    const text = formatFormula(formula) + (bordered ? BORDER_MARK : '');
    let index = formulas.indexOf(text);

    if (index === -1) {
      index = formulas.push(text) - 1;
    }

    if (index > 255) {
      throw new Error(`${name} needs more than 256 formulas, which a mask cannot hold`);
    }

    indices[pixel] = index;
  }

  return { width, height, formulas, indices };
}
