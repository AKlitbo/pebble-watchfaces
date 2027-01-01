/**
 * The shape of each face's generated settings data, which core/tools/settings-data writes into the face's
 * src/settings/settings-data.g.ts: the panels it has and their pictures on both watches. The settings rows come from the
 * phone each time the page opens, as the settings plugin's app/rows/page.ts reads them.
 */

import type { RawModule } from './types';
import type { MaskIndex } from '../../paf/plugins/thumbnails/masks/mask-file.ts';

export type { SettingValue } from '../../paf/plugins/settings/app/store/values';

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

/** Everything the generator reads out of a face. */
export interface SettingsData {
  /** The sizes the face has room for. */
  sizes: string[];
  /** The id of the face's first Plugin panel, or null for a face without them. */
  pluginFirstId: number | null;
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
}
