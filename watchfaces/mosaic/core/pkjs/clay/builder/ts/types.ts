/**
 * Shared types for the Clay builder pieces. These are type-only, so esbuild
 * strips every import of them and nothing here reaches the bundled component.
 */

import type { ModuleGroup } from '../../../types';

export type { Block, ModuleGroup, SizeKey } from '../../../types';

// the builder shapes that carry no grid vocabulary belong to the framework. re-exported so the mosaic
// pieces keep naming one types module rather than two
export type { Thumbs, ClayComponentInstance } from '../../../../../paf/ts/clay/builder/ts/types';
import type { RawOption } from '../../../../../paf/ts/clay/builder/ts/types';

/** One themeRows entry: a size mapped to the module whose screenshot it shows. */
export interface ThemeRow {
  size: string;
  thumb?: string;
  alwaysHeaderless?: boolean;
  /** Has a header on a round watch all the same, so its switch shows there. */
  roundHeader?: boolean;
  /**
   * Shows the shot with no header or border toggles. A panel drawn in two swatches' colours sits
   * under both, and its toggles stay under the swatch that owns its flags, so the two rows never
   * show the same flag twice.
   */
  shotOnly?: boolean;
}

/** A module option as Clay hands it in, matching config.ts MODULE_OPTIONS. */
export interface RawModule extends RawOption {
  sizes?: string[];
  themeRows?: ThemeRow[];
  themeLabel?: string;
  themeHidden?: boolean;
  alwaysHeaderless?: boolean;
  vibrant?: string;
  group?: ModuleGroup;
}

/** The cleaned module the layout builder draws from. */
export interface ModuleInfo {
  value: number;
  label: string;
  icon: string;
  color: string;
  sizes: string[];
  themeRows?: ThemeRow[];
  group?: ModuleGroup;
}

/** One of a panel's four colour channels. */
export type ChannelKey = 'accent' | 'value' | 'icon' | 'subtitle';

/** A module's four channel bytes, each an argb byte or null for mono. */
export interface ColorRecord {
  accent: number | null;
  value: number | null;
  icon: number | null;
  subtitle: number | null;
}

/** Module id keyed colour records. */
export type ColorMap = Record<number, ColorRecord>;

/**
 * What the every panel picker sets one channel to: an argb byte, null for mono, or 'vibrant' for
 * each panel's own signature colour.
 */
export type ChannelPick = number | null | 'vibrant';

/** The channels the every panel picker touched. A channel left out keeps each panel's own colour. */
export type ChannelPicks = Partial<Record<ChannelKey, ChannelPick>>;

/** Module id keyed { size key: true } flag map, one for headerless and one for borderless. */
export type FlagMap = Record<number, Record<string, boolean>>;

/** One Pebble 64 palette colour: its argb byte, css hex, and name. */
export interface PaletteEntry {
  argb: number;
  css: string;
  name: string;
}

/** One editable colour channel: its key and the label the picker shows. */
export interface Channel {
  key: ChannelKey;
  label: string;
}

/** One per size row in the appearance editor, with its screenshot and flag target. */
export interface SizeRow {
  size: string;
  thumbLabel: string;
  value: number;
  alwaysHeaderless: boolean;
  shotOnly: boolean;
}

/** One module the appearance editor lists, with its size rows. */
export interface ThemeModule {
  value: number;
  label: string;
  thumbLabel: string;
  icon: string;
  vibrant?: string;
  sizeRows: SizeRow[];
  alwaysHeaderless: boolean;
}
