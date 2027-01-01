/**
 * The Look tab's logic for the setup open in the pill: its badge, the scene cards, each scene in the setup's
 * palette by day, the palette cards, each palette by day and by night on the setup's scene, and the Shuffle card
 * after them. The view in look.page.tsx draws them.
 *
 * Every pick lands in the open setup, which need not be the Day setup the watch wears now. The names come from the
 * folded page, so a card reads as the setting's own choice does. The palette's own row is a theme picker the page
 * keeps no rows for, so its names come from the Night Palette row, which offers the same eight.
 */

import { setupName } from '../../../../paf/plugins/settings/app/library/setups';
import type { Row, Section } from '../../../../paf/plugins/settings/app/rows/page';
import { LOOK_KEYS } from '../../services/read';
import { SETUP_RULES } from '../../services/setups';
import type { HorizonFace } from '../../models/doc.models';
import type { HorizonLook } from '../../models/horizon-look';
import { scenePicture } from '../../models/pictures';
import { SpotPick } from '../../models/spots';
import type { SpotPickValue } from '../../models/spots';

/** The Night Palette row's key, whose choices are the eight palettes. */
export const NIGHT_PALETTE_KEY = 'APPEARANCE_NIGHT_PALETTE';

/** The palettes the Shuffle card's patchwork shows, by day: Sketchbook, Blueprint, Forest, and Cyberpunk. */
export const SHUFFLE_PATCHES: readonly number[] = [0, 3, 4, 6];

/** One picture card: a scene, or a palette with its night look beside the day. */
export interface LookCard {
  /** The number the watch keeps for the pick. */
  value: number;
  name: string;
  /** The picture's name, or null for none. */
  picture: string | null;
  /** The night picture for a palette card, or null for a scene card. */
  night: string | null;
  /** Whether the open setup holds this pick now. */
  picked: boolean;
}

/** The Shuffle card: a patchwork of palettes on the open setup's scene. */
export interface ShuffleCard {
  pictures: (string | null)[];
  picked: boolean;
}

/** A row of the folded page by its key. */
function rowOf(sections: Section[], key: string): Row | undefined {
  return sections.flatMap((section) => section.rows).find((row) => row.key === key);
}

/** A row's choices as numbers, the order the page lists them in. */
function choicesOf(row: Row | undefined): { value: number; name: string }[] {
  return (row && row.options ? row.options : []).map((option) => ({ value: Number(option.value), name: option.label }));
}

/**
 * The badge on each of the open setup's sections, which says which setup the page is editing by the name the Setups
 * pill shows for it.
 *
 * @param face Sketchbook Horizon's part.
 * @param open The open setup, 0 to 4.
 * @return The badge, such as On Ridgeline, or On Setup 3 for an empty one.
 */
export function badgeOf(face: HorizonFace, open: number): string {
  return 'On ' + setupName(SETUP_RULES, face, open);
}

/**
 * The scene cards, each in the open setup's palette by day.
 *
 * @param sections The folded page's sections.
 * @param look The open setup's look.
 * @param platform The watch.
 * @return The cards, in the Scene row's order.
 */
export function sceneCards(sections: Section[], look: HorizonLook, platform: string): LookCard[] {
  return choicesOf(rowOf(sections, LOOK_KEYS.scene)).map(({ value, name }) => ({
    value,
    name,
    picture: scenePicture(value, look.palette, false, platform),
    night: null,
    picked: value === look.scene,
  }));
}

/**
 * The palette cards, each by day and by night on the open setup's scene. A setup on Shuffle lights none of them.
 *
 * @param sections The folded page's sections.
 * @param look The open setup's look.
 * @param platform The watch.
 * @return The cards, in the palette picker's order.
 */
export function paletteCards(sections: Section[], look: HorizonLook, platform: string): LookCard[] {
  return choicesOf(rowOf(sections, NIGHT_PALETTE_KEY)).map(({ value, name }) => ({
    value,
    name,
    picture: scenePicture(look.scene, value, false, platform),
    night: scenePicture(look.scene, value, true, platform),
    picked: !look.shuffle && value === look.palette,
  }));
}

/**
 * The Shuffle card, four palettes by day on the open setup's scene.
 *
 * @param look The open setup's look.
 * @param platform The watch.
 * @return The card.
 */
export function shuffleCard(look: HorizonLook, platform: string): ShuffleCard {
  return { pictures: SHUFFLE_PATCHES.map((palette) => scenePicture(look.scene, palette, false, platform)), picked: look.shuffle };
}

/**
 * The name of the picked card, for the wide layout's watch card.
 *
 * @param cards The cards.
 * @return The picked card's name, or nothing when none is picked.
 */
export function pickedName(cards: LookCard[]): string | undefined {
  const picked = cards.find((card) => card.picked);

  return picked ? picked.name : undefined;
}

/**
 * The picks as the watch reads them. The Pebble Round 2 has no heart rate sensor and shows the temperature for a
 * first spot on Heart Rate, and its pick offers no Heart Rate, so the page shows that spot as Temperature there.
 * The setup keeps the pick it holds, so it reads the same on a Pebble Time 2.
 *
 * @param spots The open setup's picks.
 * @param platform The watch.
 * @return The picks to show, spot 1 first.
 */
export function watchSpots(spots: readonly SpotPickValue[], platform: string): SpotPickValue[] {
  return spots.map((pick, spot) => (platform === 'gabbro' && spot === 0 && pick === SpotPick.HeartRate ? SpotPick.Temperature : pick));
}
