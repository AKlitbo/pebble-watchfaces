/**
 * The plugin panel editor's logic. It works on a draft, so the back arrow keeps the draft and Cancel, or
 * Discard Changes on a complication, is the only way to lose it. The plugin list it offers is the phone's plugins
 * alone, or on a host with no phone the store's: a complication already has its own tiles, so it is never offered
 * as a plugin field.
 */

import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import type { RefObject } from 'preact';
import type { Block, SizeKey } from '../../../pkjs/types';
import { READINGS_FULL, complicationPanel, newComplicationPanel, newPanelId, resized, tileReason } from '../../plugin/model';
import { PANEL_FIELDS, PANEL_LIMITS, THEME_COLOURS, checkPanel, defaultGauge, exportPanels, gaugeModes, pickedFrom, pickOptions, readableKey } from '../../../../paf/ts/readings/plugin-panels';
import { KNOWN_PLUGINS, storeListing } from '../../../../paf/ts/plugin-sources/directory';
import type { FieldGauge, PanelCatalogue, PanelDef, PickField, PickInstance, PickPlugin, PickSource, SlotAssignment } from '../../../../paf/ts/readings/plugin-panels';
import { byteLength, cutToBytes } from '../../../../paf/ts/pkjs/wire';
import { useStore } from '../../store/context';
import { complicationIs, instanceAt, panelView, restamped, withoutStamps } from '../../model/plugin-view';
import { boxCaption } from '../panel-picture/panel-picture.ts';
import { fitBox } from '../../model/shape';
import { firstSpot, sizeLabel, spanOf, spotFor } from '../../model/grid';
import { budgetOf } from '../../model/budget';
import { applyChange, noRoomText } from '../../store/doc';
import type { Change, Doc, LibraryPanel } from '../../store/doc';
import { writeValues } from '../../store/codec';
import type { Written } from '../../store/codec';
import type { FaceSetup } from '../../face';
import type { AppStore } from '../../host';
import { POSITIONS, isMultiple, positionName } from '../../plugin/store-names';

/**
 * The prefix an editing id takes for a panel not made yet, followed by its size, and for a new variation
 * of a complication, `:c` and the complication, as in `new:1x2:c3`.
 */
const NEW_PREFIX = 'new:';

/**
 * The editing id for a panel not made yet.
 *
 * @param size Its size.
 * @param complication The complication a new variation follows, or undefined for a plugin panel.
 * @return The id the edit action takes.
 */
export function newEditId(size: SizeKey, complication?: number): string {
  return NEW_PREFIX + size + (complication === undefined ? '' : ':c' + complication);
}

/** The complication a new variation's editing id follows, or undefined for any other id. */
function newVariationOf(id: string): number | undefined {
  const match = /^new:[^:]*:c(\d)$/.exec(id);

  return match ? parseInt(match[1], 10) : undefined;
}

/**
 * The editing id for a complication at a size: its variation there, or the one a change or Place would make
 * while there is none.
 *
 * @param library The library.
 * @param complication The complication, 1 to 5.
 * @param size The size.
 * @return The id the edit action takes.
 */
export function variationEditId(library: readonly PanelDef[], complication: number, size: SizeKey): string {
  const panel = complicationPanel(library, complication, size);

  return panel ? (panel.id as string) : newEditId(size, complication);
}

/**
 * The editor page's title: the complication a variation follows, or else the plugin panel's saved name, or
 * Plugin Panel for one with no name yet. A plugin panel's title keeps its saved name while the wearer types a
 * new one, so the header never jumps about under each key.
 *
 * @param id The editing id.
 * @param library The library.
 * @return The title.
 */
export function editorTitle(id: string, library: readonly PanelDef[]): string {
  const panel = library.find((each) => each.id === id);
  const complication = panel ? panel.complication : newVariationOf(id);

  if (complication !== undefined) {
    return 'Complication ' + complication;
  }

  return (panel && panel.name) || NEW_NAME;
}

/**
 * What the app keys the open editor on: the complication for any of its sizes, so a move between them keeps
 * the editor on the page, or else the editing id, so each plugin panel opens afresh.
 *
 * @param id The editing id.
 * @param library The library.
 * @return The key.
 */
export function editorKey(id: string, library: readonly PanelDef[]): string {
  const panel = library.find((each) => each.id === id);
  const complication = panel ? panel.complication : newVariationOf(id);

  return complication !== undefined ? 'c' + complication : id;
}

/** How much bigger than on the watch the live preview draws a panel when there is room. */
const PREVIEW_SCALE = 2;

/**
 * The live preview's size: the panel at twice its watch size, shrunk to the room it has. A Big Wide panel at
 * twice its size is wider than a phone's column, so it scales down whole rather than spilling sideways.
 *
 * @param px The panel's size on the watch.
 * @param room The width the preview has, or 0 before it has been measured.
 * @param scale How many page pixels to a watch pixel at most, twice by default.
 * @return The width and height to draw it at, in whole pixels.
 */
export function previewSize(px: { width: number; height: number }, room: number, scale = PREVIEW_SCALE): { width: number; height: number } {
  return fitBox(px, { width: room > 0 ? room : Infinity }, scale, Math.floor);
}

/**
 * How big the preview draws once it sticks under the page's header: the watch's own size, so the block that
 * stays in view gives the fields under it more of the screen.
 */
export const STUCK_SCALE = 1;

/**
 * Whether the sticky block has stuck under the page's header bars, read from a marker placed just before it.
 * Once the page scrolls the marker up past the bars, the block is stuck.
 *
 * @param marker The empty element just before the sticky block.
 * @param top How far down the page the block sticks, the bars' height.
 * @return True while it is stuck.
 */
export function useStuck(marker: RefObject<HTMLElement>, top: number): boolean {
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const node = marker.current;
    const root = node ? node.closest<HTMLElement>('.page') : null;

    if (!node || !root || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        // gone off the top rather than off the foot, which only a page shorter than the screen does
        setStuck(!entry.isIntersecting && entry.boundingClientRect.top < (entry.rootBounds ? entry.rootBounds.top : 0) + 1);
      },
      { root, rootMargin: -top + 'px 0px 0px 0px' }
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [top]);

  return stuck;
}

/**
 * Measures what the sticky preview needs: how tall the page's own header bars are, so it sticks just under
 * them, and how wide its room is, so the preview fits. Both follow a turn of the phone or a bar that grows.
 *
 * @param block The sticky block.
 * @param room The element as wide as the preview may be.
 * @return The top to stick at and the room's width, both 0 until measured.
 */
export function useStickyFit(block: RefObject<HTMLElement>, room: RefObject<HTMLElement>): { top: number; room: number } {
  const [fit, setFit] = useState({ top: 0, room: 0 });

  useLayoutEffect(() => {
    const bars = block.current?.closest('.page')?.querySelector<HTMLElement>('.page-bars') || null;
    const measure = () => {
      const next = { top: bars ? bars.offsetHeight : 0, room: room.current ? room.current.clientWidth : 0 };

      setFit((last) => (last.top === next.top && last.room === next.room ? last : next));
    };

    measure();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);

      return () => window.removeEventListener('resize', measure);
    }

    const observer = new ResizeObserver(measure);

    if (bars) {
      observer.observe(bars);
    }

    if (room.current) {
      observer.observe(room.current);
    }

    return () => observer.disconnect();
  }, []);

  return fit;
}

/**
 * The draft an editor opens on: a copy of the library's panel, or a new one at a size. A new one has no id
 * until it is saved, since a panel made while the editor is open could take the same one. A new variation
 * of a complication starts as the palette would make it, sharing the gauge of the panels following it.
 *
 * @param id The library id, or `new:` and a size, with the complication for a new variation.
 * @param library The library.
 * @param catalogue The phone's picks, which a new variation is stamped with, or undefined for no stamp.
 * @return The draft, or null for an id the library lost.
 */
export function draftFor(id: string, library: LibraryPanel[], catalogue?: PanelCatalogue): LibraryPanel | null {
  if (id.startsWith(NEW_PREFIX)) {
    const size = (id.slice(NEW_PREFIX.length).split(':')[0] || '1x2') as SizeKey;
    const complication = newVariationOf(id);

    if (complication !== undefined) {
      const made = newComplicationPanel(library, complication, size, '');

      delete made.id;

      return catalogue ? restamped(made, catalogue) : made;
    }

    return { name: NEW_NAME, size, style: 'big', header: 'name', ownText: '', colours: { ...THEME_COLOURS }, border: true };
  }

  const panel = library.find((each) => each.id === id);

  return panel ? JSON.parse(JSON.stringify(panel)) : null;
}

/**
 * The draft's gauges, one for each of its fields. A field with no gauge saved draws the plugin's bar, so it is
 * written out as that, which keeps every gauge beside its field when one is added or moved.
 */
function linedGauges(draft: PanelDef): FieldGauge[] {
  return (draft.from ? draft.from.fields : []).map((field, index) => (draft.gauges || [])[index] || { mode: 'plugin' });
}

/**
 * A draft with one field picked or let go. Fields come from one instance, so a field from another one
 * starts the list again, and the list stops at what the panel's size holds. A size that holds one field
 * swaps it for the new pick, as picking from another instance does. Each field keeps a gauge lined up with it.
 *
 * @param draft The draft.
 * @param plugin The plugin the field is from.
 * @param source Its source.
 * @param instance Its instance.
 * @param field The field.
 * @return The changed draft, the same one when a size holding more than one field has no room for another.
 */
export function toggleField(draft: PanelDef, plugin: PickPlugin, source: PickSource, instance: PickInstance, field: PickField): PanelDef {
  const from = draft.from;
  const same = from && from.plugin.uuid === plugin.uuid && from.source === source.source && from.instance.id === instance.id;
  const fields = same && from ? from.fields.slice() : [];
  const gauges = same ? linedGauges(draft) : [];
  const at = fields.indexOf(field.property);
  const limit = PANEL_FIELDS[draft.size];

  if (at >= 0) {
    fields.splice(at, 1);
    gauges.splice(at, 1);
  } else if (fields.length >= limit && limit > 1) {
    return draft;
  } else {
    // a Small panel's one field is swapped rather than kept, or a tap on any other field would do nothing
    if (fields.length >= limit) {
      fields.splice(0);
      gauges.splice(0);
    }

    fields.push(field.property);
    gauges.push(defaultGauge(field.number) || { mode: 'off' });
  }

  const next: PanelDef = { ...draft, from: pickedFrom(plugin, source, instance, fields) };

  if (fields.length === 0) {
    delete next.from;
  }

  // a field that is not a number takes no gauge, which the saved form writes as off
  next.gauges = gauges.map((gauge) => gauge || { mode: 'off' });

  if (next.style === 'rows' && fields.length < 2) {
    next.style = 'big';
  }

  return next;
}

/**
 * The editor's list with a panel's pick kept in it, so a pick the phone's read does not hold still shows as
 * picked rather than leaving the panel with no row at all. The kept row is named from the panel's own label.
 *
 * A position the read does not list keeps a row of its own, since a position is a pick in its own right, such
 * as the event after next. Its fields are the ones the read has at that position, or the source's first
 * instance's with no values. A plugin the phone does not have, such as one a panel came in with on an import,
 * keeps a row too, with only the fields the panel saved.
 *
 * @param plugins The list the phone's catalogue makes.
 * @param from The pick to keep, or undefined for none.
 * @return The list, the same one when it already holds the pick.
 */
export function keptPick(plugins: PickPlugin[], from: PanelDef['from'] | undefined): PickPlugin[] {
  if (!from) {
    return plugins;
  }

  const plugin = plugins.find((each) => each.uuid === from.plugin.uuid);
  const source = plugin ? plugin.sources.find((each) => each.source === from.source) : undefined;

  if (source && source.instances.some((each) => each.id === from.instance.id)) {
    return plugins;
  }

  const read = source ? instanceAt(source.instances, from.instance.id) : undefined;
  const fields = read ? read.fields : source && source.instances[0] ? source.instances[0].fields.map((field) => ({ ...field, value: '' })) : [];
  // a field the panel saved that the list does not offer still shows, so the wearer can let it go
  const saved = from.fields.filter((property) => !fields.some((field) => field.property === property)).map((property) => ({ property, label: readableKey(property, true), value: '', number: 'unknown' as const }));
  const kept: PickInstance = { id: from.instance.id, label: from.instance.label || from.instance.id, fields: [...fields, ...saved] };

  if (source) {
    return plugins.map((each) => (each !== plugin ? each : { ...each, sources: each.sources.map((one) => (one !== source ? one : { ...one, instances: [...one.instances, kept] })) }));
  }

  const [category, item] = from.source.split('/');
  const keptSource: PickSource = { source: from.source, label: readableKey(category || '', true) + ': ' + readableKey(item || '', true), needs: [], instances: [kept] };

  if (plugin) {
    return plugins.map((each) => (each !== plugin ? each : { ...each, sources: [...each.sources, keptSource] }));
  }

  return [{ uuid: from.plugin.uuid, name: from.plugin.name || from.plugin.uuid, sources: [keptSource] }, ...plugins];
}

/**
 * Where to get a plugin: its store listing, from the list the host has when it has one, or from the plugins
 * the framework knows.
 *
 * @param uuid The plugin's uuid.
 * @param store The host's store list, or undefined on the phone.
 * @return The listing's address, or null for none known.
 */
export function listingOf(uuid: string, store: AppStore | undefined): string | null {
  const known = KNOWN_PLUGINS.find((plugin) => plugin.uuid === uuid.toLowerCase());

  return (store && store.link(uuid)) || (known ? storeListing(known) : null);
}

/** How many plugins the site's list shows with nothing searched, before Show All. */
export const LIST_FIRST = 12;

/**
 * The plugins the list shows for a search: every one whose name or sources hold each word typed. The plugin
 * the panel reads from comes first and is never filtered out, since in a long list it would otherwise open far
 * down the page.
 *
 * @param plugins The plugins, in the order the list keeps.
 * @param query What the wearer typed.
 * @param pinned The plugin the panel reads from, or null for none yet.
 * @return The plugins to show.
 */
export function searchPlugins(plugins: PickPlugin[], query: string, pinned: string | null): PickPlugin[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const first = plugins.filter((plugin) => plugin.uuid === pinned);
  const matched = plugins.filter((plugin) => {
    const text = [plugin.name, ...plugin.sources.map((source) => source.source.replace('/', ' ') + ' ' + source.label)].join(' ').toLowerCase().replace(/_/g, ' ');

    return plugin.uuid !== pinned && words.every((word) => text.includes(word));
  });

  return [...first, ...matched];
}

/** Which instance of a source with several a site panel reads: a position, or an id the wearer typed. */
export type Which = { at: number } | { id: string };

/**
 * Which instance the draft reads from a source, for its Which One choice: the position or id it saved, or
 * First for a source it does not read.
 *
 * @param draft The draft.
 * @param uuid The plugin.
 * @param source The source, `category/item`.
 * @return The choice.
 */
export function whichOf(draft: PanelDef, uuid: string, source: string): Which {
  const from = draft.from;

  if (!from || from.plugin.uuid !== uuid || from.source !== source) {
    return { at: 0 };
  }

  const position = /^#(\d+)$/.exec(from.instance.id);

  return position && Number(position[1]) < POSITIONS.length ? { at: Number(position[1]) } : { id: from.instance.id };
}

/**
 * The instance a Which One choice makes, with the fields the source offers: `#n` named for its position, or
 * the typed id under its own name. An empty id makes none, so a panel never saves an empty instance.
 *
 * @param source The source.
 * @param which The choice.
 * @return The instance, or null for an empty id.
 */
export function whichInstance(source: PickSource, which: Which): PickInstance | null {
  const fields = source.instances[0] ? source.instances[0].fields : [];

  if ('at' in which) {
    return { id: '#' + which.at, label: positionName(source.source.split('/')[1] || '', which.at), fields };
  }

  const id = which.id.trim();

  return id ? { id, label: id, fields } : null;
}

/** What the editor says while By Id is empty over the source the panel reads. */
export const TYPE_AN_ID = 'Type the id under By Id, or pick a position.';

/**
 * Whether By Id is empty over the source the draft reads. The draft then still holds the pick it had before,
 * which the list no longer shows as picked, so it is held back from saving until an id is typed.
 *
 * @param draft The draft.
 * @param which Each source's Which One the wearer changed, by plugin and source.
 * @return True while the box is empty.
 */
export function idMissing(draft: PanelDef, which: Record<string, Which>): boolean {
  const chosen = draft.from ? which[draft.from.plugin.uuid + ' ' + draft.from.source] : undefined;

  return Boolean(chosen && 'id' in chosen && chosen.id.trim() === '');
}

/**
 * A draft moved onto another instance of the source it reads, with its fields and gauges kept, as a change of
 * Which One does. A draft reading anything else stays as it is.
 *
 * @param draft The draft.
 * @param plugin The plugin.
 * @param source The source.
 * @param instance The instance now picked.
 * @return The changed draft, or the same one.
 */
export function movedTo(draft: PanelDef, plugin: PickPlugin, source: PickSource, instance: PickInstance): PanelDef {
  const from = draft.from;

  if (!from || from.plugin.uuid !== plugin.uuid || from.source !== source.source || from.instance.id === instance.id) {
    return draft;
  }

  return { ...draft, from: pickedFrom(plugin, source, instance, from.fields) };
}

/**
 * The hint under a source behind a permission, such as Needs the Location permission.
 *
 * @param needs The permissions' names.
 * @return The hint, or empty for none.
 */
export function needsLine(needs: string[]): string {
  const names = needs.map((name) => readableKey(name, true));

  if (names.length === 0) {
    return '';
  }

  const listed = names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];

  return 'Needs the ' + listed + (names.length === 1 ? ' permission.' : ' permissions.');
}

/**
 * The gauge choices a field offers. A field the editor's list does not hold, such as one from a plugin not on
 * the phone, offers every choice. One the list holds as text offers none, since the watch draws no bar or
 * caption on text.
 *
 * @param field The field as the editor's list holds it, or undefined for one it does not.
 * @return The choices, empty for none.
 */
export function fieldModes(field: PickField | undefined): FieldGauge['mode'][] {
  return gaugeModes(field ? field.number : 'unknown');
}

/** The name a new plugin panel has until something is picked. */
const NEW_NAME = 'Plugin Panel';

/**
 * Instance names that say when or which rather than what, such as the Now a plugin serving the moon's phase
 * gives its one instance. A panel named after one tells the wearer nothing on the Plugins page.
 */
const GENERIC_NAMES = ['now', 'current', 'today', 'latest', 'live', 'default', 'main'];

/**
 * A name cut to the bytes a panel's name keeps. A long one stops at the last whole word that leaves room for
 * "...", so it never ends partway through a word.
 */
function fittedName(name: string): string {
  if (byteLength(name) <= PANEL_LIMITS.name) {
    return name;
  }

  const cut = cutToBytes(name, PANEL_LIMITS.name - 3);
  // a cut that lands on a space already ends on a whole word
  const space = name.charAt(cut.length) === ' ' ? cut.length : cut.lastIndexOf(' ');

  return (space > 0 ? cut.slice(0, space) : cut).trimEnd() + '...';
}

/**
 * The name a new panel takes from what it shows: its instance's own name, without the note a source behind a
 * permission adds to its label, or the plugin's name for an instance named only for when, such as Now, or its
 * first field's for an instance with no name, or Plugin Panel with nothing picked.
 *
 * @param draft The draft.
 * @param plugins The plugins the editor lists, which name the fields.
 * @return The name.
 */
export function pickName(draft: PanelDef, plugins: PickPlugin[]): string {
  const from = draft.from;

  if (!from) {
    return NEW_NAME;
  }

  const source = plugins.find((each) => each.uuid === from.plugin.uuid)?.sources.find((each) => each.source === from.source);
  const instance = source ? instanceAt(source.instances, from.instance.id) : undefined;
  const field = instance ? instance.fields.find((each) => each.property === from.fields[0]) : undefined;
  // the name is the label without its note, so an instance listed with no label has no name either
  const name = instance ? instance.label && (instance.name || instance.label) : from.instance.label;
  const plugin = plugins.find((each) => each.uuid === from.plugin.uuid);

  // a name such as Now only says when, so the plugin's own name says what the panel shows
  if (name && plugin && GENERIC_NAMES.includes(name.trim().toLowerCase())) {
    return fittedName(plugin.name);
  }

  return fittedName(name || (field ? field.label : from.fields[0]));
}

/**
 * The draft as a save keeps it, with no space at either end of its name. A name left blank, or only spaces,
 * takes the name its picks give it, so no panel is saved with a name the Plugins page would show as nothing.
 *
 * @param draft The draft.
 * @param plugins The plugins the editor lists.
 * @return The draft to save.
 */
export function namedForSave(draft: PanelDef, plugins: PickPlugin[]): PanelDef {
  const name = draft.name.trim() || pickName(draft, plugins);

  return name === draft.name ? draft : { ...draft, name };
}

/**
 * The draft after a pick, with a new panel's name following what it shows until the wearer types their own.
 *
 * @param before The draft before the pick.
 * @param after The draft the pick made.
 * @param plugins The plugins the editor lists.
 * @param typed Whether the wearer has typed in the name box.
 * @return The draft to keep.
 */
export function namedAfterPick(before: PanelDef, after: PanelDef, plugins: PickPlugin[], typed: boolean): PanelDef {
  if (before.id || typed) {
    return after;
  }

  return { ...after, name: pickName(after, plugins) };
}

/**
 * The plugin the list opens on: the one the panel reads from, or with nothing picked yet, the phone's only
 * plugin, or else the one the wearer opened last on this visit while the phone still has it.
 *
 * @param draft The draft.
 * @param plugins The plugins the editor lists.
 * @param last The plugin opened last, or null for none yet.
 * @return The plugin's uuid, or null to open none.
 */
export function startOpen(draft: PanelDef, plugins: PickPlugin[], last: string | null): string | null {
  if (draft.from) {
    return draft.from.plugin.uuid;
  }

  if (plugins.length === 1) {
    return plugins[0].uuid;
  }

  return last && plugins.some((each) => each.uuid === last) ? last : null;
}

// the plugin the wearer opened last, kept for this visit only so the next new panel opens on it
let lastOpened: string | null = null;

/** How many grid cells a size covers. */
function cellsOf(size: SizeKey): number {
  const span = spanOf(size);

  return span.w * span.h;
}

/**
 * What a pick past a full panel grows it into: the same draft at the smallest size that holds one more field and
 * is at least as wide and as tall, with the field added. Smallest is the fewest grid cells, and of two the same,
 * the one holding more fields. So a second field on a Small panel grows it to Big rather than Wide, where a gauge
 * bar on the first field leaves the second no line to show on, and a full Wide panel grows to Big Wide.
 *
 * @param draft The draft before the tap.
 * @param plugin The plugin the field is from.
 * @param source Its source.
 * @param instance Its instance.
 * @param field The field tapped.
 * @param sizes The sizes the panel can take.
 * @return The grown draft, or null when the pick fits, lets a field go, starts another instance, or no size holds it.
 */
export function grownPick(draft: PanelDef, plugin: PickPlugin, source: PickSource, instance: PickInstance, field: PickField, sizes: SizeKey[]): PanelDef | null {
  const from = draft.from;
  const same = from && from.plugin.uuid === plugin.uuid && from.source === source.source && from.instance.id === instance.id;

  if (!same || !from || from.fields.includes(field.property) || from.fields.length < PANEL_FIELDS[draft.size]) {
    return null;
  }

  const span = spanOf(draft.size);
  const holding = sizes.filter((size) => PANEL_FIELDS[size] > from.fields.length && spanOf(size).w >= span.w && spanOf(size).h >= span.h).sort((one, other) => cellsOf(one) - cellsOf(other) || PANEL_FIELDS[other] - PANEL_FIELDS[one]);

  return holding.length > 0 ? toggleField(resized(draft, holding[0]), plugin, source, instance, field) : null;
}

/**
 * The line for a pick from another place, which starts the fields over since a panel's fields come from one
 * instance, such as Started over with Garage Temperature. A Small panel holds one field, so its swap needs no line.
 *
 * @param before The draft before the pick.
 * @param after The draft the pick made.
 * @param instance The instance the field was picked from.
 * @param field The field picked.
 * @return The line, or null for a pick that kept the place.
 */
export function restartNote(before: PanelDef, after: PanelDef, instance: PickInstance, field: PickField): string | null {
  const was = before.from;
  const now = after.from;

  if (!was || !now || PANEL_FIELDS[before.size] < 2 || (was.plugin.uuid === now.plugin.uuid && was.source === now.source && was.instance.id === now.instance.id)) {
    return null;
  }

  const switched = before.style === 'rows' && after.style !== 'rows' ? ' and switched to Big Value' : '';

  return 'Started over with ' + [instance.name || instance.label, field.label].filter(Boolean).join(' ') + switched + ', since fields come from one place.';
}

/**
 * What a smaller size let go of, such as Dropped Ticker to fit Small. A size holds fewer fields, so the ones past
 * what it holds go, and the editor says which so the wearer can take the size back with Undo. A size with no Rows
 * also switches the panel to Big Value, and the line says that too.
 *
 * @param face The face, which names its sizes.
 * @param before The draft before the size changed.
 * @param after The draft at the new size.
 * @param labelOf A field's name as the list shows it.
 * @return The line, or null when the new size kept every field and the style.
 */
export function shrinkNote(face: Pick<FaceSetup, 'sizes'>, before: PanelDef, after: PanelDef, labelOf: (property: string) => string): string | null {
  const kept = after.from ? after.from.fields : [];
  const dropped = (before.from ? before.from.fields : []).filter((property) => !kept.includes(property)).map(labelOf);
  const switched = before.style === 'rows' && after.style !== 'rows';
  const size = sizeLabel(face, after.size);

  if (dropped.length === 0) {
    return switched ? 'Switched to Big Value to fit ' + size + '.' : null;
  }

  const listed = dropped.length === 1 ? dropped[0] : dropped.length === 2 ? dropped.join(' and ') : dropped.slice(0, -1).join(', ') + ', and ' + dropped[dropped.length - 1];

  return 'Dropped ' + listed + ' to fit ' + size + (switched ? ', and switched to Big Value.' : '.');
}

// Stocks + Crypto's uuid, the one plugin whose ids the wearer is likely to know, so the Which One hint can give
// its ticker as the example
const STOCKS_CRYPTO_UUID = '77e6eeb3-340a-46f8-ba39-5e2000b6fce3';

/**
 * The hint over a plugin's Which One choices. Only Stocks + Crypto gets the ticker as an example, since its ids
 * are tickers the wearer already knows and every other plugin's ids are its own.
 *
 * @param uuid The plugin's uuid.
 * @return The hint.
 */
export function whichOneHelp(uuid: string): string {
  const base = "Which One picks by position, which follows the plugin's own order on your phone, or By Id, the sure way when you know the id the plugin gives it";

  return uuid.toLowerCase() === STOCKS_CRYPTO_UUID ? base + ', such as the ticker, ETH-USD, for Stocks + Crypto.' : base + '.';
}

/**
 * What Done would save: the draft as the library would take it, a new one with an id taken now, and why
 * it cannot be saved. Grown past the readings the watch has, a placed panel would leave nothing saving at
 * all, so that is a reason too.
 *
 * @param face The face.
 * @param doc The Doc as it stands.
 * @param draft The draft.
 * @param reasons What the panel's own checks found.
 * @param last Where the last save put each reading, which the store's own save hands out from too.
 * @return The panel to save, the Doc it would make, and every reason it cannot be saved.
 */
export function saveOf(face: FaceSetup, doc: Doc, draft: PanelDef, reasons: string[], last: SlotAssignment | null = null): { panel: PanelDef; next: Doc; note?: string; reasons: string[] } {
  const panel = draft.id ? draft : { ...draft, id: newPanelId(doc.library) };
  const outcome = applyChange(face, doc, { type: 'savePanel', panel });
  const grows = outcome.doc !== doc && writeValues(face, outcome.doc, last).refused !== null && writeValues(face, doc, last).refused === null;

  return { panel, next: outcome.doc, note: outcome.note, reasons: grows ? [...reasons, READINGS_FULL] : reasons };
}

/** Where Save & Place puts a new panel of a size: the spot it was started from while the size fits there, or the first free one. */
function placeFor(face: FaceSetup, blocks: Block[], at: { row: number; col: number } | null, size: SizeKey): { row: number; col: number } | null {
  return (at && spotFor(face, blocks, at, size)) || firstSpot(face, blocks, size);
}

/**
 * Where Save & Place puts a new panel: at the spot it was started from while its size still fits there, or the
 * first free spot. A panel with no room, or one past the readings or numbers the watch has, is only saved. The
 * spot comes from the face's own rule the store places by, and Done has already seen the library take the panel,
 * so the store takes the change whole.
 *
 * @param face The face.
 * @param doc The Doc as it stands.
 * @param written What the Doc writes, for the readings it uses.
 * @param layout The open layout.
 * @param panel The panel as it would be saved, with its id.
 * @param at The open spot it was started from, or null for one started on the Plugins page.
 * @return The change that saves and places it, or why it can only be saved.
 */
export function savePlaceOf(face: FaceSetup, doc: Doc, written: Written, layout: number, panel: PanelDef, at: { row: number; col: number } | null): { change: Change; reason?: undefined } | { change?: undefined; reason: string } {
  const blocks = doc.layouts[layout].blocks;
  const spot = placeFor(face, blocks, at, panel.size);

  if (!spot) {
    return { reason: noRoomText(face, panel.size) };
  }

  const reason = tileReason(panel, budgetOf({ doc, written }));

  if (reason) {
    return { reason };
  }

  return { change: { type: 'savePlace', panel, layout, row: spot.row, col: spot.col } };
}

/** What the editor says for a panel with no reading yet. */
export const PICK_A_READING = 'Pick a reading for this panel.';

// the shared panel check words this for the Clay page, whose list offers complications beside plugin fields.
// the editor offers plugin fields alone, so it asks for a reading in its own words and leaves the Clay page's be
const SHARED_NO_READING = 'A panel needs a plugin field or a complication.';

/**
 * The shared panel check's reasons in the editor's own words.
 *
 * @param reasons What checkPanel found.
 * @return The reasons, the missing reading said the editor's way.
 */
export function reasonsOf(reasons: string[]): string[] {
  return reasons.map((reason) => (reason === SHARED_NO_READING ? PICK_A_READING : reason));
}

/** What the toast says when a full panel is asked for one more field, since the tap changes nothing. */
function fieldsFull(size: string, limit: number): string {
  return 'A ' + size + ' panel shows up to ' + limit + ' fields. Tap a picked one to let it go first.';
}

/**
 * Whether any saved layout places a panel, which fixes its size.
 *
 * @param doc The Doc.
 * @param id The library panel's id, or undefined for one not made yet.
 * @return True when a layout places it.
 */
export function isPlaced(doc: Doc, id: string | undefined): boolean {
  return Boolean(id) && doc.layouts.some((layout) => layout.blocks.some((block) => block.plugin === id));
}

/**
 * The words for what the draft shows, such as `Home · Living Room · Temperature, Humidity`. Only the fields the
 * panel draws are named, so a field its size leaves off never reads as shown.
 *
 * @param draft The draft.
 * @param plugins The plugins the editor lists, which name the fields.
 * @param shown How many fields the panel draws, from fieldsShown.
 * @return The words.
 */
export function showsAs(draft: PanelDef, plugins: PickPlugin[], shown = Infinity): string {
  if (!draft.from) {
    return 'Nothing picked yet';
  }

  const from = draft.from;
  const plugin = plugins.find((each) => each.uuid === from.plugin.uuid);
  const source = plugin ? plugin.sources.find((each) => each.source === from.source) : undefined;
  const instance = source ? instanceAt(source.instances, from.instance.id) : undefined;
  const label = (property: string) => (instance && instance.fields.find((field) => field.property === property)?.label) || property;

  // the list's label is whole and current, where the panel keeps the one it was picked under, cut short
  return [plugin ? plugin.name : from.plugin.name, instance ? instance.label : from.instance.label, from.fields.slice(0, shown).map(label).join(', ')].filter(Boolean).join(' · ');
}

/**
 * How many of the picked fields the panel draws. Big Value draws the first big and as many after it as its
 * caption lines leave room for, and Rows and a Small panel draw every one they hold.
 *
 * @param draft The draft.
 * @param room How many fields after the first get a caption line in Big Value, from boxCaption.
 * @return How many fields show, from the first.
 */
export function fieldsShown(draft: PanelDef, room: number): number {
  const count = draft.from ? draft.from.fields.length : 0;

  return draft.style === 'rows' || !showsInOrder(draft.size) ? count : Math.min(count, 1 + room);
}

/**
 * Whether a goal on the first field is what leaves every other field off the panel. A goal's OF line and its word
 * take the caption lines the other fields would use, so the watch draws only the first, which the editor says.
 *
 * @param draft The draft.
 * @param room The caption room with the goal, from boxCaption.
 * @param roomWithout The caption room with the first field's gauge off.
 * @return True when the goal hides every field after the first.
 */
export function goalHidesFields(draft: PanelDef, room: number, roomWithout: number): boolean {
  const first = (draft.gauges || [])[0];

  return Boolean(first && first.mode === 'goal') && fieldsShown(draft, room) === 1 && fieldsShown(draft, roomWithout) > 1;
}

/**
 * Whether the panel's size draws its fields in the order they were picked: every size but Small, where Big
 * Value draws the first big and the rest on the caption lines under it, and Rows gives each a line. A Small
 * panel draws one field.
 *
 * @param size The panel's size.
 * @return True for every size but Small.
 */
export function showsInOrder(size: SizeKey): boolean {
  return size !== '1x2';
}

/**
 * The hint above the pick list on a size that draws an order. At the top or bottom of the round watch, a Big
 * panel draws Rows as two lines and a Wide panel draws its value alone. The editor does not know where a panel
 * goes, so the hint says so rather than the tag.
 *
 * @param draft The draft.
 * @param round Whether the watch is round.
 * @return The hint.
 */
export function orderHint(draft: PanelDef, round: boolean): string {
  if (draft.style !== 'rows') {
    return 'The first field you pick shows big.' + (round && draft.size === '1x4' ? ' At the top or bottom of the watch, a Wide panel shows the first field only.' : '');
  }

  return 'Fields show in the order you pick them.' + (round && draft.size === '2x2' ? ' At the top or bottom of the watch, a Big panel shows the first two.' : '');
}

/** The sizes two rows tall, the only ones Rows can draw. */
const ROWS_SIZES: SizeKey[] = ['2x2', '2x4'];

/**
 * The help under the Style choices, naming the sizes the face has that can draw Rows, since a face with no Big
 * Wide size would otherwise offer one.
 *
 * @param sizes The face's sizes, with the names the page gives them.
 * @return The help.
 */
export function rowsHelp(sizes: { key: SizeKey; label: string }[]): string {
  const names = sizes.filter((size) => ROWS_SIZES.includes(size.key)).map((size) => size.label);

  return 'Rows lists each field on a line, for a ' + names.join(' or ') + ' panel with two or three fields.';
}

/**
 * The part a picked field plays on the panel, from where it sits in the picks: the tag its row shows, and
 * the words a screen reader says after its name.
 *
 * @param draft The draft.
 * @param index Where the field sits in the picks, or -1 for a field not picked.
 * @param room How many fields after the first get a caption line in Big Value, from boxCaption.
 * @return The tag and the words, or null for a field not picked or a size that draws no order.
 */
export function fieldRole(draft: PanelDef, index: number, room: number): { tag: string; says: string } | null {
  if (index < 0 || !showsInOrder(draft.size)) {
    return null;
  }

  if (draft.style === 'rows') {
    return { tag: 'Line ' + (index + 1), says: 'line ' + (index + 1) };
  }

  if (index === 0) {
    return { tag: 'Big', says: 'shows big' };
  }

  return index <= room ? { tag: 'Small', says: 'shows small' } : { tag: 'Not Shown', says: 'not shown' };
}

/**
 * A draft with one picked field moved to the front, its gauge with it, so it becomes the big value or the
 * first line.
 *
 * @param draft The draft.
 * @param property The field to move.
 * @return The fields and gauges to set on the draft, or an empty change for a field not picked.
 */
export function fieldToFront(draft: PanelDef, property: string): Partial<PanelDef> {
  const from = draft.from;
  const at = from ? from.fields.indexOf(property) : -1;

  if (!from || at <= 0) {
    return {};
  }

  const fields = from.fields.slice();
  const gauges = linedGauges(draft);

  fields.unshift(...fields.splice(at, 1));
  gauges.unshift(...gauges.splice(at, 1));

  return { from: { ...from, fields }, gauges };
}

/** The smallest goal a gauge takes. */
export const GOAL_MIN = 0.1;

/**
 * The biggest goal a gauge takes, the most the framework's panel check lets a save through with. Its OF line and
 * the longest word still fit the 20 bytes the watch keeps for a note.
 */
export const GOAL_MAX = 999999999;

/**
 * The number the wearer's text in the goal box makes, to one decimal. An empty box or a lone point makes none,
 * and `2.` makes 2, so the box can keep it as typed while the next key makes 2.5.
 *
 * @param text What the box holds.
 * @return The number, or null for text with no number in it.
 */
export function goalOf(text: string): number | null {
  const value = Math.round(parseFloat(text) * 10) / 10;

  return Number.isFinite(value) ? value : null;
}

/**
 * The goal the box settles on when it loses focus: the typed number kept from 0.1 to 999999999, or the goal it
 * had when it took focus for text that is no number, such as a box left empty.
 *
 * @param text What the box holds.
 * @param before The goal when the box took focus.
 * @return The goal to keep and write back into the box.
 */
export function settledGoal(text: string, before: number): number {
  const value = goalOf(text);

  return value === null ? before : Math.min(GOAL_MAX, Math.max(GOAL_MIN, value));
}

/**
 * The open plugin editor: its draft, what the draft can take, and the actions its view calls.
 *
 * @return The editor, or null for an editing id the library lost.
 */
export function usePluginEditor() {
  const { face, doc, state, catalogue, assignment, written, dispatch, change, readPlugin, host, shape } = useStore();
  // a host with no phone lists the store's plugins, which have nothing to read
  const appStore = host.appStore;
  const id = state.editing as string;
  const [draft, setDraft] = useState<PanelDef | null>(() => draftFor(id, doc.library, catalogue));
  // the draft as it opened, so leaving one nobody touched needs no checks
  const [opened, setOpened] = useState(() => JSON.stringify(draftFor(id, doc.library, catalogue)));
  const [reading, setReading] = useState<string | null>(null);
  const plugins = pickOptions(catalogue).plugins;
  const [open, setOpen] = useState<string | null>(() => (draft ? startOpen(draft, plugins, lastOpened) : null));
  // the draft a pick past a full panel grew, with the one before it for Undo, shown only while the draft is the grown one
  // a pick from another place that started the fields over sits in the same slot, without the hold a grow's Undo sets
  const [grew, setGrew] = useState<{ before: PanelDef; after: PanelDef; text: string; property: string; holds: boolean } | null>(null);
  // an Undo on a grow says the wearer wanted the size they had, so later picks swap or stop there until they pick a size
  const [held, setHeld] = useState(false);
  // the draft before a smaller size let fields go, with the line naming them, shown only while the draft is the smaller one
  const [shrank, setShrank] = useState<{ before: PanelDef; after: PanelDef; text: string } | null>(null);
  // a new panel's name follows its picks until the wearer types in the name box
  const [typed, setTyped] = useState(false);
  // the site's search, whether it shows every plugin, each source's Which One by plugin and source, and the store lookup
  const [query, setQuery] = useState('');
  const [all, setAll] = useState(false);
  const [which, setWhichs] = useState<Record<string, Which>>({});
  const [looking, setLooking] = useState<{ busy: boolean; words: string; failed: boolean }>({ busy: false, words: '', failed: false });

  // a complication's editor stays on the page as its size tabs move it from one variation to the next, so the
  // draft starts afresh before the view draws, and the scroll and the pinned preview stay where they were
  useLayoutEffect(() => {
    setDraft(draftFor(id, doc.library, catalogue));
    setOpened(JSON.stringify(draftFor(id, doc.library, catalogue)));
  }, [id]);

  // the Undo on a variation's delete line opens the deleted one again in place of the one in view, so it goes once
  // the draft in view changes, rather than drop that edit
  useEffect(() => {
    if (state.toast && state.toast.editorUndo && draft && JSON.stringify(draft) !== opened) {
      dispatch({ type: 'toast', text: null });
    }
  }, [draft]);

  // a list that opened on its own reads its plugin afresh, as a tap on it does
  useEffect(() => {
    if (open && !appStore && !(draft && draft.from)) {
      setReading(open);
      readPlugin(open).then(() => setReading(null), () => setReading(null));
    }
  }, []);

  if (!draft) {
    return null;
  }

  const before = doc.library.find((panel) => panel.id === draft.id);
  // the saved pick and the draft's both keep a row, so letting every field go never takes the saved one off the list
  const listed = keptPick(keptPick(plugins, before && before.from), draft.from);
  const known = Boolean(draft.id) && doc.library.some((panel) => panel.id === draft.id);
  const placed = isPlaced(doc, draft.id);
  const every = face.sizes.map((size) => size.key);
  const at = state.editAt;
  const blocks = doc.layouts[state.open].blocks;
  // a new panel started from an open spot is offered the sizes that fit there, so it never grows or is chipped
  // past the spot it is for. once its own size no longer fits, such as the spot taken since, it is offered them all
  const fitting = !draft.id && at ? every.filter((size) => spotFor(face, blocks, at, size)) : every;
  // a complication moves between its variations with its size tabs rather than taking another size
  const sizes = draft.complication !== undefined ? [draft.size] : fitting.includes(draft.size) ? fitting : every;
  // a save stamps a complication panel with the pick it shows now, which clears its warning about an old one
  const save = saveOf(face, doc, restamped(namedForSave(draft, listed), catalogue), reasonsOf(checkPanel(draft, before ? { ...before, placed } : undefined)), assignment);
  const reasons = idMissing(draft, which) ? [...save.reasons, TYPE_AN_ID] : save.reasons;
  const round = shape.round !== null;
  // the fields after the first that get a caption line, counting a goal's caption before the first reading lands
  const room = boxCaption(panelView(draft, catalogue, true), draft.size, round).room;
  const set = (patch: Partial<PanelDef>) => setDraft({ ...draft, ...patch });
  const close = () => dispatch({ type: 'edit', id: null });

  /** Keeps the draft, or says why it cannot. The closing is left to whoever asked. */
  const keep = (): boolean => {
    if (reasons.length > 0 || save.next === doc) {
      dispatch({ type: 'toast', text: reasons[0] || save.note || 'Nothing changed.' });
      return false;
    }

    change({ type: 'savePanel', panel: save.panel });
    // back on the tab it came from with its card tinted, where Place it is one tap away
    dispatch({ type: 'areaTab', tab: draft.complication === undefined ? 'plugins' : 'complications', focus: save.panel.id as string });
    return true;
  };
  // a new plugin panel goes straight onto the watch, at the slot it was started from or the first free one
  const placesNew = !draft.id && draft.complication === undefined;
  // so it grows only to a size with room on the open layout. once its own size has none it is only saved, so any
  // size will do. a placed panel keeps its size here, so it swaps or says it is full as one that cannot grow does
  const roomy = placesNew ? sizes.filter((size) => placeFor(face, blocks, at, size)) : sizes;
  const growsTo = placed || held ? [] : roomy.includes(draft.size) ? roomy : sizes;
  const undoGrow = (back: PanelDef) => {
    setHeld(true);
    setDraft(back);
  };
  // the page's back, the phone's back, and a complication's size tabs keep the draft the same way. an untouched
  // draft just goes, and so does one with nothing to save, such as a placed panel given another size, with the
  // reason on the toast
  const leave = (): boolean => {
    if (JSON.stringify(draft) === opened) {
      return true;
    }

    if (reasons.length === 0 && save.next === doc) {
      if (save.note) {
        dispatch({ type: 'toast', text: save.note });
      }

      return true;
    }

    return keep();
  };
  const inCatalogue = new Set(plugins.map((plugin) => plugin.uuid));
  const pinned = draft.from ? draft.from.plugin.uuid : null;
  const matched = appStore ? searchPlugins(listed, query, pinned) : listed;
  // with nothing searched the site's long list stops after the first few, past the pinned one, until Show All
  const capped = appStore && !all && query.trim() === '' ? matched.slice(0, LIST_FIRST + (pinned ? 1 : 0)) : matched;
  const whichFor = (plugin: PickPlugin, source: PickSource): Which => which[plugin.uuid + ' ' + source.source] || whichOf(draft, plugin.uuid, source.source);
  const fieldInfo = (property: string): PickField | undefined => {
    const from = draft.from;
    const source = from && listed.find((each) => each.uuid === from.plugin.uuid)?.sources.find((each) => each.source === from.source);

    return source && from ? instanceAt(source.instances, from.instance.id)?.fields.find((field) => field.property === property) : undefined;
  };

  return {
    draft,
    known,
    placed,
    /** The sizes the panel can take. */
    sizes,
    reasons,
    /** The plugins the list shows, after the site's search. */
    plugins: capped,
    /** How many more Show All brings in, 0 when the list shows them all. */
    more: matched.length - capped.length,
    showAll: () => setAll(true),
    /** The store's list on a host with no phone, with when it was taken, or null on the phone. */
    site: appStore ? { taken: appStore.taken() } : null,
    query,
    search: setQuery,
    /** Whether the catalogue lacks a plugin the list keeps for the panel's pick. */
    missing: (uuid: string) => !inCatalogue.has(uuid),
    /** Where to get a plugin, or null for none known. */
    link: (uuid: string) => listingOf(uuid, appStore),
    openLink: (url: string) => host.openLink(url),
    /** Whether a source on the site offers Which One, since it can answer with several instances. */
    multiple: (plugin: PickPlugin, source: PickSource) => Boolean(appStore) && isMultiple(catalogue, plugin.uuid, source.source),
    which: whichFor,
    /** The instance a source's Which One makes, or null while By Id is empty. */
    whichInstance: (plugin: PickPlugin, source: PickSource) => whichInstance(source, whichFor(plugin, source)),
    /** Changes a source's Which One, moving the fields picked from it onto the instance it makes. */
    setWhich: (plugin: PickPlugin, source: PickSource, next: Which) => {
      setWhichs({ ...which, [plugin.uuid + ' ' + source.source]: next });

      const instance = whichInstance(source, next);
      const moved = instance ? movedTo(draft, plugin, source, instance) : draft;

      if (moved !== draft) {
        setDraft(namedAfterPick(draft, moved, listed, typed));
      }
    },
    /** Says why a tap on a field did nothing while By Id is empty. */
    needsId: () => dispatch({ type: 'toast', text: 'Type the id under By Id first.' }),
    looking,
    /**
     * Looks up the plugin a pasted store link names, then lists it first and opens it. It is the one thing on the
     * page that asks the store anything.
     */
    lookUp: async (text: string) => {
      if (!appStore || looking.busy) {
        return;
      }

      setLooking({ busy: true, words: 'Looking up the link...', failed: false });

      const found = await appStore.lookUp(text);

      if ('error' in found) {
        setLooking({ busy: false, words: found.error, failed: true });
        return;
      }

      await readPlugin(found.uuid);
      setQuery('');
      setOpen(found.uuid);
      lastOpened = found.uuid;
      setLooking({ busy: false, words: 'Added ' + found.name + ' to the top of the list.', failed: false });
    },
    open,
    reading,
    fieldLimit: PANEL_FIELDS[draft.size],
    nameMax: PANEL_LIMITS.name,
    ownMax: PANEL_LIMITS.ownText,
    // the page's title already names a complication, so the line under the preview says what it follows once
    showsAs: draft.complication !== undefined ? 'Follows Complication ' + draft.complication + ' · ' + complicationIs(catalogue, draft.complication) : showsAs(draft, listed, fieldsShown(draft, room)),
    /** Whether a goal on the first field leaves the others off the panel at this size, which the Gauges part says. */
    goalHides: goalHidesFields(draft, room, boxCaption(panelView({ ...draft, gauges: [{ mode: 'off' }, ...(draft.gauges || []).slice(1)] }, catalogue, true), draft.size, round).room),
    complication: draft.complication !== undefined ? { number: draft.complication, is: complicationIs(catalogue, draft.complication) } : null,
    gauges: (draft.complication !== undefined ? ['reading'] : draft.from ? draft.from.fields : []).map((property, index) => ({
      property,
      label: draft.complication !== undefined ? complicationIs(catalogue, draft.complication) : fieldInfo(property)?.label || property,
      modes: draft.complication !== undefined ? gaugeModes('unknown') : fieldModes(fieldInfo(property)),
      gauge: (draft.gauges || [])[index] || { mode: 'plugin' as const },
    })),
    set,
    /** Sets the name the wearer typed, which stops it following the picks. */
    rename: (name: string) => {
      setTyped(true);
      set({ name });
    },
    setSize: (size: SizeKey) => {
      const next = resized(draft, size);
      const text = shrinkNote(face, draft, next, (property) => fieldInfo(property)?.label || property);

      setHeld(false);
      setShrank(text ? { before: draft, after: next, text } : null);
      setDraft(next);
    },
    /** What the last size change let go of and the size it was on, with an Undo that puts both back, or null once the draft moves on. */
    shrank: shrank && shrank.after === draft ? { text: shrank.text, size: shrank.before.size, undo: () => setDraft(shrank.before) } : null,
    setGauge: (index: number, gauge: FieldGauge) => {
      const gauges = (draft.gauges || []).slice();

      gauges[index] = gauge;
      set({ gauges });
    },
    openPlugin: (uuid: string) => {
      setOpen(open === uuid ? null : uuid);

      if (open !== uuid) {
        lastOpened = uuid;
      }

      // a plugin the phone does not have has nothing to read, so the list never waits on it
      if (open !== uuid && !appStore && inCatalogue.has(uuid)) {
        setReading(uuid);
        readPlugin(uuid).then(() => setReading(null), () => setReading(null));
      }
    },
    // a pick past what the size holds grows the panel when a bigger size can take it
    toggle: (plugin: PickPlugin, source: PickSource, instance: PickInstance, field: PickField) => {
      const grown = grownPick(draft, plugin, source, instance, field, growsTo);

      if (grown) {
        const after = namedAfterPick(draft, grown, listed, typed);

        setGrew({ before: draft, after, text: 'Grew to ' + sizeLabel(face, grown.size) + ' to fit ' + field.label + '.', property: field.property, holds: true });
        setDraft(after);
        return;
      }

      const toggled = toggleField(draft, plugin, source, instance, field);

      // checked before the name follows the pick, since that makes a new draft even when the pick changed nothing
      if (toggled === draft) {
        dispatch({ type: 'toast', text: fieldsFull(sizeLabel(face, draft.size), PANEL_FIELDS[draft.size]) });
        return;
      }

      const next = namedAfterPick(draft, toggled, listed, typed);
      const restart = restartNote(draft, next, instance, field);

      if (restart) {
        setGrew({ before: draft, after: next, text: restart, property: field.property, holds: false });
      }

      setDraft(next);
    },
    /**
     * What the last pick grew the panel to, or the place it started over from, and the field it was for, with an Undo
     * that puts the draft back, or null once the draft moves on.
     */
    grew: grew && grew.after === draft ? { text: grew.text, property: grew.property, undo: () => (grew.holds ? undoGrow(grew.before) : setDraft(grew.before)) } : null,
    /** Whether the primary button saves and places a new plugin panel rather than only saving. */
    placesNew,
    // the back arrow and Done both keep the draft. one that cannot be kept yet says why and stays open, and
    // so does one the library refuses, such as a placed panel given another size
    done: () => {
      // an untouched draft saves nothing, so Done on a size only looked at keeps no variation
      if (!placesNew) {
        if (leave()) {
          close();
        }

        return;
      }

      // one that cannot be saved says why and stays open
      if (reasons.length > 0 || save.next === doc) {
        keep();
        return;
      }

      const placing = savePlaceOf(face, doc, written, state.open, save.panel, state.editAt);

      // the change goes in while the editor is still open and the close follows, so its toast and Undo stay
      if (placing.change) {
        change(placing.change);
        dispatch({ type: 'page', page: null });
        return;
      }

      // with no room it is only saved, back on Plugins with its card tinted, where Place waits for room. an editor
      // opened from the builder lets the tint go as it closes, so the tint goes on once Plugins is the page
      if (keep()) {
        dispatch({ type: 'toast', text: 'Saved ' + save.panel.name + ' but did not place it. ' + placing.reason });
        close();
        dispatch({ type: 'page', page: 'plugins' });
        dispatch({ type: 'areaTab', tab: 'plugins', focus: save.panel.id as string });
      }
    },
    leave,
    /** Whether the open layout shows this very panel, which a complication's Remove needs to take it off. */
    onLayout: Boolean(draft.id) && blocks.some((block) => block.plugin === draft.id),
    /** Whether the draft holds edits not kept yet, which a complication's Discard Changes waits for. */
    dirty: JSON.stringify(draft) !== opened,
    cancel: close,
    /**
     * Moves a complication's edit view to another size. The size in view is kept as the back arrow keeps it,
     * as an undo step of its own, so Discard Changes later drops only the size then in view. One that cannot be kept
     * yet says why and the view stays at its size.
     *
     * @param size The size to move to.
     * @return True when the view moved.
     */
    switchSize: (size: SizeKey): boolean => {
      if (draft.complication === undefined || size === draft.size || !leave()) {
        return false;
      }

      dispatch({ type: 'edit', id: variationEditId(doc.library, draft.complication, size) });
      return true;
    },
    /**
     * Puts a complication on the open layout at the size in view, the draft saved with it as one undo step.
     * The view stays open and follows the saved variation, so a stand-in placed here is the one edited on.
     *
     * @return True when it went on.
     */
    place: (): boolean => {
      // one that cannot be saved says why, as Done does
      if (reasons.length > 0 || save.next === doc) {
        keep();
        return false;
      }

      const placing = savePlaceOf(face, doc, written, state.open, save.panel, null);
      // the view follows the saved variation, so a placing the Doc turns away has to be caught here, or the
      // view would follow a panel the library never took and close
      const outcome = placing.change ? applyChange(face, doc, placing.change) : null;

      if (!placing.change || !outcome || outcome.doc === doc) {
        dispatch({ type: 'toast', text: placing.reason || (outcome && outcome.note) || 'Nothing changed.' });
        return false;
      }

      change(placing.change);
      // Place keeps the size's edits as Done does, so its row wears the tint once the view closes
      dispatch({ type: 'areaTab', tab: 'complications', focus: save.panel.id as string });

      // a stand-in becomes the saved variation and the view opens afresh on it. one already saved stays, and
      // its draft now matches what was kept, so back saves nothing more
      if (save.panel.id === draft.id) {
        setOpened(JSON.stringify(draft));
      } else {
        dispatch({ type: 'edit', id: save.panel.id as string });
      }

      return true;
    },
    /**
     * Takes a complication's size in view off the open layout. The draft is left as it is, so edits not kept yet
     * are still there for Done or Discard Changes.
     *
     * @return True when it came off.
     */
    takeOff: (): boolean => {
      const block = draft.id ? blocks.find((each) => each.plugin === draft.id) : undefined;

      if (!block) {
        return false;
      }

      change({ type: 'remove', layout: state.open, id: block.id });
      return true;
    },
    /**
     * Deletes the panel. A complication's view stays open on the size, on whatever else holds it or on the one a
     * change or Place would make. The view moves first, so the delete never closes it and back still goes where
     * the view was opened from.
     *
     * @return True when the view stayed open.
     */
    remove: (): boolean => {
      if (known && draft.complication !== undefined) {
        dispatch({ type: 'edit', id: variationEditId(doc.library.filter((panel) => panel.id !== draft.id), draft.complication, draft.size) });
        change({ type: 'deletePanel', id: draft.id as string });
        return true;
      }

      if (known) {
        change({ type: 'deletePanel', id: draft.id as string });
      }

      close();
      return false;
    },
    // the saved panel is copied, as on the Clay page, so a draft that has not passed its checks never goes in
    duplicate: () => {
      if (known) {
        change({ type: 'duplicatePanel', id: draft.id as string });
      }
    },
    exportIt: () => dispatch({ type: 'sheet', sheet: 'export', exportText: exportPanels(withoutStamps([draft])) }),
  };
}
