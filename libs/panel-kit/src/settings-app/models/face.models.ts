/**
 * What a face hands the settings app: its generated data and its own grid rules, starters, and layout
 * reader, from the face's src/settings-app/models/.
 */

import type { Block, SizeKey } from '../../pkjs/types';
import type { RoundRing } from './round-grid';
import type { SettingsData } from './settings-data.models';
import type { Field } from './grid-spots';
import type { SignatureLook } from './panel-colours';

/** One size the palette offers, in the order its tabs show. */
export interface BlockSize {
  w: number;
  h: number;
  label: string;
  key: SizeKey;
}

/** One style of what the face draws beside its panels, such as Sidereel's Arcade reel. */
export interface FaceStyle {
  /** The number the watch knows it by. */
  value: number;
  name: string;
  /** What its pictures' file names carry, such as `arcade`. */
  id: string;
  /** The colours it gives the panels under Signature. */
  signature: SignatureLook;
}

/** The styles a face offers, and the keys its watch reads the worn ones from. Each layout keeps its own. */
export interface FaceStyles {
  /** What the face calls them, as the Look page's card is titled, such as Reel Style. */
  title: string;
  /** Every style, in the order the picker shows them. */
  list: FaceStyle[];
  /** The message keys of the day, night, and Quiet Time layouts' styles. */
  keys: { day: string; night: string; quiet: string };
}

export interface FaceSetup {
  /** The face's name, for the page title. */
  name: string;
  /** The face's app uuid from its pebble.appinfo.json, which a backup carries so another face turns it away. */
  uuid: string;
  data: SettingsData;
  /** The sizes the palette offers. */
  sizes: BlockSize[];
  /** Whether a block fits at a spot, the face's own rule from its builder geometry. */
  canPlace(blocks: Block[], row: number, col: number, w: number, h: number, ignoreIdx?: number): boolean;
  /** Where a drop on a cell lands for a block of this size. */
  snapDrop(target: { r: number; c: number }, w: number, h: number): { row: number; col: number };
  /** Reads a layout string onto the face's grid. */
  parse(text: string): Block[];
  /** The starter buttons, in order. */
  starters: { id: string; name: string }[];
  /** The layout string behind each starter. */
  presets: Record<string, string>;
  /** Whether every panel sits in the one column, so the panel editor offers only up and down. */
  oneColumn?: boolean;
  /** A line under the watch on where the face takes panels, for a face whose panels do not fill it. */
  hint?: string;
  /** What a cell belongs to when the face draws something of its own there, such as its reel, or empty. */
  ownCell?(row: number, col: number): string;
  /** Where the panels sit on the square watch, for a face whose panels do not fill it. */
  field?: Field;
  /** The bare face drawn under the panels, as a picture file, for a face that draws more than its panels. */
  picture?: string;
  /**
   * The styles the face comes in. A face with them has the Signature theme, and a picture of itself under its
   * panels for each style in each theme, in place of the one in picture. Left out, it has one look and the three
   * themes.
   */
  styles?: FaceStyles;
  /**
   * The title of the Look page's card for the face's own look rows, the ones the Style card's sample does not
   * show, such as its dial. Left out, the card takes the Appearance section's title.
   */
  lookCard?: string;
  /**
   * The face on a round watch: the ring its panels follow, its starters by the same ids, and the row every
   * middle row header turns to face on a layout, or -1 for none, as the watch's round_header_below takes it.
   */
  round: { ring: RoundRing; presets: Record<string, string>; bar?: (blocks: Block[]) => number };
}

/**
 * The face as the watch the page opened from has it. A round watch starts from the face's round starters,
 * which keep the wide panels in the middle rows where the ring leaves them whole.
 *
 * @param face The face.
 * @param platform The watch, such as emery or gabbro.
 * @return The face, with the starters for that watch.
 */
export function faceFor(face: FaceSetup, platform: string): FaceSetup {
  return platform === 'gabbro' ? { ...face, presets: face.round.presets } : face;
}
