/**
 * Paints a built-in panel's mask in the wearer's colours, with no DOM, so the specs run it as the page does.
 *
 * A mask names the formula behind each pixel of a panel's shot: a pick of the panel or of a part inside it, a
 * colour the watch works out from one, or a blend of two. paintMask in the masks tools paints it, the same
 * painter the mask check proves against the real shots. Each colour then goes through pebble-tool's screenshot
 * table, so a painted panel matches the face's plain shots and round strips beside it.
 */

import { BORDER_MARK, SLOT_COUNT, paintMask, type Look, type SlotColours } from '../../../tools/masks/roles.ts';
import { SHOT_COLOURS } from '../../../../paf/plugins/thumbnails/masks/shot-colours.ts';
import { argbOfCss } from '../../../../paf/plugins/settings/app/colour/pebble64';
import { ROUND_WATCH, ringReach } from '../../models/round-grid';
import { groundOf } from '../../models/panel-colours';
import type { PanelCss, PanelTheme } from '../../models/panel-colours';
import { paintIndexed } from '../../../../paf/plugins/settings/app/pictures/indexed';
import type { Indexed } from '../../../../paf/plugins/settings/app/pictures/indexed';

/** What a built-in panel's picture paints with. */
export interface PanelPaint {
  /** The layout's theme, which picks the base colours. */
  theme: PanelTheme;
  /**
   * The panel's five channels, then each part it draws inside it, in the order innerOf lists them. The panel's
   * own background fills the whole picture, parts included, as a part drawn inside a panel sits on it on the
   * watch.
   */
  slots: PanelCss[];
  /** Whether the border shows. */
  border: boolean;
  /**
   * Whether the picture shows the header. Only the square watch has masks shot with the header off, so a
   * round strip always shows it. A square picture follows it on either watch, since both drop the header.
   */
  header: boolean;
}

/**
 * Where a round spot sits on the watch, so what it paints past the ring keeps the theme's background. The watch
 * fills a panel's background only inside the ring, and the round strip's `bg` pixels past it would otherwise take
 * the panel's.
 */
export interface RingClip {
  /** The spot's top left corner on the watch, in its pixels. */
  left: number;
  top: number;
  /** The ring's radius. */
  radius: number;
  /** The theme's background, a 6 bit rgb value. */
  background: number;
}

/** A mask's look in watch colours, each a 6 bit rgb value, with whether the border shows. */
export interface MaskLook extends Look {
  border: boolean;
  /** The theme's background, which a pixel the border draws shows with the border off. */
  ground: number;
  /** For a round spot, the ring it is cut to. */
  ring?: RingClip;
}

/**
 * Whether a pixel of a round spot is inside the ring, from the left curve pixel the watch's outline draws through
 * the right one.
 *
 * @param ring The spot's place on the watch and the ring.
 * @param x The pixel's column in the spot.
 * @param y Its line.
 * @return True inside the ring.
 */
export function insideRing(ring: Pick<RingClip, 'left' | 'top' | 'radius'>, x: number, y: number): boolean {
  const reach = ringReach(ring.radius, ring.top + y);
  const across = ring.left + x - ROUND_WATCH / 2;

  return across >= -reach && across < reach;
}

/**
 * A panel's paint as the look a mask paints in. A slot the panel has no part for takes the panel's colours,
 * since no pixel of its mask names it. The background is the panel's own, so every `bg` pixel and every blend
 * toward the background takes it, as the watch works those out from what is under the panel.
 *
 * @param paint The theme, each slot's colours, and the border.
 * @return The look.
 */
export function maskLook(paint: PanelPaint): MaskLook {
  // a mask paints in 6 bit colours, the argb byte with its two alpha bits dropped
  const sixBit = (css: string) => argbOfCss(css) & 63;
  const slot = (colours: PanelCss): SlotColours => ({ accent: sixBit(colours.accent), value: sixBit(colours.value), icon: sixBit(colours.icon), sub: sixBit(colours.subtitle) });

  return {
    background: sixBit(paint.slots[0].background),
    slots: Array.from({ length: SLOT_COUNT }, (_unused, index) => slot(paint.slots[index] || paint.slots[0])),
    border: paint.border,
    ground: sixBit(groundOf(paint.theme)),
  };
}

/**
 * Paints a mask as RGBA pixels, as a screenshot shows each colour.
 *
 * @param mask The mask's pixels.
 * @param formulas The formula each index stands for.
 * @param look The colours to paint in and whether the border shows. With it off a pixel the border draws
 *   paints the theme's background, since the watch keeps the panel's own background inside the border's line.
 *   A round spot's pixels past the ring paint the theme's background.
 * @return The pixels, four bytes each, or null when a pixel's index is past the table, which a canvas that
 *   hands back pixels other than the file's own would give.
 */
export function paintPanel(mask: Indexed, formulas: string[], look: MaskLook): Uint8ClampedArray<ArrayBuffer> | null {
  // the masks tools paint a mask by its table, so painting one pixel of each index gives the table in watch colours
  const table = paintMask({ width: formulas.length, height: 1, indices: Uint8Array.from(formulas, (_formula, index) => index), formulas }, look, look.border).rgb;

  // the mask machinery paints a border pixel the panel's background with the border off. the watch leaves the
  // face's ground there, so a coloured background does not draw a border of its own colour
  if (!look.border) {
    formulas.forEach((formula, index) => {
      if (formula.endsWith(BORDER_MARK)) {
        table[index] = look.ground;
      }
    });
  }

  const ring = look.ring;
  const past = ring ? SHOT_COLOURS[ring.background] : 0;

  return paintIndexed(
    mask,
    Array.from(table, (painting) => SHOT_COLOURS[painting]),
    ring ? (x, y) => (insideRing(ring, x, y) ? undefined : past) : undefined
  );
}
