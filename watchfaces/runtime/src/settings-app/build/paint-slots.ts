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
 * A plugin readout or a complication brings its own words, which readout.c has no names for. Its label is its
 * first field's name shaped to the desktop's form, whatever header the panel saves, and on VS Code and NetBeans its glyph is the plug icon. Its value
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
 * What one slot shows: a readout, never Default, and the value the page writes for it. A plugin readout carries its
 * label's words and its reading instead, and the painter fits them to the slot as plugin_readout.c does.
 */
export type SlotShow = { readout: number; text: string; plugin?: PluginShow };

/** A plugin readout's words: what its label is made from, and its reading and the reading's unit. */
export interface PluginShow {
  label: string;
  value: string;
  unit: string;
}

/** The words a label takes for a panel with nothing to name it by, which each desktop shapes as it does a header. */
export const PLUGIN_WORDS = 'Plugin';

/** How many letters a code, a word, and a variable keep of a plugin readout's first word, as plugin_text.h has them. */
const CODE_LETTERS = 3;
const WORD_LETTERS = 7;
const VARIABLE_LETTERS = 4;

/** The first word of some words, skipping anything before its first letter and ending at the first that is not a letter or a digit. */
function firstWord(words: string): string {
  const match = /[A-Za-z0-9]+/.exec(words);

  return match ? match[0] : '';
}

/**
 * A plugin readout's label in a desktop's form, as plugin_text.c writes it: the first word's first three letters in
 * capitals for a code, its first seven in lowercase for a word, its first four in lowercase and a colon for a
 * variable, and the words as they are for a title. So Garage Door is GAR, garage, and gara:.
 *
 * @param label The words the label is made from.
 * @param form The desktop's form.
 * @return The label, or empty on a glyph desktop, which draws an icon in its place.
 */
export function pluginLabel(label: string, form: Form): string {
  const word = firstWord(label);

  switch (form) {
    case 'code':
      return word.slice(0, CODE_LETTERS).toUpperCase();
    case 'word':
      return word.slice(0, WORD_LETTERS).toLowerCase();
    case 'variable':
      return word ? word.slice(0, VARIABLE_LETTERS).toLowerCase() + ':' : '';
    case 'title':
      return label;
    default:
      return '';
  }
}

/**
 * Cuts a text from its end until it fits, keeping at least one character, as plugin_text_cut does.
 *
 * @param text The text.
 * @param fits Whether a text fits.
 * @return The text, cut.
 */
export function cutToFit(text: string, fits: (text: string) => boolean): string {
  const chars = [...text];

  while (chars.length > 1 && !fits(chars.join(''))) {
    chars.pop();
  }

  return chars.join('');
}

/**
 * A plugin readout's value with its unit, fitted to the slot as plugin_text_value does. The value keeps its unit
 * while the two fit together, joined straight on for a tight desktop or a one character unit, with a space
 * otherwise. One that does not fit drops the unit, and then loses characters from its end until it fits.
 *
 * @param show The readout's reading and unit.
 * @param tight Whether the desktop keeps its values tight.
 * @param fits Whether a text fits the slot at any of its fonts.
 * @return The text the slot shows.
 */
export function pluginText(show: PluginShow, tight: boolean, fits: (text: string) => boolean): string {
  if (show.unit) {
    const joined = show.value + (tight || [...show.unit].length === 1 ? '' : ' ') + show.unit;

    if (fits(joined)) {
      return joined;
    }
  }

  return cutToFit(show.value, fits);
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

    if (layout.form === 'glyph') {
      const file = show.plugin ? PLUGIN_ICON : glyphPicture(sources.readouts, show.readout);
      const stencil = file ? sources.glyphStencil(file) : null;

      if (stencil) {
        paintGlyph(picture, stencil, label.rect, ink);
      }

      return;
    }

    const font = label.font;
    // a plugin readout's label is cut to its box, as the watch cuts it
    const name =
      show.plugin && font
        ? cutToFit(pluginLabel(show.plugin.label || PLUGIN_WORDS, layout.form), (text) => lineWidth(sources.sheetFor(font), text) <= label.rect.w)
        : sources.readouts[show.readout][layout.form];

    if (name && font) {
      paintText(picture, sources.sheetFor(font), name, label.rect, ink);
    }
  });

  shows.forEach((show, slot) => {
    const zone = layout.slots[slot];
    // the zone measures in a box far wider than any slot, so the width is the text's own
    const fitsTier = (tier: (typeof zone.tiers)[number], text: string) => lineWidth(sources.sheetFor(tier.font), text) <= tier.rect.w - 2;
    const tight = layout.form === 'code' || layout.form === 'word' || layout.form === 'variable';
    const text = show.plugin ? pluginText(show.plugin, tight, (each) => zone.tiers.some((tier) => fitsTier(tier, each))) : show.text;

    if (!text) {
      return;
    }

    const tier = zone.tiers.find((each) => fitsTier(each, text)) ?? zone.tiers[zone.tiers.length - 1];

    paintText(picture, sources.sheetFor(tier.font), text, tier.rect, rgbOf(valueOf(show), 'value'));
  });

  return picture;
}
