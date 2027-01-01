/**
 * Panel-kit's mask scheme: everything the thumbnails plugin's mask machinery needs to decode, check, and write a
 * panel-kit face's panel masks. roles.ts holds the formulas, probes.ts the probes, and looks.ts the reference looks.
 * The unit's paf.config.json names this file as the plugin's masks setting, and `paf tool <face> masks` runs with
 * its default export.
 *
 * A square panel has two sets of masks, mask with its header on and mask-bare with it off, each decoded from its
 * own probe shots and checked against its own reference shots. The round watch's strips are headed only. Each
 * set carries a shot of probe A with the border off, so the mask knows which pixels the border draws.
 *
 * The mask walk in each face's paf.dev.config.json shoots every panel in its variants, and `paf tool <face> thumbnails
 * --out=<folder>` crops each variant into a folder of its own. `paf tool <face> masks --crops=<folder>` decodes
 * each panel's mask from that folder, paints it in Vibrant and both Mono themes, and keeps it only when every
 * pixel matches the shots. A panel that fails either way is listed as plain and keeps its shots. Then it writes
 * into resources/emery:
 *
 *   mask/<panel>-<size>.png        the mask with the header on
 *   mask-bare/<panel>-<size>.png   the mask with the header off, for a size the watch can head
 *   masks.json                     the formulas, the formula each mask index stands for, and the plain panels
 *   the reference shots            Vibrant in the folder itself, mono-white, mono-black, and bare
 *
 * Gridlock's walks shoot into the one folder in turn: masks for every panel, masks_am for the time panels on a
 * morning clock, and masks_sun for the Sun 2x2 on a clock that keeps the sun's soft edge off the arc's soft edge.
 * Where the two meet, a pixel mixes three colours, which no formula names. Next Alarm and Beats read the watch's
 * own clock rather than the clock the dev build pins, so a minute or a beat that turns over between a panel's
 * shots draws two readings and leaves the panel plain. Hold the emulator's clock at the walk's clock while it
 * shoots, on either watch, by running `pebble emu-set-time` every second or so.
 *
 * With --round the crops are the round watch's strips, one folder a variant as well, cut from the round mask runs.
 * They go to resources/gabbro, headed only, with the Vibrant shots in its vibrant folder, and their rim words are
 * read as nine sample mixes.
 *
 * `paf tool <face> masks --search` looks for new probe palettes and writes them to src/data/mask-probes.json.
 * Run `paf gen <face> mask-probes` after it, and shoot every mask again.
 */
import path from 'node:path';
import { faceDir } from '../../../paf/tools/shared/faces.ts';
import { BORDER, RIM_STEPS, THEME_MONO, THEME_MONO_INVERSE, THEME_VIBRANT, formatFormula, type Formula, type Look, type PlainFormula } from './roles.ts';
import { savePalettes } from '../../../paf/plugins/thumbnails/masks/probe-file.ts';
import { PANEL_KIT_PROBES, PROBE_FILE, dropPanelKitAliases, readPalettes } from './probes.ts';
import { panelIds, referenceLook } from './looks.ts';
import type { FaceMasks, MaskRun, MaskScheme, MaskSet } from '../../../paf/plugins/thumbnails/masks/scheme.ts';

/** The theme each reference variant is shot in. */
const REFERENCE_THEMES: Record<string, number> = { vibrant: THEME_VIBRANT, 'mono-white': THEME_MONO, 'mono-black': THEME_MONO_INVERSE, bare: THEME_VIBRANT };

/** Each mask folder's variants, headed and bare. */
const MASK_SETS: Record<string, MaskSet> = {
  mask: { shots: ['probe-a', 'probe-b', 'probe-c', 'mono-black'], toggle: { ...BORDER, shot: 'probe-a-no-border' }, checks: ['vibrant', 'mono-white', 'mono-black'] },
  'mask-bare': { shots: ['bare-probe-a', 'bare-probe-b', 'bare-probe-c', 'bare-mono-black'], toggle: { ...BORDER, shot: 'bare-probe-a-no-border' }, checks: ['bare'] },
};

/** Where each reference variant's shots go, inside resources/emery. */
const REFERENCES: Record<string, string> = { vibrant: 'vibrant', 'mono-white': 'mono-white', 'mono-black': 'mono-black', bare: 'bare' };

/** Where each reference variant's strips go on the round watch, inside resources/gabbro. It has no bare set. */
const ROUND_REFERENCES: Record<string, string> = { vibrant: 'vibrant', 'mono-white': 'mono-white', 'mono-black': 'mono-black' };

/**
 * Every blend of two different formulas the panel shows solid, and on the round watch every rim mix of them, with
 * aliases dropped. A rim mix of few or many samples rounds onto one of its two colours in every probe, so it
 * decodes as that colour, and a wearer's pick a full step away paints that edge pixel a step off.
 */
function blendsOf(shown: Formula[], rims: boolean): Formula[] {
  const solid = shown.filter((formula): formula is PlainFormula => formula.kind !== 'blend' && formula.kind !== 'rim');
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

  return dropPanelKitAliases(blends);
}

/**
 * Panel-kit's scheme for one face on one watch.
 *
 * @param face The face, whose panels block in its paf.dev.config.json names each panel's module.
 * @param round Whether the crops are the round watch's strips. They have no bare set, and their rim words are
 *   read as nine sample mixes.
 * @return The scheme.
 */
export function panelKitScheme(face: string, round = false): MaskScheme<Formula, Look> {
  let ids: Record<string, number> | null = null;

  return {
    ...PANEL_KIT_PROBES,
    mixes: (shown) => blendsOf(shown, round),
    palettes: readPalettes,
    sets: round ? { mask: MASK_SETS.mask } : MASK_SETS,
    references: round ? ROUND_REFERENCES : REFERENCES,
    referenceLooks(picture) {
      ids ??= panelIds(face);

      const slug = picture.replace(/-[a-z0-9]+\.png$/, '');
      const panel = ids[slug];

      if (panel === undefined) {
        throw new Error(`${picture} has no module in ${face}'s panels block, so its colours cannot be worked out. Add ${slug} to panels.ids`);
      }

      return Object.fromEntries(Object.entries(REFERENCE_THEMES).map(([variant, theme]) => [variant, referenceLook(theme, panel)]));
    },
  };
}


/**
 * What `paf tool <face> masks` runs with for a panel-kit face.
 *
 * @param run The face, and whether the crops are the round watch's.
 * @return The scheme, the face's resources/emery or resources/gabbro folder, and where a search keeps its
 *   palettes.
 */
export default function panelKitMasks({ face, round }: MaskRun): FaceMasks<Formula, Look> {
  return { scheme: panelKitScheme(face, round), out: path.join(faceDir(face), 'resources', round ? 'gabbro' : 'emery'), savePalettes: (palettes) => savePalettes(PROBE_FILE, palettes) };
}
