/**
 * What a panel picture draws: a built-in panel's mask painted in its colours, or the face's own screenshot of
 * it for a face or a panel with no mask, or a drawn box for a Plugin panel, whose look depends on what the phone
 * reads.
 */

import type { Block, SizeKey } from '../../../pkjs/types';
import { GRID_COLS, GRID_ROWS, sizeKey } from '../../models/grid';
import { ROUND_WATCH, pictureAt, ringReach, roundHeaderBelow, roundRect } from '../../models/round-grid';
import type { RoundGrid } from '../../models/round-grid';
import type { PanelCatalogue, PanelColours, PanelDef } from '../../../../paf/ts/readings/plugin-panels';
import { THEME_MONO_INVERSE, THEME_MONO, groundOf, panelSlots, panelTheme, signatureColours } from '../../models/panel-colours';
import type { PanelTheme } from '../../models/panel-colours';
import { argbOfCss, cssByName } from '../../../../paf/plugins/settings/app/colour/pebble64';
import { moduleOf, pictureOf } from '../../models/catalogue';
import { SIZE_PX } from '../../models/grid-spots';
import { flagOn } from '../../services/codec/look-codec';
import { maskLook } from './paint.ts';
import type { MaskLook, PanelPaint, RingClip } from './paint.ts';
import type { IndexedArea } from '../../../../paf/plugins/settings/app/pictures/indexed';
import { panelView } from '../../../../paf/plugins/settings/app/plugins/plugin-view';
import type { BoxColours } from '../../../../paf/plugins/settings/app/plugins/ports';
import { FAMILY_READING_CHARS } from '../../../pkjs/plugins/reading-chars';
import type { PanelView } from '../../../../paf/plugins/settings/app/plugins/plugin-view';
import type { MonoFiles, MonoSet, SettingsData } from '../../models/settings-data.models';
import type { PanelKitFace, Placed } from '../../services/store/doc';
import type { Store } from '../../services/store/store.context';
import type { FaceSetup } from '../../models/face.models';

/** A drawn Plugin panel's colours, each channel worked out for the theme. */
export type { BoxColours };

/**
 * What the picture draws. A mask is painted in a look, with `formulas` the formula each of its indices stands
 * for, and shows `label` when it will not load. A round strip's mask paints only `area`, the spot the panel sits
 * in. A strip is a round watch shot, cut from the panel's strip at the corner x and y, in a box `width` watch
 * pixels across.
 */
export type Picture =
  | { kind: 'mask'; src: string; formulas: string[]; look: MaskLook; label: string; area?: IndexedArea }
  | { kind: 'shot'; src: string; filter: string }
  | { kind: 'strip'; src: string; x: number; y: number; width: number; filter: string }
  | { kind: 'box'; view: PanelView; colours: BoxColours; ground: string; border: boolean; size: SizeKey; tall: boolean; style: 'big' | 'rows'; inset?: Inset; round: boolean }
  | { kind: 'blank'; label: string };

/**
 * Where a box's words go on the round watch, in a box `width` by `height` watch pixels, so they stay inside the
 * ring. The body's sides are how far in it sits from the part of the box a straight header leaves, which is the
 * whole box when the header is out on the ring or there is none.
 */
export interface Inset {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
  /** A straight header, for a box in a middle row, or null. */
  header: StraightHeader | null;
  /** The header that follows the ring, for a box in the top or bottom row, or null. */
  ring: RingHeader | null;
  /** Whether the ring leaves the box too little room for its usual layout, so it takes the narrow one. */
  narrow: boolean;
  /**
   * The box's header edge is its bottom: the wide edge of a box in the top row, or a middle row box whose
   * header faces down to the bar row. A bar the watch puts against the header goes along this edge.
   */
  flatBelow: boolean;
  /** Where a bar riding the ring goes, for a box in the top or bottom row, or null. */
  rimBar: RimBar | null;
  /** The middle of the watch from the box's top left corner and the ring's radius, which the box's fill stops at. */
  middle: { x: number; y: number; radius: number };
}

/**
 * A bar riding the ring inside a box at the top or bottom of the watch, the way the watch's draw_rim_bar puts it.
 * Lengths are watch pixels and angles are radians from straight up or down, toward the right of the watch above
 * zero. The bar fills from `from` toward `to`, which is left to right across the watch.
 */
export interface RimBar {
  /** The middle of the watch, from the box's top left corner. */
  x: number;
  y: number;
  /** The bar runs along the bottom of the watch rather than the top. */
  below: boolean;
  /** The radius of its outer edge. */
  outer: number;
  from: number;
  to: number;
}

/** A straight header on the round watch: how far in from each side the ring cuts it, and which way it faces. */
export interface StraightHeader {
  left: number;
  right: number;
  /** The strip runs along the box's bottom edge, the way the watch faces every header toward its bar row. */
  below: boolean;
  /** The label takes the right end and the checker the left, as in the right column of the watch. */
  labelRight: boolean;
}

/** A header along the ring, the way the watch draws one on its top and bottom rows. Lengths are watch pixels. */
export interface RingHeader {
  /** The middle of the watch, from the box's top left corner. */
  x: number;
  y: number;
  /** The ring's radius. The header is the band of it HEADER_H thick. */
  outer: number;
  /** The header runs along the bottom of the watch rather than the top. */
  below: boolean;
  /** The side a half width box meets the middle of the watch on, or null for a full width box. */
  spine: 'left' | 'right' | null;
  /** How far round the label's circle the box reaches before its wide edge cuts it, in radians from straight up or down. */
  arc: number;
  /** From straight up or down to a half width box's label, along the label's circle. */
  lead: number;
}

/** Where the label of a header along the ring goes, and how far its solid block runs. */
export interface RingLabel {
  /** The font size, which shrinks for a label too long for its piece of the ring. */
  size: number;
  /** How long the label is along its circle. */
  length: number;
  /** The radius the middle of its capitals sits on. */
  radius: number;
  /** Where its middle is, in radians from straight up or down, toward the right of the watch above zero. */
  centre: number;
  /** Where its block ends either side of straight up or down, in radians. */
  ends: number;
}

// how wide a monospace character is, as a share of the font size
const CHAR_WIDTH = 0.62;

// the watch's own numbers, from panel_engine.h and panel_engine.c, all in watch pixels
export const HEADER_H = 14; // the header strip's height, and the band's thickness on the ring
export const RING_CLEAR = 2; // what the watch keeps between the ring's border and anything inside it
export const CURVED_PAD = 5; // kept either side of a label on the ring
export const CURVED_LEAD_PAST = 3; // a half width box's label starts this far past its inner edge
export const CURVED_SIZE = 13; // the size a label on the ring is drawn at, in the default header font
export const CURVED_SMALLEST = 6; // a label too long for its piece of the ring stops shrinking here
export const CURVED_HATCH_LEAST = 8; // a header with less checker than this after its label goes solid
export const HALF_BODY_W = 90; // a half width box with less room than this takes the narrow layout
export const WIDE_LEAST_W = 200; // a full width box with less room than this does the same
export const NARROW_BODY_H = 22; // a small half width box's body, along its wide edge
export const CORNER_IN = 3; // how far that body sits in from the wide edge when the header is out on the ring
export const NARROW_INK_IN = 2; // how far a reading's own pixels sit in from that body's edge
export const QUARTER_BODY_H = 66; // a two row box's body
export const CAP_ROW_H = 28; // a full width box's body at the top or bottom of the watch
export const CAP_ROW_TALL_H = 38; // the same with no header
export const WIDE_BODY_W = 228; // a full width body stops here, centred
export const RIM_BAR_GAP = 2; // between the header, or the ring, and a bar riding it
export const RIM_BAR_H = 4; // how thick a bar riding the ring is
export const RIM_BAR_END = 3; // what a bar riding the ring keeps clear of the box's straight edges
export const HEADER_HATCH_LEAST = 12; // a straight header with less checker than this after its label goes solid

// the least size Android's WebView draws text at, whatever the page asks for. a header label measured smaller
// than this is drawn wider than measured, so its room is counted at this size
const TEXT_LEAST_PX = 8;

/**
 * The part of a box the ring leaves between two lines, from the box's left. It takes the narrower of the two
 * lines and keeps clear of the ring by RING_CLEAR, as the watch's grid_span does.
 */
function spanBetween(box: { left: number; top: number; width: number }, radius: number, from: number, to: number): { left: number; right: number } {
  const middle = ROUND_WATCH / 2 - box.left;
  const reach = Math.min(ringReach(radius, box.top + from), ringReach(radius, box.top + to - 1)) - RING_CLEAR;

  return { left: Math.max(0, middle - reach), right: Math.min(box.width, middle + reach) };
}

/** What decides where a box's body goes, beyond the box itself. */
interface BodyRules {
  /** The body sits by the box's bottom edge rather than its top. */
  flatBelow: boolean;
  /** A header is out on the ring, which takes the radius in by HEADER_H. */
  rim: boolean;
  header: boolean;
  half: boolean;
  tall: boolean;
}

/**
 * The part of a box its body takes, between two lines from its top, the way the watch's round_body picks it.
 * A box with room for its usual layout gets the whole width the ring leaves. One without takes the narrow
 * layout, a strip along its wide edge, and a half width two row box always does, since a Plugin panel has
 * no square layout of its own to keep. The watch also moves a body over its header down by the header's
 * border line, which the page leaves out, since its header is not that line's height.
 */
function roundBody(box: { left: number; top: number; width: number; height: number }, radius: number, from: number, to: number, rules: BodyRules): { left: number; right: number; top: number; bottom: number; narrow: boolean } {
  let top = from;
  let bottom = to;
  let span = spanBetween(box, radius, top, bottom);
  const narrow = span.right - span.left < (rules.half ? HALF_BODY_W : WIDE_LEAST_W) || (rules.half && rules.tall);

  if (narrow && rules.half && !rules.tall) {
    // with the header out on the ring a reading has room to sit clear of the edge
    if (rules.rim) {
      top += CORNER_IN;
      bottom -= CORNER_IN;
    }

    top = rules.flatBelow ? bottom - NARROW_BODY_H : top;
    bottom = top + NARROW_BODY_H;
    span = spanBetween(box, radius, top + NARROW_INK_IN, bottom - NARROW_INK_IN);
  } else if (narrow) {
    const block = rules.tall ? QUARTER_BODY_H : rules.header ? CAP_ROW_H : CAP_ROW_TALL_H;

    top = rules.flatBelow ? bottom - block : top;
    bottom = top + block;
    span = spanBetween(box, radius, top, bottom);
  }

  let { left, right } = span;

  if (!rules.half && right - left > WIDE_BODY_W) {
    left += Math.floor((right - left - WIDE_BODY_W) / 2);
    right = left + WIDE_BODY_W;
  }

  return { left: left, right: right, top: top, bottom: bottom, narrow: narrow };
}

/**
 * Where the words go in a box on the round watch, so a drawn Plugin panel keeps them inside the ring the way
 * the watch does.
 *
 * A middle row box keeps a straight header, along whichever edge faces the face's bar row, and the ring's cut
 * is taken on the header's own lines. A box in the top or bottom row wears its header along the ring. Either
 * way the body takes the part of the box the watch's round_body gives it, cut on that part's own lines.
 *
 * @param grid The round watch's grid.
 * @param spot The box's top left cell and how many columns and rows it covers.
 * @param header Whether the box has a header. One without has the whole box for its body.
 * @param bar The row every middle row header turns to face, or -1 for none.
 * @param ringBar Whether a bar rides the ring in the box, which the body then keeps inside, as the watch keeps
 * whatever it draws after that bar.
 * @return Where its body goes, and its header.
 */
export function roundInset(grid: RoundGrid, spot: { row: number; col: number; w: number; h: number }, header: boolean, bar: number, ringBar = false): Inset {
  const box = roundRect(grid, spot.row, spot.col, spot.w, spot.h);
  const outer = ROUND_WATCH / 2 - grid.top;
  const half = spot.w !== GRID_COLS;
  const spineRight = half && spot.col < GRID_COLS / 2;
  const curves = spot.row === 0 || spot.row + spot.h === GRID_ROWS;
  // a box at the top or bottom has its wide edge toward the middle of the watch
  const flatBelow = curves ? box.top + Math.floor(box.height / 2) < ROUND_WATCH / 2 : roundHeaderBelow(spot.row, spot.h, bar);
  const straight = header && !curves;
  const rules = { flatBelow: flatBelow, rim: header && curves, header: header, half: half, tall: spot.h === 2 };

  // the part a straight header leaves
  let from = straight && !flatBelow ? HEADER_H : 0;
  let to = straight && flatBelow ? box.height - HEADER_H : box.height;
  const area = { from: from, to: to };

  // a header out on the ring leaves the whole box but the border line along its wide edge
  if (header && curves) {
    from = flatBelow ? 0 : 1;
    to = from + box.height - 1;
  }

  const body = roundBody(box, outer - (rules.rim ? HEADER_H : 0), from, to, rules);
  // a bar riding the ring sits inside the header out there, or inside the ring's border line with none
  const barOuter = outer - (header ? HEADER_H : 1) - RIM_BAR_GAP;

  if (ringBar && curves) {
    // the watch picks the body's layout first and draws the bar after, so the layout stays and only its sides come in
    const inside = spanBetween(box, barOuter - RIM_BAR_H, body.top, body.bottom);

    body.left = Math.max(body.left, inside.left);
    body.right = Math.min(body.right, inside.right);
  }

  const strip = flatBelow ? box.height - HEADER_H : 0;
  const cut = spanBetween(box, outer, strip, strip + HEADER_H);
  const middle = outer - HEADER_H / 2;
  const wide = box.top + (flatBelow ? box.height - 1 : 0);
  const ring: RingHeader = {
    x: ROUND_WATCH / 2 - box.left,
    y: ROUND_WATCH / 2 - box.top,
    outer: outer,
    below: !flatBelow,
    spine: half ? (spineRight ? 'right' : 'left') : null,
    arc: Math.atan2(ringReach(middle, wide), Math.abs(wide - ROUND_WATCH / 2)),
    lead: ROUND_WATCH / 2 - grid.left + CURVED_LEAD_PAST,
  };

  // the bar runs from beside the middle of the watch, or from one end of the box, out to where the box's wide edge cuts it
  const barMiddle = barOuter - RIM_BAR_H / 2;
  const barEdge = flatBelow ? box.height - RIM_BAR_END - 2 : RIM_BAR_END + 1;
  const barDown = Math.abs(barEdge - ring.y);
  const far = Math.atan2(Math.sqrt(Math.max(0, barMiddle * barMiddle - barDown * barDown)), barDown);
  const near = Math.atan2(ROUND_WATCH / 2 - grid.left + 1 + RIM_BAR_END, barMiddle);
  const [barFrom, barTo] = !half ? [-far, far] : spineRight ? [-far, -near] : [near, far];

  return {
    left: body.left,
    right: box.width - body.right,
    top: Math.max(0, body.top - area.from),
    bottom: Math.max(0, area.to - body.bottom),
    width: box.width,
    height: box.height,
    header: straight ? { left: cut.left, right: box.width - cut.right, below: flatBelow, labelRight: half && !spineRight } : null,
    ring: header && curves ? ring : null,
    narrow: body.narrow,
    flatBelow: flatBelow,
    rimBar: curves ? { x: ring.x, y: ring.y, below: !flatBelow, outer: barOuter, from: barFrom, to: barTo } : null,
    middle: { x: ring.x, y: ring.y, radius: outer },
  };
}

/**
 * The row every middle row header turns to face on a layout: the face's own pick, or -1 when the face has
 * none or the layout lacks the panel it goes by.
 *
 * @param face The face.
 * @param blocks The layout's panels.
 * @return The row, or -1.
 */
export function headerBar(face: FaceSetup, blocks: Block[]): number {
  return face.round.bar ? face.round.bar(blocks) : -1;
}

/**
 * Fits a label to its piece of the ring and works out where it and its block go, the way the watch's
 * draw_curved_header does. A full width box centres its label on straight up or down. A half width one starts
 * it a little past its inner edge and runs it out toward the box's outer side.
 *
 * @param ring The header along the ring.
 * @param text The label.
 * @return The label's size, length, radius, and middle, and where its block ends.
 */
export function ringLabel(ring: RingHeader, text: string): RingLabel {
  const radius = ring.outer - HEADER_H / 2;
  const half = ring.spine !== null;
  const room = ring.arc * radius * (half ? 1 : 2) - CURVED_PAD - (half ? ring.lead : CURVED_PAD);
  let size = CURVED_SIZE;

  while (text.length * CHAR_WIDTH * size > room && size > CURVED_SMALLEST) {
    size--;
  }

  const length = text.length * CHAR_WIDTH * size;
  const block = half ? ring.lead + length + CURVED_PAD : length / 2 + CURVED_PAD;
  // too little checker left after the block to be worth showing, so the block takes the whole band
  const ends = block / radius > ring.arc - CURVED_HATCH_LEAST / radius ? Math.PI / 2 : block / radius;
  const along = half ? (ring.lead + length / 2) / radius : 0;

  return { size: size, length: length, radius: radius, centre: ring.spine === 'right' ? -along : along, ends: ends };
}

// the colour a Plugin panel takes under Vibrant when a channel is left on the theme, the colour the
// watch's vibrant table gives the sixteen Plugin panel ids
const PLUGIN_VIBRANT = 'Malachite';

/**
 * A Vibrant shot toned to the theme: grey under mono, and turned over to black on white under the inverted
 * mono. The page only tones a shot when the face has no Mono shot of that panel.
 */
function filterFor(theme: PanelTheme): string {
  if (theme === THEME_MONO) {
    return 'grayscale(1) brightness(1.2)';
  }

  if (theme === THEME_MONO_INVERSE) {
    return 'grayscale(1) invert(1)';
  }

  return 'none';
}

/** The folder of Mono shots for a theme, or null for a theme drawn in colour. */
function monoSetFor(theme: PanelTheme): MonoSet | null {
  if (theme === THEME_MONO) {
    return 'mono-white';
  }

  return theme === THEME_MONO_INVERSE ? 'mono-black' : null;
}

/**
 * A shot for a panel listed as plain, or one the square watch never draws, such as the round watch's Stacked
 * Clock on the Look page, and the filter it takes. Under a Mono theme the face's own Mono shot of the panel
 * stands in for the Vibrant one, and a panel with no Mono shot shows the Vibrant one toned to the theme. The
 * phone serves those shots one file at a time, under a name with no slash, so the folder and the file are
 * joined by a dash, as in `emery-mono-white-alarm-1x2.png` or `gabbro-alarm-1x2.png`.
 *
 * @param folder The folder the Vibrant pictures are served from, such as `thumbs`.
 * @param file The Vibrant picture's file name.
 * @param theme The layout's theme.
 * @param mono The Mono shots the face still shows from that folder.
 * @return The picture's address and filter.
 */
export function themedShot(folder: string, file: string, theme: PanelTheme, mono: MonoFiles): { src: string; filter: string } {
  const set = monoSetFor(theme);

  if (set && mono[set].includes(file)) {
    return { src: folder + '-' + set + '-' + file, filter: 'none' };
  }

  return { src: folder + '-' + file, filter: filterFor(theme) };
}

/**
 * A Plugin panel's five channels for a theme. A channel the panel picked shows in every theme, as the watch
 * draws it, and one left on the theme takes the theme's ink, Malachite under Vibrant, or the style's ink under Signature. A background left on
 * the theme takes the theme's background.
 *
 * @param colours The panel's colours, each `theme` or a css hex.
 * @param theme The layout's theme.
 * @return Each channel's css colour.
 */
export function boxColours(colours: PanelColours, theme: PanelTheme): BoxColours {
  const signature = typeof theme === 'number' ? null : signatureColours(theme, 'status');
  const mono = theme === THEME_MONO || theme === THEME_MONO_INVERSE;
  const ink = theme === THEME_MONO_INVERSE ? '#000000' : '#ffffff';
  const fallback = signature ? signature.accent : mono ? ink : cssByName(PLUGIN_VIBRANT) || ink;
  const pick = (channel: string, plain: string) => (channel === 'theme' ? plain : channel);

  return {
    accent: pick(colours.accent, fallback),
    value: pick(colours.value, mono ? ink : fallback),
    icon: pick(colours.icon, mono ? ink : fallback),
    sub: pick(colours.sub, signature ? signature.subtitle : ink),
    background: pick(colours.background, signature ? signature.background : theme === THEME_MONO_INVERSE ? '#ffffff' : '#000000'),
  };
}

/**
 * The folders each watch's pictures are served from. A mask's name goes after its folder and a dash, so
 * `mask/battery-1x2.png` comes from the appinfo's `emery-mask` folder on the square watch and `gabbro-mask` on
 * the round one, and `mask-bare/battery-1x2.png` from `emery-mask-bare`.
 */
const SQUARE_FOLDER = 'emery';
const ROUND_FOLDER = 'gabbro';

/**
 * The mask file a square picture paints from: the one shot with the header off when the panel draws without
 * one and the face has that file, else the headed one. A size the watch never heads has no bare file, and
 * its headed mask is already what the watch draws.
 *
 * @param data The face's data.
 * @param file The panel's picture file name, such as `battery-1x2.png`.
 * @param headed Whether the panel draws its header.
 * @return The mask's name, such as `mask-bare/battery-1x2.png`, or null for a picture with no mask.
 */
export function maskFile(data: SettingsData, file: string, headed: boolean): string | null {
  const masks = data.masks;
  const bare = 'mask-bare/' + file;
  const name = 'mask/' + file;

  if (!headed && masks.files[bare]) {
    return bare;
  }

  return masks.files[name] ? name : null;
}

/**
 * A square watch picture of a built-in panel: its mask painted in the panel's colours, with its header and
 * border, or for a picture with no mask, its shot in the theme.
 *
 * @param data The face's data, which lists its masks and its Mono shots.
 * @param file The panel's picture file name, such as `battery-1x2.png`.
 * @param label The panel's name, which shows when the mask will not load.
 * @param paint The theme, the colours, the border, and the header.
 * @return The picture.
 */
export function squarePicture(data: SettingsData, file: string, label: string, paint: PanelPaint): Picture {
  const masks = data.masks;
  const name = maskFile(data, file, paint.header);

  if (!name) {
    return { kind: 'shot', ...themedShot(SQUARE_FOLDER, file, paint.theme, data.mono) };
  }

  return { kind: 'mask', src: SQUARE_FOLDER + '-' + name, formulas: masks.files[name].map((at) => masks.formulas[at]), look: maskLook(paint), label };
}

/**
 * A round watch picture of a built-in panel in one spot of its strip: the strip's mask painted in the panel's
 * colours and border, or for a strip with no mask, its shot in the theme.
 * The round watch has masks shot with the header on only, so the picture always shows it.
 *
 * @param data The face's data, which lists its round masks and its round Mono shots.
 * @param file The panel's strip file name, such as `battery-1x2.png`.
 * @param label The panel's name, which shows when the mask will not load.
 * @param paint The theme, the colours, and the border.
 * @param spot The spot's box in the strip, in watch pixels.
 * @param watch Where the spot sits on the watch and the ring's radius, so a panel's background stops at the ring.
 * @return The picture.
 */
export function stripPicture(data: SettingsData, file: string, label: string, paint: PanelPaint, spot: IndexedArea, watch: Omit<RingClip, 'background'>): Picture {
  const masks = data.round.masks;
  const name = 'mask/' + file;

  if (masks.files[name]) {
    const look = { ...maskLook(paint), ring: { ...watch, background: argbOfCss(groundOf(paint.theme)) & 63 } };

    return { kind: 'mask', src: ROUND_FOLDER + '-' + name, formulas: masks.files[name].map((at) => masks.formulas[at]), look, label, area: spot };
  }

  return { kind: 'strip', ...themedShot(ROUND_FOLDER, file, paint.theme, data.round.mono), x: spot.x, y: spot.y, width: spot.width };
}

/** The picture for a built-in panel at a size on the square watch, or its name when it has no picture. */
function modulePicture(data: SettingsData, module: number, size: SizeKey, paint: PanelPaint): Picture {
  const entry = moduleOf(data, module);
  const file = pictureOf(data, entry, size);
  const label = entry ? entry.label : 'Panel ' + module;

  return file ? squarePicture(data, file, label, paint) : { kind: 'blank', label };
}

/**
 * What a built-in panel paints with: its Look colours and its parts' in the theme, and its border and header
 * at the size.
 *
 * @param data The face's data.
 * @param doc The Doc, for the Look colours and the header and border flags.
 * @param theme The layout's theme.
 * @param module The panel's id.
 * @param size The size.
 * @return The paint.
 */
export function defaultPaint(data: SettingsData, doc: Pick<PanelKitFace, 'colors' | 'headerless' | 'borderless'>, theme: PanelTheme, module: number, size: string): PanelPaint {
  return { theme, slots: panelSlots(data, doc, theme, module), border: !flagOn(doc.borderless, module, size), header: !flagOn(doc.headerless, module, size) };
}

/**
 * What a layout's panels take their colours from, by its theme and its style.
 *
 * @param face The face, for its styles.
 * @param doc The Doc.
 * @param layout The layout.
 * @return The theme, or the style's Signature.
 */
export function layoutTheme(face: Pick<FaceSetup, 'styles'>, doc: Pick<PanelKitFace, 'layouts'>, layout: number): PanelTheme {
  const { theme, style } = doc.layouts[layout];

  return panelTheme(face, theme, style);
}

/**
 * What a placed panel paints with on its layout: its Look colours and its parts' in the layout's theme, and its
 * border and header at the size it sits at.
 *
 * @param face The face, for its data and its styles.
 * @param doc The Doc.
 * @param layout The layout the panel sits on.
 * @param block The placed panel.
 * @return The paint.
 */
export function placedPaint(face: Pick<FaceSetup, 'data' | 'styles'>, doc: PanelKitFace, layout: number, block: Placed): PanelPaint {
  return defaultPaint(face.data, doc, layoutTheme(face, doc, layout), block.module, sizeKey(block.w, block.h));
}

/**
 * The picture for a built-in panel on the round watch, cut from its strip at the spot it sits in, since a
 * panel looks different in every spot of a round watch. A panel the round watch has no strip for, such as
 * a heart rate panel saved on the other watch, shows its name.
 *
 * @param data The face's data.
 * @param grid The round watch's grid.
 * @param block The panel and its spot.
 * @param paint The theme, the colours, and the border, from placedPaint.
 * @return The picture.
 */
export function roundPicture(data: SettingsData, grid: RoundGrid, block: Placed, paint: PanelPaint): Picture {
  const entry = moduleOf(data, block.module);
  const file = pictureOf(data, entry, sizeKey(block.w, block.h), data.round.pictures);
  const label = entry ? entry.label : 'Panel ' + block.module;

  if (!file) {
    return { kind: 'blank', label };
  }

  const corner = pictureAt(grid, '0,0', block.row, block.col, block.w, block.h);
  const box = roundRect(grid, block.row, block.col, block.w, block.h);

  const watch = { left: box.left, top: box.top, radius: ROUND_WATCH / 2 - grid.top };

  return stripPicture(data, file, label, paint, { x: corner.x, y: corner.y, width: box.width, height: box.height }, watch);
}

/**
 * The picture for a panel in a spot on the watch the page draws: the round strip at that spot on the round
 * watch, the square picture in the panel's own colours, border, and header on the square one, and a drawn box
 * for a Plugin panel on either.
 *
 * @param store The face, the Doc, the readings, and the watch's shape.
 * @param block The panel and its spot. A Plugin panel names its library panel.
 * @param layout The layout the panel sits on, or would.
 * @param bar The row the layout's middle row headers face on the round watch, from headerBar.
 * @return The picture.
 */
export function placedPicture(store: Pick<Store, 'face' | 'doc' | 'catalogue' | 'shape'>, block: Placed, layout: number, bar: number): Picture {
  const { face, doc, catalogue, shape } = store;
  const panel = block.plugin ? doc.library.find((each) => each.id === block.plugin) : undefined;

  if (panel) {
    const picture = pluginPicture(panel, catalogue, layoutTheme(face, doc, layout), shape.round !== null);

    if (!shape.round || picture.kind !== 'box') {
      return picture;
    }

    const placed = { ...picture, inset: roundInset(shape.round, block, picture.view.header !== null, bar) };

    return barPlace(placed) === 'ring' ? { ...picture, inset: roundInset(shape.round, block, picture.view.header !== null, bar, true) } : placed;
  }

  if (shape.round) {
    return roundPicture(face.data, shape.round, block, placedPaint(face, doc, layout, block));
  }

  return modulePicture(face.data, block.module, sizeKey(block.w, block.h), placedPaint(face, doc, layout, block));
}

// the box's border on both sides, in page pixels
const BOX_BORDER = 4;

/** The caption lines the watch has under a Big or Big Wide panel's value, and under a Wide one's. */
const CAPTION_LINES: Record<SizeKey, number> = { '1x2': 0, '1x4': 1, '2x2': 2, '2x4': 2 };

/**
 * The caption lines under a drawn box's value, in the order the watch fills them: the first field's OF line
 * and its word, the words a header that is off leaves, and then the other fields' values. A Big or Big Wide
 * panel has two lines and a Wide one has one, where the OF line and its word go together. A Small panel draws
 * its value alone, and so does a Wide one with a bar, since the bar takes the line's place, or one in a narrow
 * spot on the round watch, at its top or bottom. A round watch leaves a goal's word out.
 *
 * The watch also puts the reason a reading is missing first, which the page does not know, so it is left out.
 *
 * @param view What the box shows.
 * @param size The box's size.
 * @param round Whether it is drawn for the round watch.
 * @param narrow Whether its spot on the round watch takes the narrow layout, false where the spot is not known.
 * @return The lines, and how many fields after the first get one.
 */
export function boxCaption(view: PanelView, size: SizeKey, round: boolean, narrow = false): { lines: string[]; room: number } {
  const [first, ...rest] = view.fields;
  const tall = size === '2x2' || size === '2x4';
  const max = size === '1x4' && (first.bar !== null || (round && narrow)) ? 0 : CAPTION_LINES[size];
  const lines: string[] = [];

  if (first.note.length > 0) {
    if (tall) {
      lines.push(...(round ? first.note.slice(0, 1) : first.note));
    } else {
      lines.push(first.note.join(' '));
    }
  }

  if (view.header === null) {
    lines.push(view.named);
  }

  const room = Math.max(0, max - lines.length);

  lines.push(...rest.map((field) => field.value));

  return { lines: lines.slice(0, max), room };
}

/**
 * Where a drawn box's bar goes, which is where the watch draws its first field's gauge or goal.
 *
 * - `foot`: along the bottom of the body, under the value and its caption lines, as the square watch draws a
 *   Small, Big, or Big Wide panel.
 * - `beside`: in the value's row, between the value and the far end, as on a Wide panel.
 * - `head`: tight against the header's edge, ahead of the value, as the round watch draws a Small, Big, or Big
 *   Wide panel in the middle of the watch. The editor's round preview sits in no spot, so it draws this way too.
 * - `ring`: riding the ring, for a panel at the top or bottom of the round watch whose body has no room for one.
 * - `none`: no bar, or Rows, which draws a bar in each row.
 *
 * @param picture The drawn box.
 * @return Where its bar goes.
 */
export function barPlace(picture: Pick<Extract<Picture, { kind: 'box' }>, 'view' | 'size' | 'style' | 'tall' | 'round' | 'inset'>): 'foot' | 'beside' | 'head' | 'ring' | 'none' {
  const { view, size, inset } = picture;
  const ring = inset !== undefined && inset.rimBar !== null;

  if (view.fields[0].bar === null || (picture.style === 'rows' && picture.tall && view.fields.length > 1)) {
    return 'none';
  }

  if (size === '1x4') {
    return ring && inset.narrow ? 'ring' : 'beside';
  }

  if (!picture.round) {
    return 'foot';
  }

  // a Small panel only rides the ring in a spot too narrow for its body, and a bigger one in every top or bottom spot
  return ring && (size !== '1x2' || inset.narrow) ? 'ring' : 'head';
}

/**
 * Whether a Rows box draws a bar between each field's name and its value. The watch only has the room on a Big
 * Wide panel, and not in a narrow spot at the top or bottom of the round watch.
 *
 * @param picture The drawn box.
 * @return True when each field with a gauge gets its bar.
 */
export function rowBars(picture: Pick<Extract<Picture, { kind: 'box' }>, 'size' | 'inset'>): boolean {
  return picture.size === '2x4' && !(picture.inset && picture.inset.narrow);
}

/**
 * How many fields a Rows box lists. A Big panel at the top or bottom of the round watch stacks two, each name over
 * its value, as the watch's draw_corner_rows does, and every other box lists them all.
 *
 * @param picture The drawn box.
 * @param count How many fields the panel reads.
 * @return How many rows it draws.
 */
export function rowCount(picture: Pick<Extract<Picture, { kind: 'box' }>, 'size' | 'inset'>, count: number): number {
  // a box at the top or bottom is the only one with a bar riding the ring
  const corner = picture.size === '2x2' && picture.inset !== undefined && picture.inset.rimBar !== null;

  return corner ? Math.min(count, 2) : count;
}

/**
 * A field's number with its unit taken off the end, which the watch draws large while the unit goes small beside it.
 *
 * @param field The field.
 * @return The number, or the whole reading for one with no unit.
 */
export function bareValue(field: { value: string; unit?: string }): string {
  return field.unit ? field.value.slice(0, field.value.length - field.unit.length).trimEnd() : field.value;
}

/** How wide a field's reading is in em: its number at the size given, and its unit beside it at the caption's 0.7. */
function readingEms(field: { value: string; unit?: string }, size: number): number {
  const unit = field.unit ? 0.7 * (field.unit.length + 0.4) * CHAR_WIDTH : 0;

  return size * bareValue(field).length * CHAR_WIDTH + unit;
}

/**
 * The font size a drawn box's words take, the smaller of a size from its height and one that fits the longest
 * line across, so a short wide box and a narrow tall one both keep every word whole.
 *
 * Each line is sized in em, as the stylesheet sizes it: the value at 1.35 or 2.2 on a tall box, and on a rows box
 * each row's name at 0.8 beside its value at 1. The header label keeps its 0.8 and headerFit cuts it to its strip,
 * and the caption lines under the value keep their 0.7 and are cut rather than fitted. On the round watch the body fits across its own cut. A body the
 * watch puts in a strip, such as one under a header out on the ring, takes its size from that strip alone.
 *
 * @param picture The drawn box.
 * @param width The box's width, in page pixels.
 * @param height The box's height, in page pixels.
 * @return The font size, in page pixels.
 */
export function boxFontSize(picture: Extract<Picture, { kind: 'box' }>, width: number, height: number): number {
  const { view, tall, style, inset } = picture;
  const scale = inset ? width / inset.width : 0;
  const across = Math.max(1, width - BOX_BORDER - (inset ? (inset.left + inset.right) * scale : 0));
  const rows = style === 'rows' && tall && view.fields.length > 1;
  // a body in a strip of the box is sized by the strip alone: the value and the line under it, 2.4em, or
  // 5.6em of the tall box's bigger value
  const strip = inset !== undefined && (inset.ring !== null || inset.top + inset.bottom > 0);
  const body = inset ? Math.max(1, height - (inset.top + inset.bottom + (inset.header ? HEADER_H : 0)) * scale) : height;
  let size = strip ? body / (tall ? 5.6 : 2.4) : height / (tall ? 7 : 3.6);
  const fit = (ems: number, room = across) => {
    if (ems > 0) {
      size = Math.min(size, room / ems);
    }
  };

  // the header keeps its size, as the watch's header font does, and headerFit cuts a long label to its strip
  if (rows) {
    const bars = rowBars(picture);

    for (const field of view.fields) {
      // the rows' 0.3em padding each side and the 0.4em gap between name and value, and a bar's least 1.5em and
      // its own gap where the row has one
      fit(0.8 * field.label.length * CHAR_WIDTH + readingEms(field, 1) + 1 + (bars && field.bar !== null ? 1.9 : 0));
    }

    return size;
  }

  // the body's 0.2em padding each side. the caption lines are left out, since the watch draws them in a fixed
  // small font and cuts a long one with an ellipsis rather than shrinking the panel's words around it
  // a bar beside the value takes its least 1.5em, the 0.5em gap, and that row's wider 0.4em padding each side
  fit(readingEms(view.fields[0], tall ? 2.2 : 1.35) + (barPlace(picture) === 'beside' ? 2.8 : 0.4));

  return size;
}

/**
 * A drawn box's header label, fitted to its strip the way the watch's draw_frame fits one. The header font keeps its
 * size, so a label that would leave less than 12 watch pixels of checker after it takes the whole strip, and one
 * wider than the strip ends in "...".
 *
 * @param picture The drawn box.
 * @param width The box's width, in page pixels.
 * @param font The box's font size from boxFontSize, in page pixels.
 * @return The label's words and whether it takes the whole strip, or null for a box with no straight header.
 */
export function headerFit(picture: Extract<Picture, { kind: 'box' }>, width: number, font: number): { text: string; whole: boolean } | null {
  const { view, inset } = picture;

  if (view.header === null || (inset && inset.ring)) {
    return null;
  }

  const scale = width / (inset ? inset.width : SIZE_PX[picture.size].width);
  const strip = inset && inset.header ? width - BOX_BORDER - (inset.header.left + inset.header.right) * scale : width - BOX_BORDER;
  // the label is 0.8em of the box's font, with 0.3em of its own size either side
  const size = Math.max(0.8 * font, TEXT_LEAST_PX);
  const room = (strip - 0.6 * size) / (CHAR_WIDTH * size);
  const text = view.header;

  if (text.length <= room - (HEADER_HATCH_LEAST * scale) / (CHAR_WIDTH * size)) {
    return { text, whole: false };
  }

  if (text.length <= room) {
    return { text, whole: true };
  }

  return { text: text.slice(0, Math.max(0, Math.floor(room) - 3)).trimEnd() + '...', whole: true };
}

/**
 * The picture for a Plugin panel.
 *
 * @param panel The panel.
 * @param catalogue The phone's readings.
 * @param theme The layout's theme.
 * @param round Whether the watch is round, which leaves a goal's word off its caption lines.
 * @return The picture.
 */
export function pluginPicture(panel: PanelDef, catalogue: PanelCatalogue, theme: PanelTheme, round = false): Picture {
  return {
    kind: 'box',
    view: panelView(panel, catalogue, FAMILY_READING_CHARS),
    colours: boxColours(panel.colours, theme),
    // the theme's own background, which an unbordered box shows where its border would go
    ground: groundOf(theme).toLowerCase(),
    border: panel.border !== false,
    size: panel.size,
    tall: panel.size === '2x2' || panel.size === '2x4',
    style: panel.style,
    round,
  };
}
