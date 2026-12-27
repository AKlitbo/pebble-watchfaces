/**
 * Shared types for the settings app and the phone code: the panels as config.ts lists them, their colours,
 * and their header and border flags. These are type-only, so nothing here reaches a build.
 */

import type { ModuleGroup } from '../pkjs/types';

export type { Block, ModuleGroup, SizeKey } from '../pkjs/types';

import type { RawOption } from '../../paf/ts/clay/builder/ts/types';

/** One themeRows entry: a size mapped to the module whose screenshot it shows. */
export interface ThemeRow {
  size: string;
  thumb?: string;
  alwaysHeaderless?: boolean;
  /** Has a header on a round watch all the same, so its switch shows there. */
  roundHeader?: boolean;
}

/** A module option as config.ts lists it in MODULE_OPTIONS. */
export interface RawModule extends RawOption {
  sizes?: string[];
  themeRows?: ThemeRow[];
  alwaysHeaderless?: boolean;
  vibrant?: string;
  /** The value's colour under Vibrant, for a panel whose value differs from its `vibrant` accent. */
  vibrantValue?: string;
  /** The icon's colour under Vibrant, for a panel whose icon differs from its `vibrant` accent. */
  vibrantIcon?: string;
  group?: ModuleGroup;
  /** The panel whose Look colours this one wears, its theme_alias in C, for a panel that borrows another's. */
  colourOf?: number;
  /** The panels drawn inside this one in their own colours, such as Battery Pair's phone battery. */
  inner?: number[];
}

/** One of a panel's five colour channels. */
export type ChannelKey = 'accent' | 'value' | 'icon' | 'subtitle' | 'background';

/**
 * A module's five channel bytes, each an argb byte or null for mono. The background is the panel's own fill, and a
 * record without one, such as one a four channel string read into, keeps the theme's.
 */
export interface ColorRecord {
  accent: number | null;
  value: number | null;
  icon: number | null;
  subtitle: number | null;
  background?: number | null;
}

/** Module id keyed colour records. */
export type ColorMap = Record<number, ColorRecord>;

/** Module id keyed { size key: true } flag map, one for headerless and one for borderless. */
export type FlagMap = Record<number, Record<string, boolean>>;

/** One Pebble 64 palette colour: its argb byte, css hex, and name. */
export interface PaletteEntry {
  argb: number;
  css: string;
  name: string;
}
