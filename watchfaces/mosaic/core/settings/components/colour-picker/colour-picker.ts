/**
 * The colour picker's logic, the Clay appearance picker's pattern: the colours stage in the picker while
 * the wearer moves between Accent, Value, Icon, and Sub, the example repaints as they go, and nothing
 * lands until Apply.
 */

import { useState } from 'preact/hooks';
import { PALETTE } from '../../model/colours';
import type { PaletteEntry } from '../../types';

/** One swatch: its css colour, its name, and the value a pick stages. */
export interface Swatch {
  css: string | null;
  name: string;
  value: string;
}

/** The value an unset swatch stages, a channel following the theme or left mono. */
export const UNSET = 'unset';

/** The swatch grid's columns, seven so each swatch keeps 44 px on a 360 px phone. */
const GRID_COLUMNS = 7;

// where each family starts round the colour wheel, in degrees: reds, oranges and yellows, greens, cyans,
// blues, then purples and pinks running back round to red
const FAMILY_STARTS = [15, 75, 165, 195, 255, 345];

/** A colour's family, 0 for the greys and 1 to 6 round the wheel from red, and how light it is, 0 to 1. */
function familyOf(css: string): { family: number; light: number; hue: number } {
  const [red, green, blue] = [1, 3, 5].map((at) => parseInt(css.slice(at, at + 2), 16) / 255);
  const most = Math.max(red, green, blue);
  const least = Math.min(red, green, blue);
  const spread = most - least;
  const light = (most + least) / 2;

  if (spread === 0) {
    return { family: 0, light, hue: 0 };
  }

  let hue = most === red ? ((green - blue) / spread + 6) % 6 : most === green ? (blue - red) / spread + 2 : (red - green) / spread + 4;

  hue *= 60;

  const after = FAMILY_STARTS.filter((start) => hue >= start).length;

  return { family: after === FAMILY_STARTS.length ? 1 : after + 1, light, hue };
}

/**
 * The palette laid out for the picker: the greys, then the reds, oranges and yellows, greens, cyans, blues,
 * and purples and pinks, each family darkest first so it gets lighter to the right. Only the picker reads
 * this order. The palette keeps its own, where a colour's place is its number on the watch.
 *
 * @param entries The palette.
 * @return The same colours, by family.
 */
export function familyOrder(entries: PaletteEntry[]): PaletteEntry[] {
  const keyed = entries.map((entry) => ({ entry, ...familyOf(entry.css) }));

  keyed.sort((one, two) => one.family - two.family || one.light - two.light || one.hue - two.hue);

  return keyed.map((each) => each.entry);
}

/**
 * The swatches: the unset one first, then the 64 colours by family.
 *
 * @param unsetLabel What the unset swatch says, Theme or Mono, or undefined for no unset swatch.
 * @return The swatches.
 */
export function swatchesOf(unsetLabel?: string): Swatch[] {
  const unset = unsetLabel ? [{ css: null, name: unsetLabel, value: UNSET }] : [];

  return [...unset, ...familyOrder(PALETTE).map((entry) => ({ css: entry.css.toUpperCase(), name: entry.name, value: entry.css.toUpperCase() }))];
}

/**
 * The swatch a staged value matches, any case, or null for a colour outside the palette.
 *
 * @param swatches The swatches showing.
 * @param value A css hex or UNSET.
 * @return The swatch, or null.
 */
export function swatchFor(swatches: Swatch[], value: string): Swatch | null {
  const wanted = value.toUpperCase();

  return swatches.find((swatch) => swatch.value.toUpperCase() === wanted) || null;
}

/**
 * What the picked line says for a staged value: the colour's name and hex, the unset swatch's own word,
 * or just the hex for a colour the palette lacks.
 *
 * @param swatches The swatches showing.
 * @param value A css hex or UNSET.
 * @return The words.
 */
export function pickedName(swatches: Swatch[], value: string): string {
  const swatch = swatchFor(swatches, value);

  if (!swatch) {
    return value.toUpperCase();
  }

  return swatch.css ? swatch.name + ' (' + swatch.css + ')' : swatch.name;
}

/** One channel tab: its key, its label, and the colour staged on it, css or null for unset. */
export interface ChannelTab<K extends string> {
  key: K;
  label: string;
  css: string | null;
  name: string;
}

/**
 * The channel tabs, each wearing the colour staged on that channel rather than the one being edited.
 *
 * @param channels The channels in order.
 * @param staged The staged colours.
 * @param swatches The swatches showing.
 * @return The tabs.
 */
export function channelTabs<K extends string>(channels: { key: K; label: string }[], staged: Record<K, string>, swatches: Swatch[]): ChannelTab<K>[] {
  return channels.map((channel) => {
    const value = staged[channel.key];
    const swatch = swatchFor(swatches, value);

    return {
      key: channel.key,
      label: channel.label,
      css: value === UNSET ? null : swatch ? swatch.css : value,
      name: pickedName(swatches, value),
    };
  });
}

/**
 * Every channel staged back to unset, which is what Reset does.
 *
 * @param keys The channels.
 * @return The staged colours, all UNSET.
 */
export function allUnset<K extends string>(keys: K[]): Record<K, string> {
  const staged = {} as Record<K, string>;

  for (const key of keys) {
    staged[key] = UNSET;
  }

  return staged;
}

/**
 * Whether every channel is staged unset already, so Reset would change nothing.
 *
 * @param staged The staged colours.
 * @return True when no channel holds a colour.
 */
export function allReset<K extends string>(staged: Record<K, string>): boolean {
  return (Object.keys(staged) as K[]).every((key) => staged[key] === UNSET);
}

/**
 * Whether any channel holds a pick that Apply has not landed yet, any case.
 *
 * @param staged The staged colours.
 * @param values The colours as they stand.
 * @return True when a channel differs.
 */
export function hasStaged<K extends string>(staged: Record<K, string>, values: Record<K, string>): boolean {
  return (Object.keys(staged) as K[]).some((key) => staged[key].toUpperCase() !== (values[key] || '').toUpperCase());
}

/**
 * The swatch an arrow key moves to in the grid, a row being GRID_COLUMNS columns. Left and right step one
 * swatch along. Up and down go to the swatch in the same column a row away, and the unset swatch, when it
 * leads, takes the first two columns. Home and End go to the first and the last, and a move off the edge
 * stays where it is.
 *
 * @param index The swatch with the focus.
 * @param key The key pressed.
 * @param count How many swatches there are.
 * @param wideFirst Whether the first swatch is the unset one, two columns wide.
 * @return The swatch to move to, or null for a key the grid leaves alone.
 */
export function gridMove(index: number, key: string, count: number, wideFirst = false): number | null {
  if (key === 'Home') {
    return 0;
  }

  if (key === 'End') {
    return count - 1;
  }

  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    const next = index + (key === 'ArrowRight' ? 1 : -1);

    return next >= 0 && next < count ? next : index;
  }

  if (key !== 'ArrowUp' && key !== 'ArrowDown') {
    return null;
  }

  // the grid's cells, with the second column under the wide unset swatch counted as one of its own
  const extra = wideFirst ? 1 : 0;
  const cell = index === 0 ? 0 : index + extra;
  const next = cell + (key === 'ArrowDown' ? GRID_COLUMNS : -GRID_COLUMNS);

  if (next < 0 || next >= count + extra) {
    return index;
  }

  return Math.max(0, next - extra);
}

/**
 * The picker's staged colours and the channel being edited.
 *
 * @param keys The channels in order.
 * @param start The colours as they stand, each a css hex or UNSET.
 * @param first The channel to open on.
 * @return What the view needs.
 */
export function useColourPicker<K extends string>(keys: K[], start: Record<K, string>, first: K) {
  const [staged, setStaged] = useState<Record<K, string>>(start);
  const [channel, setChannel] = useState<K>(keys.includes(first) ? first : keys[0]);

  return {
    staged,
    channel,
    pick: (value: string) => setStaged({ ...staged, [channel]: value }),
    reset: () => setStaged({ ...staged, ...allUnset(keys) }),
    setChannel,
  };
}
