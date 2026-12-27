/**
 * Paints a built-in panel's mask in the wearer's colours, with no DOM, so the specs run it as the page does.
 *
 * A mask names the formula behind each pixel of a panel's shot: a pick of the panel or of a part inside it, a
 * colour the watch works out from one, or a blend of two. paintMask in the masks tools paints it, the same
 * painter the mask check proves against the real shots. Each colour then goes through pebble-tool's screenshot
 * table, so a painted panel matches the face's plain shots and round strips beside it.
 */

import { SLOT_COUNT, paintMask, type Look, type SlotColours } from '../../../tools/masks/roles.ts';
import { SHOT_COLOURS } from '../../../tools/masks/shot-colours.ts';
import { argbOfCss } from '../../theme/palette';
import { ROUND_WATCH, ringReach } from '../../layout/round';
import type { PanelCss } from '../../model/colours';

/** What a built-in panel's picture paints with. */
export interface PanelPaint {
  /** The layout's theme, which picks the base colours. */
  theme: number;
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

/** A mask's pixels as the page reads them back, each one the index of its formula in the file's table. */
export interface MaskPixels {
  width: number;
  height: number;
  indices: Uint8Array;
}

/** A box inside a mask, in its pixels, such as the spot a round strip shows a panel in. */
export interface MaskArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The part of a mask inside a box, so a round spot paints only its own piece of the strip rather than every
 * spot the panel can sit in.
 *
 * A box that runs past the bottom of the mask stops at its last line, and the caller leaves the rest of the box
 * empty. A strip shot shorter than the spots it serves then shows what it holds, as its plain shot would,
 * rather than the panel's name.
 *
 * @param mask The mask's pixels.
 * @param area The box, in the mask's pixels.
 * @return The box's pixels down to the mask's last line, or null when the box starts below the mask or does not
 *   fit across it, which a strip shot for another layout gives.
 */
export function cropMask(mask: MaskPixels, area: MaskArea): MaskPixels | null {
  if (area.x < 0 || area.y < 0 || area.width <= 0 || area.height <= 0 || area.x + area.width > mask.width || area.y >= mask.height) {
    return null;
  }

  const height = Math.min(area.height, mask.height - area.y);
  const indices = new Uint8Array(area.width * height);

  for (let line = 0; line < height; line++) {
    const start = (area.y + line) * mask.width + area.x;

    indices.set(mask.indices.subarray(start, start + area.width), line * area.width);
  }

  return { width: area.width, height, indices };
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
  };
}

/**
 * Paints a mask as RGBA pixels, as a screenshot shows each colour.
 *
 * @param mask The mask's pixels.
 * @param formulas The formula each index stands for.
 * @param look The colours to paint in and whether the border shows. With it off a pixel the border draws
 *   paints the background. A round spot's pixels past the ring paint the theme's background.
 * @return The pixels, four bytes each, or null when a pixel's index is past the table, which a canvas that
 *   hands back pixels other than the file's own would give.
 */
export function paintPanel(mask: MaskPixels, formulas: string[], look: MaskLook): Uint8ClampedArray<ArrayBuffer> | null {
  if (mask.indices.some((index) => index >= formulas.length)) {
    return null;
  }

  const painted = paintMask({ ...mask, formulas }, look, look.border);
  const rgba = new Uint8ClampedArray(painted.rgb.length * 4);
  const ring = look.ring;

  painted.rgb.forEach((painting, pixel) => {
    const past = ring !== undefined && !insideRing(ring, pixel % mask.width, Math.floor(pixel / mask.width));
    const shot = SHOT_COLOURS[past && ring ? ring.background : painting];

    rgba[pixel * 4] = shot >> 16;
    rgba[pixel * 4 + 1] = (shot >> 8) & 255;
    rgba[pixel * 4 + 2] = shot & 255;
    rgba[pixel * 4 + 3] = 255;
  });

  return rgba;
}
