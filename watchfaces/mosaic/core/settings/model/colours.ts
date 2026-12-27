/**
 * The Pebble 64 colours, from the palette in theme/palette.ts, the colour forms the settings rows and the
 * appearance string save, and the colours a panel paints with, worked out the way the watch does. The themes'
 * numbers and their base colours come from the masks tools' roles.ts, which paints the panel pictures with them.
 */

import { PEBBLE_COLORS_CSV, argbToCss, buildPalette } from '../theme/palette';
import { THEME_VIBRANT, baseLook } from '../../tools/masks/roles.ts';
import type { ChannelKey, ColorRecord, PaletteEntry } from '../types';
import type { SettingsData } from '../data';
import type { Doc } from '../store/doc';
import { colourGroupOf, innerOf, moduleOf } from './catalogue';

/** The 64 colours, in the order the picker lays them out. */
export const PALETTE: PaletteEntry[] = buildPalette(PEBBLE_COLORS_CSV);

export { THEME_COUNT, THEME_CUSTOM, THEME_MONO, THEME_MONO_INVERSE, THEME_VIBRANT } from '../../tools/masks/roles.ts';

/**
 * A colour's css hex by its palette name.
 *
 * @param name The palette name, such as `Malachite`.
 * @return The css hex, or null for a name the palette lacks.
 */
export function cssByName(name: string | undefined): string | null {
  const entry = name ? PALETTE.find((each) => each.name === name) : undefined;

  return entry ? entry.css : null;
}

/**
 * A colour's palette entry by its css hex, any case.
 *
 * @param css The css hex.
 * @return The entry, or undefined for a colour outside the Pebble 64.
 */
export function entryByCss(css: string): PaletteEntry | undefined {
  const wanted = css.toLowerCase();

  return PALETTE.find((each) => each.css.toLowerCase() === wanted);
}

/**
 * A channel's byte as css in capitals, the form the swatches and the picker compare.
 *
 * @param byte The byte, or null or undefined for a channel left unset.
 * @return The css hex in capitals, or null for an unset channel.
 */
export function byteCss(byte: number | null | undefined): string | null {
  return byte === null || byte === undefined ? null : argbToCss(byte);
}

/**
 * The colour Clay's colour row saves, a 24 bit number such as 0xFF0000, as css.
 *
 * @param value The saved number, or its text.
 * @return The css hex.
 */
export function cssOfInt(value: unknown): string {
  const number = typeof value === 'number' ? value : parseInt(String(value), 10);

  return '#' + (isNaN(number) ? 0 : number).toString(16).padStart(6, '0').slice(-6);
}

/**
 * A css hex as the number Clay's colour row saves.
 *
 * @param css The css hex.
 * @return The number.
 */
export function intOfCss(css: string): number {
  return parseInt(css.replace('#', ''), 16);
}

/** A panel's five channels as css, each the colour the watch paints it, the background its box's fill. */
export type PanelCss = Record<ChannelKey, string>;

/** Each channel's byte laid over the colours under it, a null channel keeping what is there. */
function layOver(under: PanelCss, record: ColorRecord | undefined): PanelCss {
  if (!record) {
    return under;
  }

  const lay = (channel: ChannelKey) => byteCss(record[channel]) || under[channel];

  return { accent: lay('accent'), value: lay('value'), icon: lay('icon'), subtitle: lay('subtitle'), background: lay('background') };
}

/**
 * The colours a panel takes from its theme alone: the theme's base, then the Vibrant table under Vibrant, which
 * the watch keeps by colour group. The old Custom theme draws as Mono Dark.
 */
function themeColours(data: SettingsData, theme: number, module: number): PanelCss {
  const look = baseLook(theme);
  const slot = look.slots[0];
  const base: PanelCss = { accent: argbToCss(slot.accent), value: argbToCss(slot.value), icon: argbToCss(slot.icon), subtitle: argbToCss(slot.sub), background: argbToCss(look.background) };
  const own = moduleOf(data, colourGroupOf(data, module));
  const vibrant = theme === THEME_VIBRANT && own ? cssByName(own.vibrant) : null;

  if (!own || !vibrant) {
    return base;
  }

  // the Vibrant table colours the accent, value, and icon, each the accent unless the panel names its own,
  // and leaves the sub line and the background on the base
  const value = cssByName(own.vibrantValue) || vibrant;
  const icon = cssByName(own.vibrantIcon) || vibrant;

  return { ...base, accent: vibrant.toUpperCase(), value: value.toUpperCase(), icon: icon.toUpperCase() };
}

/**
 * The colours a panel paints with: its theme's, with the Vibrant table by its colour group under Vibrant, then
 * its own Look colours. A Look sub left unset follows the Look accent, as the watch reads it.
 *
 * @param data The face's data.
 * @param doc The Doc, for the Look colours.
 * @param theme The layout's theme.
 * @param module The panel's id.
 * @return The five channels as css.
 */
export function panelColours(data: SettingsData, doc: Pick<Doc, 'colors'>, theme: number, module: number): PanelCss {
  const record = doc.colors[module];
  const followed = record && record.subtitle === null && record.accent !== null ? { ...record, subtitle: record.accent } : record;

  return layOver(themeColours(data, theme, module), followed);
}

/**
 * The colours a panel and each part it draws inside it paint with, the panel first and then its parts in the
 * order innerOf lists them, each in its own panel's colours.
 *
 * @param data The face's data.
 * @param doc The Doc, for the Look colours.
 * @param theme The layout's theme.
 * @param module The panel's id.
 * @return The panel's five channels, then each part's.
 */
export function panelSlots(data: SettingsData, doc: Pick<Doc, 'colors'>, theme: number, module: number): PanelCss[] {
  return [module, ...innerOf(data, module)].map((each) => panelColours(data, doc, theme, each));
}
