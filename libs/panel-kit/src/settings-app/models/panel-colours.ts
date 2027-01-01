/**
 * The colours a panel paints with, worked out the way the watch does. The themes' numbers and their base colours
 * come from the masks tools' roles.ts, which paints the panel pictures with them, and the Pebble 64 colours from
 * the shell's palette.
 */

import { argbOfCss, argbToCss, byteCss, cssByName } from '../../../paf/plugins/settings/app/colour/pebble64';
import { BLACK, THEME_VIBRANT, baseLook, labelColourFor } from '../../tools/masks/roles.ts';
import type { ChannelKey, ColorRecord } from './panel.models';
import type { SettingsData } from './settings-data.models';
import type { PanelKitFace } from '../services/store/doc';
import { colourGroupOf, innerOf, moduleOf } from './catalogue';

export { THEME_COUNT, THEME_CUSTOM, THEME_MONO, THEME_MONO_INVERSE, THEME_VIBRANT } from '../../tools/masks/roles.ts';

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
export function panelColours(data: SettingsData, doc: Pick<PanelKitFace, 'colors'>, theme: number, module: number): PanelCss {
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
export function panelSlots(data: SettingsData, doc: Pick<PanelKitFace, 'colors'>, theme: number, module: number): PanelCss[] {
  return [module, ...innerOf(data, module)].map((each) => panelColours(data, doc, theme, each));
}

/**
 * The header title's colour on an accent, black on a light one and white on a dark one, by the watch's own rule.
 * The example panel's title and the colour picker's swatches both take it.
 *
 * @param accent The accent's css hex.
 * @return The title's css colour.
 */
export function titleOn(accent: string): string {
  return labelColourFor(argbOfCss(accent) & 63) === BLACK ? '#000000' : '#FFFFFF';
}
