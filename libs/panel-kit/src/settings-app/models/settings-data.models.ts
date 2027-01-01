/**
 * The shape of each face's generated settings data, which src/tools/settings-data writes into the face's
 * src/settings-app/data/settings-data.g.ts: the panels it has, their pictures on both watches, and the letters of its
 * header fonts for the Look page's sample line. The settings rows come from the phone each time the page opens,
 * as the settings plugin's app/rows/page.ts reads them.
 */

import type { RawModule } from './panel.models';
import type { MaskIndex } from '../../../paf/plugins/thumbnails/masks/mask-file.ts';

export type { SettingValue } from '../../../paf/plugins/settings/app/store/values';

/** One panel the face has, as the layout builder's option list holds it. */
export type ModuleData = RawModule;

/**
 * The folders the Mono shots sit in, one a Mono theme, inside the folder of the Vibrant pictures. A shot there
 * has the same name as the Vibrant picture it stands in for.
 */
export const MONO_SETS = ['mono-white', 'mono-black'] as const;

/** One of the Mono shot folders. */
export type MonoSet = (typeof MONO_SETS)[number];

/** The files each Mono shot folder holds. */
export type MonoFiles = Record<MonoSet, string[]>;

/**
 * A face's panel masks on one watch as masks.json holds them, without its list of plain files. The page takes a
 * picture with no mask table as one that keeps its shot.
 */
export type PanelMasks = Omit<MaskIndex, 'plain'>;

/** The words the Look page sets in each Header Font, in capitals as the watch's headers are. */
export const HEADER_SAMPLE = 'HEART RATE 72';

/** One letter of a header font, in watch pixels at the size the watch draws the font. */
export interface SampleGlyph {
  /** How far the next letter starts along. */
  advance: number;
  /** The letter's outline as an SVG path, its baseline at 0 and up as negative. Empty for a space. */
  d: string;
}

/** A Header Font's letters for the sample line on the Look page. */
export interface HeaderFontSample {
  /** The Header Font setting's value. */
  value: number;
  /** How tall the capitals stand, in watch pixels. */
  capHeight: number;
  /** Each letter HEADER_SAMPLE has, once. */
  glyphs: Record<string, SampleGlyph>;
}

/** Everything the generator reads out of a face. */
export interface SettingsData {
  /** The id of the face's first Plugin panel. */
  pluginFirstId: number;
  modules: ModuleData[];
  /** The thumbnail file for each panel label at each size. */
  pictures: Record<string, Record<string, string>>;
  /** The thumbnails shot in each Mono theme, which the page shows in place of the Vibrant one toned grey. */
  mono: MonoFiles;
  /** The square watch's panel masks, which the page paints in the wearer's colours. */
  masks: PanelMasks;
  /**
   * The round watch's pictures. A strip is as wide as the watch and has the panel in each row it can start
   * in, from the top down, with the left and right columns side by side.
   */
  round: {
    /** The strip file for each panel label at each size. */
    pictures: Record<string, Record<string, string>>;
    /** The strips shot in each Mono theme, kept only for strips with no mask. */
    mono: MonoFiles;
    /** The round watch's panel masks, one for each strip, which the page paints in the wearer's colours one spot at a time. */
    masks: PanelMasks;
    /**
     * The bare face under the panels, by the asset name the page serves it under, for a face that draws more than its
     * panels, or null.
     */
    face: string | null;
  };
  /** The letters of each Header Font the sample line needs, in the select's order. */
  headerFonts: HeaderFontSample[];
}
