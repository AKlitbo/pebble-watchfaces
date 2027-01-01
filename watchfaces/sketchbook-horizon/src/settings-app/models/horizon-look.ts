/**
 * What one Sketchbook Horizon look is: a scene, a palette or Shuffle, a layout, the three stats spot picks, and the
 * Quick View choice. A setup holds one look, and the watch wears the Day setup's look through its ordinary keys.
 *
 * Every number here is the watch's own, so a look reads and writes the values `settings_schema.c` stores. A look on
 * Shuffle keeps the palette it had, so picking a palette again goes back to it.
 */

import type { Starter } from '../../../paf/plugins/settings/app/library/library.models';
import { SPOT_DEFAULTS, SpotPick } from './spots';
import type { SpotPickValue } from './spots';

/** One whole look, the eight numbers a setup code holds. */
export interface HorizonLook {
  /** 0 to 10, Ridgeline to Monument Valley. */
  scene: number;
  /** The palette, 0 to 7. A look on Shuffle keeps it for when Shuffle goes off. */
  palette: number;
  /** Whether the look moves through every palette, at the pace Shuffle Every sets for every setup. */
  shuffle: boolean;
  /** 0 Balanced, 1 Time Focused, 2 Clock Only. The Pebble Round 2 always draws Balanced. */
  layout: number;
  /** Each stats spot's pick, spot 1 first. */
  spots: SpotPickValue[];
  /** 0 Keep Readouts, 1 Hide Readouts. The Pebble Round 2 has no choice. */
  quickView: number;
}

/** The look the watch wears with nothing saved: Ridgeline in Sketchbook, Balanced, with the default row. */
export const DEFAULT_LOOK: HorizonLook = { scene: 0, palette: 0, shuffle: false, layout: 0, spots: SPOT_DEFAULTS.slice(), quickView: 0 };

/** Each scene's name, by its number, as the Scene row names them. */
export const SCENE_NAMES: readonly string[] = ['Ridgeline', 'Shoreline', 'Skyline', 'Treeline', 'Mount Fuji', 'Giza', 'Half Dome', 'Uluru', 'Niagara Falls', 'Table Mountain', 'Monument Valley'];

/** Each palette's short name, by its number, the way a setup's name and the Copy button spell it. */
export const PALETTE_NAMES: readonly string[] = ['Sketchbook', 'Daybreak', 'Alpenglow', 'Blueprint', 'Forest', 'Mono', 'Cyberpunk', 'Neo Tokyo'];

/**
 * A fresh copy of a look, so an edit to one setup never reaches another through a shared list.
 *
 * @param look The look.
 * @return The copy.
 */
export function copyLook(look: HorizonLook): HorizonLook {
  return { scene: look.scene, palette: look.palette, shuffle: look.shuffle, layout: look.layout, spots: look.spots.slice(), quickView: look.quickView };
}

/**
 * Whether two looks are the same eight numbers.
 *
 * @param one A look.
 * @param other Another.
 * @return True when they match.
 */
export function sameLook(one: HorizonLook, other: HorizonLook): boolean {
  return (
    one.scene === other.scene &&
    one.palette === other.palette &&
    one.shuffle === other.shuffle &&
    one.layout === other.layout &&
    one.quickView === other.quickView &&
    one.spots.length === other.spots.length &&
    one.spots.every((pick, spot) => pick === other.spots[spot])
  );
}

/**
 * The scene's name, which a setup with no name of its own goes by on the pill.
 *
 * @param look The look.
 * @return The name, such as Ridgeline.
 */
export function sceneName(look: HorizonLook): string {
  return SCENE_NAMES[look.scene] || SCENE_NAMES[0];
}

/**
 * The scene and its palette, or Shuffle, for the Copy button and its toast, so two unnamed setups on one scene
 * read apart.
 *
 * @param look The look.
 * @return The name, such as Ridgeline Blueprint or Giza Shuffle.
 */
export function lookName(look: HorizonLook): string {
  return sceneName(look) + ' ' + (look.shuffle ? 'Shuffle' : PALETTE_NAMES[look.palette] || PALETTE_NAMES[0]);
}

/** Each starter by its id: a name, and the look it puts in a setup. */
const STARTER_LOOKS: Record<string, { name: string; look: HorizonLook }> = {
  'everyday': { name: 'Everyday', look: DEFAULT_LOOK },
  'big-clock': { name: 'Big Clock', look: { ...DEFAULT_LOOK, layout: 1, spots: [SpotPick.Steps, SpotPick.Nothing, SpotPick.Nothing] } },
  'night-sky': { name: 'Night Sky', look: { ...DEFAULT_LOOK, palette: 3, layout: 2 } },
};

/**
 * The look a starter puts in a setup.
 *
 * @param id The starter's id.
 * @return A fresh copy of the look, or null for an id that is not a starter.
 */
export function starterLook(id: string): HorizonLook | null {
  const starter = Object.prototype.hasOwnProperty.call(STARTER_LOOKS, id) ? STARTER_LOOKS[id] : null;

  return starter ? copyLook(starter.look) : null;
}

/**
 * What Start Fresh offers: Everyday, the look a fresh watch wears, Big Clock, Time Focused with the steps alone,
 * and Night Sky, Clock Only in Blueprint.
 */
export const STARTERS: readonly Starter[] = Object.keys(STARTER_LOOKS).map((id) => ({ id, name: STARTER_LOOKS[id].name }));
