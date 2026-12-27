/**
 * Paints a built-in panel's mask in the wearer's colours, with no DOM, so the specs run it as the page does.
 *
 * A mask names the formula behind each pixel of a panel's shot: a pick of the panel or of a part inside it, a
 * colour the watch works out from one, or a blend of two. paintMask in the masks tools paints it, the same
 * painter the mask check proves against the real shots. Each colour then goes through pebble-tool's screenshot
 * table, so a painted panel matches the face's plain shots and round strips beside it.
 */

import { SLOT_COUNT, baseLook, paintMask, type Look, type SlotColours } from '../../../tools/masks/roles.ts';
import { SHOT_COLOURS } from '../../../tools/masks/shot-colours.ts';
import { argbOfCss } from '../../theme/palette';
import type { PanelCss } from '../../model/colours';

/** What a built-in panel's picture paints with. */
export interface PanelPaint {
  /** The layout's theme, which picks the background. */
  theme: number;
  /** The panel's four channels, then each part it draws inside it, in the order innerOf lists them. */
  slots: PanelCss[];
  /** Whether the border shows. */
  border: boolean;
  /**
   * Whether the picture shows the header. Only the square watch has masks shot with the header off, so a
   * round strip always shows it. A square picture follows it on either watch, since both drop the header.
   */
  header: boolean;
}

/** A mask's look in watch colours, each a 6 bit rgb value, with whether the border shows. */
export interface MaskLook extends Look {
  border: boolean;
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
 * since no pixel of its mask names it.
 *
 * @param paint The theme, each slot's colours, and the border.
 * @return The look.
 */
export function maskLook(paint: PanelPaint): MaskLook {
  // a mask paints in 6 bit colours, the argb byte with its two alpha bits dropped
  const sixBit = (css: string) => argbOfCss(css) & 63;
  const slot = (colours: PanelCss): SlotColours => ({ accent: sixBit(colours.accent), value: sixBit(colours.value), icon: sixBit(colours.icon), sub: sixBit(colours.subtitle) });

  return {
    background: baseLook(paint.theme).background,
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
 *   paints the background.
 * @return The pixels, four bytes each, or null when a pixel's index is past the table, which a canvas that
 *   hands back pixels other than the file's own would give.
 */
export function paintPanel(mask: MaskPixels, formulas: string[], look: MaskLook): Uint8ClampedArray<ArrayBuffer> | null {
  if (mask.indices.some((index) => index >= formulas.length)) {
    return null;
  }

  const painted = paintMask({ ...mask, formulas }, look, look.border);
  const rgba = new Uint8ClampedArray(painted.rgb.length * 4);

  painted.rgb.forEach((colour, pixel) => {
    const shot = SHOT_COLOURS[colour];

    rgba[pixel * 4] = shot >> 16;
    rgba[pixel * 4 + 1] = (shot >> 8) & 255;
    rgba[pixel * 4 + 2] = shot & 255;
    rgba[pixel * 4 + 3] = 255;
  });

  return rgba;
}
