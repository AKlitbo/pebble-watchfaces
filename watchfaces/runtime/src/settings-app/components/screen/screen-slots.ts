/**
 * What each of a look's four slots draws over its empty screen on the Build page: a label in its box, or the
 * readout's 12 px icon on VS Code and NetBeans, and the value in the first of its slot's sizes that fits.
 *
 * The page sets them as plain text in the watch's own fonts, so a slot is close to the wrist rather than pixel
 * for pixel. The words are worked out here, and the browser clips a value that runs out of room and drops a
 * unit with no room left beside it. Nothing here touches the page, so the specs run it with no DOM.
 *
 * A plugin readout or a complication brings its own words, which readout.c has no names for. Its label is its
 * first field's name shaped to the desktop's form, and on VS Code and NetBeans its icon is the plug. Its value
 * takes the look's colour for the plugin kind.
 */

import { DESKTOP_COLOURS } from '../../data/desktop-colours.g';
import type { Colour } from '../../data/desktop-colours.g';
import { desktopSlots, lookPlace } from '../../models/look-place';
import { READOUTS } from '../../data/slots.g';
import type { Form, Rect, Tier } from '../../data/slots.g';
import type { RuntimeLook } from '../../models/runtime-look';
import { isPluginPick } from '../../services/plugins';
import { PLUGIN_WORDS, pluginShow } from './plugin-shows';
import type { PluginWords } from './plugin-shows';
import { READOUT_NOTHING } from '../../models/readouts';
import { sampleText } from './samples';

/** The kind a plugin readout's value is drawn in, READOUT_KIND_PLUGIN in readout.h. */
export const PLUGIN_KIND = 3;

/** READOUT_KIND_OTHER, whose colour every look gives the plugin kind to begin with. */
const OTHER_KIND = 2;

/** The icon a plugin readout's glyph is drawn from, as settingsPage.assets serves it. */
export const PLUGIN_ICON = 'readout-plug.png';

/** The Conditions readout, whose glyph follows the weather. */
const READOUT_CONDITIONS = 1;

/** The icon the Conditions glyph shows for the page's sample weather, partly cloudy. */
const CONDITIONS_ICON = 'weather-now-partly-cloudy.png';

/** A plugin readout's words: what its label is made from, and its reading and the reading's unit. */
export interface PluginShow {
  label: string;
  value: string;
  unit: string;
  /** Whether the label is the wearer's own Custom text, which a word desktop does not cut to a count. */
  own?: boolean;
}

/**
 * What one slot shows: a readout, never Default, and the value the page writes for it. A plugin readout carries
 * its label's words and its reading instead.
 */
export type SlotShow = { readout: number; text: string; plugin?: PluginShow };

/**
 * How the page sets one of the watch's fonts: the web font and its size and weight, how far down its box the
 * line starts so the capitals sit where the watch puts them, the room between letters that gives the watch's
 * own advance, and the rows its letters and digits ink, from the top of the box. A monospaced font carries its
 * advance, which picks a value's size. Gothic is the firmware's own, so the page draws Renaissance, a pixel remake
 * of it with the same line positions, at its own size.
 */
export interface SlotFont {
  family: string;
  size: number;
  weight: number;
  top: number;
  spacing: number;
  advance: number | null;
  ink: [number, number];
}

/** Every font a slot is set in, by its name in slots.g.ts. */
export const SLOT_FONTS: Record<string, SlotFont> = {
  FONT_VT_20: { family: "'VT323'", size: 20, weight: 400, top: 3, spacing: 0, advance: 8, ink: [7, 23] },
  FONT_STM_14: { family: "'Runtime Mono'", size: 14, weight: 400, top: 3, spacing: 0.44, advance: 8, ink: [3, 16] },
  FONT_STM_12: { family: "'Runtime Mono'", size: 12, weight: 400, top: 1, spacing: -0.48, advance: 6, ink: [2, 14] },
  GOTHIC_14: { family: "'Renaissance 14'", size: 14, weight: 400, top: 0, spacing: 0, advance: null, ink: [5, 16] },
  GOTHIC_18_BOLD: { family: "'Renaissance 18'", size: 18, weight: 700, top: 0, spacing: 0, advance: null, ink: [7, 21] },
};

/** A colour as 0xRRGGBB, as the settings data gives it. */
export type Rgb = number;

/**
 * A slot's label: a name in a font, with the colon a variable keeps however short its box, or an icon tinted to the
 * value's colour. The box is where the label clips.
 */
export type SlotLabelDraw = { rect: Rect; colour: Rgb; text: string; tail: string; font: string } | { rect: Rect; colour: Rgb; icon: string };

/** A slot's value in the size it takes, with the unit apart so the page can drop it when it has no room. */
export interface SlotValueDraw {
  /** The box the value clips at. */
  rect: Rect;
  colour: Rgb;
  font: string;
  text: string;
  /** The unit with the space before it, if any, or empty. */
  unit: string;
}

/** What one slot draws, either part left out when the look has no colour for it or there is nothing to write. */
export interface SlotDraw {
  label: SlotLabelDraw | null;
  value: SlotValueDraw | null;
}

/**
 * A plugin readout's label in a desktop's form, as plugin_text.c writes it: the first word's first three letters in
 * capitals for a code, its first seven in lowercase for a word, its first four in lowercase and a colon for a
 * variable, and the words with an ASCII first letter raised for a title. So Garage Door is GAR, garage, and gara:, and
 * temperature is Temperature. A Custom label is the wearer's whole text in lowercase on a word desktop and with its
 * colon on a variable one, so Back Door is back door and back door:, and keeps the wearer's case for a title.
 *
 * @param label The words the label is made from.
 * @param form The desktop's form.
 * @param own Whether the words are a Custom label.
 * @return The label, or empty on a glyph desktop, which draws an icon in its place.
 */
export function pluginLabel(label: string, form: Form, own: boolean = false): string {
  const match = /[A-Za-z0-9]+/.exec(label);
  const word = match ? match[0] : '';
  // only ASCII letters change case, as plugin_text.c's in_case writes them
  const lower = (words: string) => words.replace(/[A-Z]/g, (letter) => letter.toLowerCase());

  switch (form) {
    case 'code':
      return word.slice(0, 3).toUpperCase();
    case 'word':
      return own ? lower(label) : lower(word.slice(0, 7));
    case 'variable':
      if (own) {
        return lower(label) + ':';
      }

      return word ? lower(word.slice(0, 4)) + ':' : '';
    case 'title':
      // a Custom label keeps the wearer's case
      return !own && /^[a-z]/.test(label) ? label[0].toUpperCase() + label.slice(1) : label;
    default:
      return '';
  }
}

/**
 * The icon a readout's glyph is drawn from, as resources/icons names it.
 *
 * @param readout The ReadoutId.
 * @return The file name, such as `readout-temp.png` for `ICON_READOUT_TEMP`, or null for a readout with no glyph.
 */
export function glyphPicture(readout: number): string | null {
  if (readout === READOUT_CONDITIONS) {
    return CONDITIONS_ICON;
  }

  const glyph = READOUTS[readout]?.glyph;

  return glyph ? `${glyph.replace(/^ICON_/, '').toLowerCase().replace(/_/g, '-')}.png` : null;
}

/**
 * Each glyph icon the page can ask for, by the name settingsPage.assets serves it under, the icon's own file
 * name such as `readout-temp.png`, the plug a plugin readout draws among them.
 */
export const GLYPH_ICONS: readonly string[] = [...new Set([...READOUTS.map((_, readout) => glyphPicture(readout)).filter((file) => file !== null), PLUGIN_ICON])];

/**
 * What each slot shows, with the page's sample reading for each of Runtime's own readouts and the phone's last
 * reading for a plugin readout.
 *
 * @param desktop The look's desktop.
 * @param shown The readout each slot shows, in slot order, Default already worked out.
 * @param words The library and the phone's readings, for a slot holding a plugin readout.
 * @return The four slots.
 */
export function slotShows(desktop: number, shown: readonly number[], words: PluginWords): SlotShow[] {
  const form = desktopSlots(desktop).form;

  return shown.map((readout) => {
    if (isPluginPick(readout)) {
      return pluginShow(readout, words);
    }

    return { readout, text: readout === READOUT_NOTHING ? '' : sampleText(readout, form) };
  });
}

/**
 * The size a value takes: the first whose box holds it with its unit, then the first that holds it alone, then
 * the smallest. A text fits when its letters at the font's advance leave 2 px of the box, as zone.c measures,
 * and a font with no fixed advance is taken as fitting.
 */
function tierFor(tiers: Tier[], value: string, unit: string): Tier {
  const fits = (tier: Tier, text: string) => {
    const advance = SLOT_FONTS[tier.font]?.advance;

    return !advance || [...text].length * advance <= tier.rect.w - 2;
  };

  return tiers.find((tier) => fits(tier, value + unit)) ?? tiers.find((tier) => fits(tier, value)) ?? tiers[tiers.length - 1];
}

/**
 * A box cut down to a whole number of letters for a monospaced font, so a clipped word ends on a letter rather
 * than partway through one. The room given is what the text may use, such as the box less the 2 px zone.c keeps.
 */
function wholeLetters(rect: Rect, font: string, room: number): Rect {
  const advance = SLOT_FONTS[font]?.advance;

  return advance ? { ...rect, w: Math.max(0, Math.floor(room / advance) * advance) } : rect;
}

/**
 * What one slot draws in a look.
 *
 * @param look The look.
 * @param slot The slot, 0 to 3.
 * @param show What the slot shows.
 * @return The label and the value.
 */
export function slotDraw(look: Pick<RuntimeLook, 'desktop' | 'theme' | 'desktopTheme'>, slot: number, show: SlotShow): SlotDraw {
  const place = lookPlace(look);
  const layout = desktopSlots(place.desktop);
  const zone = layout.slots[slot];
  const colours = DESKTOP_COLOURS[place.desktop][place.look];
  // a look table with no colour for the plugin kind gives it the other kind's, which is where every look starts it
  const valueColour: Colour = show.plugin ? (colours.values[PLUGIN_KIND] ?? colours.values[OTHER_KIND]) : (colours.values[READOUTS[show.readout]?.kind] ?? null);
  const labelColour = zone.label.ink === 'value' ? valueColour : colours.label;
  let label: SlotLabelDraw | null = null;

  if (labelColour !== null && show.readout !== READOUT_NOTHING) {
    if (layout.form === 'glyph') {
      const icon = show.plugin ? PLUGIN_ICON : glyphPicture(show.readout);

      label = icon ? { rect: zone.label.rect, colour: labelColour, icon } : null;
    } else if (zone.label.font) {
      const own = show.plugin?.own === true;
      const text = show.plugin ? pluginLabel(show.plugin.label || PLUGIN_WORDS, layout.form, own) : (READOUTS[show.readout]?.[layout.form] ?? '');
      const tail = layout.form === 'variable' && text.endsWith(':') ? ':' : '';
      // a Custom label leaves a space's room before the value, which a name cut to its count never needs
      const gap = own && layout.form !== 'title' ? (SLOT_FONTS[zone.label.font]?.advance ?? 0) : 0;

      label = text ? { rect: wholeLetters(zone.label.rect, zone.label.font, zone.label.rect.w - gap), colour: labelColour, text: text.slice(0, text.length - tail.length), tail, font: zone.label.font } : null;
    }
  }

  // the desktops whose readouts sit in a tight column join a unit straight on, as does a one character unit
  const tight = layout.form === 'code' || layout.form === 'word' || layout.form === 'variable';
  const plugin = show.plugin;
  const text = plugin ? plugin.value : show.text;
  const unit = plugin && plugin.unit ? (tight || [...plugin.unit].length === 1 ? '' : ' ') + plugin.unit : '';

  if (!text || valueColour === null) {
    return { label, value: null };
  }

  const tier = tierFor(zone.tiers, text, unit);

  return { label, value: { rect: wholeLetters(tier.rect, tier.font, tier.rect.w - 2), colour: valueColour, font: tier.font, text, unit } };
}

/**
 * The box a slot draws in, its name or glyph and every size its value can take together.
 *
 * @param desktop The desktop.
 * @param slot The slot, 0 to 3.
 * @return The box, in watch pixels.
 */
export function slotBox(desktop: number, slot: number): Rect {
  const zone = desktopSlots(desktop).slots[slot];
  const rects = [zone.label.rect, ...zone.tiers.map((tier) => tier.rect)];
  const x = Math.min(...rects.map((rect) => rect.x));
  const y = Math.min(...rects.map((rect) => rect.y));
  const right = Math.max(...rects.map((rect) => rect.x + rect.w));
  const bottom = Math.max(...rects.map((rect) => rect.y + rect.h));

  return { x, y, w: right - x, h: bottom - y };
}

/**
 * The box a readout tile shows: the slot's box cut down to the rows its fonts ink, with the 12 px glyph on the
 * desktops that draw one. A slot's boxes run taller than its words, and the rows above and below them hold the
 * desktop's own chrome, such as a header or the line over the slots, which on a tile reads as part of the readout.
 *
 * @param desktop The desktop.
 * @param slot The slot, 0 to 3.
 * @return The box, in watch pixels.
 */
export function tileBox(desktop: number, slot: number): Rect {
  const zone = desktopSlots(desktop).slots[slot];
  const parts = [{ rect: zone.label.rect, font: zone.label.font }, ...zone.tiers];
  const bands = parts.map(({ rect, font }) => {
    const ink = font ? SLOT_FONTS[font]?.ink : undefined;

    return ink ? { top: rect.y + ink[0], bottom: rect.y + ink[1] } : { top: rect.y, bottom: rect.y + rect.h };
  });
  const whole = slotBox(desktop, slot);
  const top = Math.max(whole.y, Math.min(...bands.map((band) => band.top)));
  const bottom = Math.min(whole.y + whole.h, Math.max(...bands.map((band) => band.bottom)));

  return { x: whole.x, y: top, w: whole.w, h: bottom - top };
}
