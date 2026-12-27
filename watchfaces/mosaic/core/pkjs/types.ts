/**
 * Shared domain types for the pkjs layer: the layout wire-string block and the per-module
 * presentation metadata.
 *
 * These are pure vocabulary: every consumer imports them with `import type`, which erases,
 * so nothing here reaches the watch beyond the empty module tsc emits for the file itself.
 * They exist to let the compiler check the shapes both sides pass around.
 */

/** One placed block in the layout grid, the shape the codec round-trips. */
export interface Block {
  module: number;
  row: number;
  col: number;
  w: number;
  h: number;
}

/** The four placeable block sizes, keyed the way the wire string names them. */
export type SizeKey = '1x2' | '2x2' | '1x4' | '2x4';

/** The groups the layout editor's palette sorts panels into. */
export type ModuleGroup =
  | 'Clock'
  | 'Date'
  | 'Progress'
  | 'Weather'
  | 'Sky'
  | 'Health'
  | 'Goals'
  | 'Calendar & Stocks'
  | 'Status';

/** A row of a face's module-meta.ts: the name its panel's pictures start with. */
export interface ModuleMeta {
  slug: string;
}
