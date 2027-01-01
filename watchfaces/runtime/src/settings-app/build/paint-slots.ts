/**
 * Paints the four slots onto a look's picture the way the watch draws them, so the Build page's watch shows
 * each slot's label and value in the watch's own pixels.
 *
 * The look's picture is its empty screen, every slot blank. A slot then goes on in the watch's own order: the
 * label first, as the overlays draw it, then the value, as its text layer draws it. On VS Code and NetBeans the
 * label is a 12 px glyph, the readout's icon from resources/icons, which the watch tints to the readout's value
 * colour. It draws every opaque pixel of the icon in that colour and leaves the rest showing what is under it,
 * so the page does the same. Every other label, and every value, is text the glyph sheets set. A value takes
 * the first of its slot's fonts it fits with 2 px to spare, measured as the watch's zone does, and the last
 * when none fits. Nothing here touches node, so the page paints with it and the specs check it against the
 * watch's own screens.
 *
 * A plugin readout or a complication brings its own words, which readout.c has no names for. Its label is the
 * panel's header shaped to the desktop's form, and on VS Code and NetBeans its glyph is the plug icon. Its value
 * takes the look's colour for the plugin kind.
 */
import { layoutLine, lineWidth, type TextBox } from '../glyphs/layout.ts';
import { paintTextIndexed } from '../glyphs/paint.ts';
import type { GlyphSheet } from '../glyphs/sheet.ts';
import { rgbFromHex } from '../../../paf/plugins/thumbnails/masks/colours.ts';
import type { Picture } from '../../../paf/plugins/thumbnails/masks/scheme.ts';
import type { Colour, DesktopColours } from '../data/desktop-colours.g.ts';
import type { DesktopSlots, Form, ReadoutInfo, Rect } from '../data/slots.g.ts';

/** The Conditions readout, whose glyph follows the weather. */
const READOUT_CONDITIONS = 1;

/** The icon the Conditions glyph shows for the page's sample weather, partly cloudy. */
const CONDITIONS_ICON = 'weather-now-partly-cloudy.png';

/** An icon's shape: which of its pixels the watch draws, 1 for an opaque pixel and 0 for a see-through one. */
export interface Stencil {
  width: number;
  height: number;
  lit: Uint8Array;
}

/** What the painter reads about the face: the settings data, the fonts, and the glyph icons. */
export interface SlotSources {
  /** Each look's colours, by desktop then look. */
  colours: DesktopColours[][];
  /** Each desktop's slots. */
  slots: DesktopSlots[];
  /** Each readout's names, kind, and glyph, by ReadoutId. */
  readouts: ReadoutInfo[];
  /**
   * The glyph sheet for a font a slot names.
   *
   * @param font The font's key, such as `FONT_VT_20`.
   * @return Its sheet.
   */
  sheetFor(font: string): GlyphSheet;
  /**
   * The shape of a glyph's icon.
   *
   * @param picture Its file name, as glyphPicture names it.
   * @return The stencil, or null for an icon that has not loaded.
   */
  glyphStencil(picture: string): Stencil | null;
}

/** The kind a plugin readout's value is drawn in, READOUT_KIND_PLUGIN in readout.h. */
export const PLUGIN_KIND = 3;

/** READOUT_KIND_OTHER, whose colour every look gives the plugin kind to begin with. */
const OTHER_KIND = 2;

/** The icon a plugin readout's glyph is drawn from, as settingsPage.assets serves it. */
export const PLUGIN_ICON = 'readout-plug.png';

/**
 * What one slot shows: a readout, never Default, and the value the page writes for it. A plugin readout also
 * carries its label's words, the panel's header, or null for a panel with its header off.
 */
export type SlotShow = { readout: number; text: string; plugin?: { label: string | null } };

/** How many letters a code or a variable keeps of a plugin readout's label. */
const CODE_LETTERS = 3;
const VARIABLE_LETTERS = 4;

/**
 * A plugin readout's label in a desktop's form: three capitals for a code, the words as they are for a title, the
 * words in lowercase for a word, and four lowercase letters and a colon for a variable. Spaces never count toward
 * the letters, so GARAGE DOOR is GAR and garag: rather than GA and gara.
 *
 * @param label The panel's header words.
 * @param form The desktop's form.
 * @return The label, or empty on a glyph desktop, which draws an icon in its place.
 */
export function pluginLabel(label: string, form: Form): string {
  const letters = label.replace(/\s+/g, '');

  switch (form) {
    case 'code':
      return letters.slice(0, CODE_LETTERS).toUpperCase();
    case 'title':
      return label;
    case 'word':
      return label.toLowerCase();
    case 'variable':
      return letters.slice(0, VARIABLE_LETTERS).toLowerCase() + ':';
    default:
      return '';
  }
}

/**
 * The icon a readout's glyph is drawn from, as resources/icons names it.
 *
 * @param readouts Each readout's names, kind, and glyph.
 * @param readout The ReadoutId.
 * @return The file name, such as `readout-temp.png` for `ICON_READOUT_TEMP`, or null for a readout with no glyph.
 */
export function glyphPicture(readouts: ReadoutInfo[], readout: number): string | null {
  if (readout === READOUT_CONDITIONS) {
    return CONDITIONS_ICON;
  }

  const glyph = readouts[readout]?.glyph;

  return glyph ? `${glyph.replace(/^ICON_/, '').toLowerCase().replace(/_/g, '-')}.png` : null;
}

/** A settings data colour as the 6 bit value the painter writes, refusing a colour the look leaves clear. */
function rgbOf(colour: Colour, what: string): number {
  if (colour === null) {
    throw new Error(`the look has no ${what} colour`);
  }

  return rgbFromHex('#' + colour.toString(16).padStart(6, '0'));
}

/** A settings data box as the box the glyph layout takes. */
function textBox(rect: Rect): TextBox {
  return { x: rect.x, y: rect.y, width: rect.w, height: rect.h };
}

/** Paints a glyph's opaque pixels into its box in the value colour, over what is already there. */
function paintGlyph(picture: Picture, stencil: Stencil, box: Rect, value: number): void {
  for (let y = 0; y < Math.min(box.h, stencil.height); y++) {
    for (let x = 0; x < Math.min(box.w, stencil.width); x++) {
      if (stencil.lit[y * stencil.width + x]) {
        picture.rgb[(box.y + y) * picture.width + box.x + x] = value;
      }
    }
  }
}

/** Paints one line of text into the picture, laid out and clipped to its box. */
function paintText(picture: Picture, sheet: GlyphSheet, text: string, box: Rect, colour: number): void {
  paintTextIndexed({ width: picture.width, height: picture.height, indices: picture.rgb }, sheet, layoutLine(sheet, text, textBox(box)), colour, textBox(box));
}

/**
 * Paints a look's four slots onto its empty screen.
 *
 * @param screen The look's empty screen, as 6 bit rgb a pixel.
 * @param desktop The DesktopId.
 * @param look The VS Code theme on VS Code, the Desktop Theme on the rest.
 * @param shows What each slot shows, in slot order. An empty slot shows nothing.
 * @param sources The settings data, the fonts, and the glyph icons.
 * @return A new picture with the slots drawn.
 */
export function paintSlots(screen: Picture, desktop: number, look: number, shows: SlotShow[], sources: SlotSources): Picture {
  const picture: Picture = { width: screen.width, height: screen.height, rgb: Uint8Array.from(screen.rgb) };
  const colours = sources.colours[desktop][look];
  const layout = sources.slots[desktop];

  // a look table with no colour for the plugin kind gives it the other kind's, which is where every look starts it
  const valueOf = (show: SlotShow) => (show.plugin ? (colours.values[PLUGIN_KIND] ?? colours.values[OTHER_KIND]) : colours.values[sources.readouts[show.readout].kind]);

  // every label goes on before any value, since the overlays draw under the text layers
  shows.forEach((show, slot) => {
    const label = layout.slots[slot].label;
    const ink = label.ink === 'value' ? rgbOf(valueOf(show), 'value') : rgbOf(colours.label, 'label');

    // a plugin readout with its header off draws no label, so no glyph either
    if (show.plugin && show.plugin.label === null) {
      return;
    }

    if (layout.form === 'glyph') {
      const file = show.plugin ? PLUGIN_ICON : glyphPicture(sources.readouts, show.readout);
      const stencil = file ? sources.glyphStencil(file) : null;

      if (stencil) {
        paintGlyph(picture, stencil, label.rect, ink);
      }

      return;
    }

    const name = show.plugin ? pluginLabel(show.plugin.label as string, layout.form) : sources.readouts[show.readout][layout.form];

    if (name && label.font) {
      paintText(picture, sources.sheetFor(label.font), name, label.rect, ink);
    }
  });

  shows.forEach((show, slot) => {
    const zone = layout.slots[slot];

    if (!show.text) {
      return;
    }

    // the zone measures in a box far wider than any slot, so the width is the text's own
    const fits = (tier: (typeof zone.tiers)[number]) => lineWidth(sources.sheetFor(tier.font), show.text) <= tier.rect.w - 2;
    const tier = zone.tiers.find(fits) ?? zone.tiers[zone.tiers.length - 1];

    paintText(picture, sources.sheetFor(tier.font), show.text, tier.rect, rgbOf(valueOf(show), 'value'));
  });

  return picture;
}
