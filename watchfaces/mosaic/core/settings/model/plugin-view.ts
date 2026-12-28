/**
 * What a Plugin panel shows, worked out from the panel and the phone's last copy of its readings, so the
 * watch preview, the palette, and the editor's example all draw the same thing. A complication panel also
 * keeps the pick it was made for, so the Plugins page can say when the Pebble app's pick changed under it.
 */

import { WIRE_CAPS } from '../../../paf/ts/pkjs/wire';
import { fieldGauge } from '../../../paf/ts/plugin-sources/field-gauge';
import { charSet, fitReadingText, gaugeOf } from '../../../paf/ts/plugin-sources/reading-text';
import type { NumericReading } from '../../../paf/ts/plugin-shapes/shapes';
import { FAMILY_DIGIT_GROUP, FAMILY_LABEL_CHARS } from '../../pkjs/reading-chars';
import type { CopiedInstance, NumberKind } from '../../../paf/ts/plugin-sources/plugin-copy';
import { PANEL_FIELDS, readableKey } from '../../../paf/ts/readings/plugin-panels';
import type { FieldGauge, PanelCatalogue, PanelDef } from '../../../paf/ts/readings/plugin-panels';
import type { SizeKey } from '../../pkjs/types';
import type { LibraryPanel, Tile } from '../store/doc';

/** One line of a drawn panel. */
export interface ShownField {
  label: string;
  /** The reading as the slot shows it, its unit included. */
  value: string;
  /**
   * The unit at the end of the value, such as `F` in `32.5 F`, which the watch draws small beside the number, or
   * empty for none.
   */
  unit?: string;
  /** How full its bar is, 0 to 1, or null for no bar. */
  bar: number | null;
  /**
   * The caption the phone sends under its gauge, as its two parts, such as `OF 12` and `GOAL`, or empty for
   * none. The watch draws them as two lines, joins them, or leaves the word out on the round watch.
   */
  note: string[];
}

/** A drawn panel: its header text, or null for none, its lines, and the words a hidden header leaves to a caption line. */
export interface PanelView {
  /** The header's words as the watch draws them: the wearer's own text, the instance's name, or the first field's name. */
  header: string | null;
  fields: ShownField[];
  /** What the watch writes on a caption line in place of a header that is off: the instance's name, or the first field's. */
  named: string;
}

/** The first number in a reading, and the second after a slash, as in `7.2/12 kWh`. */
function numbersIn(value: string): { first: number | null; second: number | null } {
  const match = value.match(/(-?\d+(?:\.\d+)?)(?:\s*\/\s*(-?\d+(?:\.\d+)?))?/);

  return { first: match ? parseFloat(match[1]) : null, second: match && match[2] ? parseFloat(match[2]) : null };
}

// a number the phone wrote, with its digit groups, a decimal, or a top after a slash, then a space and its unit
const NUMBER_AND_UNIT = /^-?\d[\d'.,/]* (\S.*)$/;

/**
 * The unit at the end of a reading. The phone only sends a unit with a number, and the copy keeps the two joined
 * by a space, so a number splits at its first space. A copy saved without kinds goes by whether the text starts
 * with a number. A text reading keeps its spaces, since they are part of its words.
 */
function unitOf(value: string, kind: NumberKind | null | undefined): string {
  if (kind === null) {
    return '';
  }

  if (kind) {
    const space = value.indexOf(' ');

    return space < 0 ? '' : value.slice(space + 1);
  }

  const match = NUMBER_AND_UNIT.exec(value);

  return match ? match[1] : '';
}

/** How the phone shapes a caption: in capitals, with the family's digit groups. */
const NOTE_OPTIONS = { uppercase: true, digitGroup: FAMILY_DIGIT_GROUP };

/** The characters the phone fits a reading's name to. */
const LABEL_CHARS = charSet(FAMILY_LABEL_CHARS);

/** The characters the phone fits a reading's value to, which the family leaves at printable ASCII. */
const VALUE_CHARS = charSet(undefined);

/** A field's name as the phone sends it, in capitals and cut to the bytes a slot keeps for it. */
function slotLabel(label: string): string {
  return fitReadingText(label, LABEL_CHARS, WIRE_CAPS.READINGS_LABEL_MAX, true);
}

/**
 * A value as the phone sends it, in capitals. The copy keeps the plugin's own case, and the phone already fitted
 * it to the characters and the bytes a slot holds, so the room given here only has to hold the unit beside it.
 */
function slotValue(value: string): string {
  return fitReadingText(value, VALUE_CHARS, WIRE_CAPS.READINGS_VALUE_MAX + WIRE_CAPS.READINGS_UNIT_MAX + 1, true);
}

/** The phone's bar and caption for a number under a gauge choice, the caption split at its break into the two parts the watch draws. */
function shownFor(number: NumericReading, gauge: FieldGauge): { bar: number | null; note: string[] } {
  const reading = { kind: WIRE_CAPS.READINGS_KIND_NUMBER, value: '', unit: '', gauge: gaugeOf(number), epoch: 0, number };
  const shown = fieldGauge(reading, gauge, NOTE_OPTIONS);

  return { bar: shown.gauge === null ? null : shown.gauge / 100, note: shown.note ? shown.note.split(String.fromCharCode(WIRE_CAPS.READINGS_NOTE_BREAK)) : [] };
}

/**
 * One field's bar and caption under its gauge choice, by the rules the phone sends them with: the wearer's goal,
 * the plugin's own range or percentage, or none. The copy keeps a number's kind and its text, not its range, so
 * this rebuilds the number the phone would read and hands it to the phone's own rules.
 *
 * A range counts as starting at 0, which most do, and its top is written as -- when the text does not give it
 * after a slash. A reading with no number draws neither, as the phone sends it.
 *
 * Ahead of the first reading, a goal can be counted from the choice alone. Only the editor's tags ask for that,
 * since the goal's bar and caption are what the watch draws once the reading lands, and a tag that waited for it
 * would call a field shown that the goal is about to push off.
 */
function fieldBar(panel: PanelDef, index: number, value: string, kind: NumberKind | null | undefined, ahead: boolean): { bar: number | null; note: string[] } {
  const gauge = (panel.gauges || [])[index] || { mode: 'plugin' as const };
  const { first, second } = numbersIn(value);
  const percent = value.includes('%');
  const goal = gauge.mode === 'goal' && gauge.goal !== undefined && gauge.goal > 0 && Boolean(gauge.word);

  // a property the phone found not to be a number gets no bar and no caption, goal or not
  if (gauge.mode === 'off' || kind === null || (first === null && !(ahead && goal))) {
    return { bar: null, note: [] };
  }

  if (goal) {
    return shownFor({ value: first || 0, unit: percent ? '%' : undefined }, gauge);
  }

  // a copy saved without kinds is read from its text: a top after a slash is a range, and a % a percentage
  const shape = kind || (second ? 'range' : percent ? 'percent' : 'number');

  if (shape === 'range' && !second) {
    // the top is not in the copy, so the caption keeps its place with dashes and the bar draws empty
    const note = shownFor({ value: 0, unit: undefined, min: 0, max: 1 }, gauge).note;

    return { bar: 0, note: note.length > 0 ? ['OF --', ...note.slice(1)] : [] };
  }

  return shownFor({ value: first || 0, unit: shape === 'percent' ? '%' : undefined, ...(shape === 'range' ? { min: 0, max: second as number } : {}) }, gauge);
}

/**
 * What kind of number the copy says a property is: its kind, null for one the phone read and found not to be a
 * number, or undefined for a property not read yet or a copy saved without kinds, which is then read from its text.
 */
function kindOf(instance: CopiedInstance, property: string): NumberKind | null | undefined {
  if (!instance.kinds || typeof instance.kinds !== 'object' || !instance.values[property]) {
    return undefined;
  }

  return Object.prototype.hasOwnProperty.call(instance.kinds, property) ? instance.kinds[property] : null;
}

/**
 * The instance a panel's saved id points at, the way the watch finds it: `#n` is the nth instance the source
 * answers with, and any other id has to match an instance's own id. A position past the end can still match a
 * row saved under that very id, which is how the editor's list keeps a pick the read does not reach.
 *
 * A panel made before its source was read, or on the settings site, saves a position. Once the phone reads
 * the source its instances carry their own ids, so a match by id alone would find nothing and every field
 * would read as dashes on the page while the watch shows the values.
 *
 * @param instances The source's instances, in the order the phone read them.
 * @param id The id the panel saved, `#n` or the instance's own.
 * @return The instance, or undefined when the source has none there.
 */
export function instanceAt<T extends { id: string }>(instances: readonly T[], id: string): T | undefined {
  const position = /^#(\d+)$/.exec(id);
  const placed = position ? instances[Number(position[1])] : undefined;

  return placed || instances.find((each) => each.id === id);
}

/**
 * A complication's reading now, or dashes, named by its pick's field as the phone names it, or under Unassigned for
 * one with nothing assigned.
 */
function complicationReading(catalogue: PanelCatalogue, complication: number): { label: string; value: string; name: string } {
  const entry = catalogue.complications.find((each) => each.number === complication);
  const label = entry && entry.pick ? readableKey(entry.pick.property) : entry && entry.value ? entry.value.split(': ').pop() || entry.value : UNASSIGNED;

  return { label: slotLabel(label), value: (entry && entry.reading) || '--', name: (entry && entry.name) || '' };
}

/**
 * What a panel shows now.
 *
 * @param panel The panel.
 * @param catalogue The phone's plugins and readings.
 * @param ahead Whether a goal counts its caption before the first reading, as the editor's tags do.
 * @return The header and the lines, cut to what the panel's size holds.
 */
export function panelView(panel: PanelDef, catalogue: PanelCatalogue, ahead = false): PanelView {
  let fields: ShownField[];
  let named = '';

  if (panel.complication !== undefined) {
    const reading = complicationReading(catalogue, panel.complication);

    const value = slotValue(reading.value);

    fields = [{ label: reading.label, value, unit: unitOf(value, undefined), ...fieldBar(panel, 0, value, undefined, ahead) }];
    named = reading.name;
  } else if (panel.from) {
    const from = panel.from;
    const copied: CopiedInstance[] = (catalogue.copy[from.plugin.uuid] || { sources: {} }).sources[from.source] || [];
    const instance = instanceAt(copied, from.instance.id);

    fields = from.fields.map((property, index) => {
      const value = slotValue((instance && instance.values[property]) || '--');
      const kind = instance ? kindOf(instance, property) : undefined;

      return { label: slotLabel(readableKey(property)), value, unit: unitOf(value, kind), ...fieldBar(panel, index, value, kind, ahead) };
    });
    named = instance && instance.name ? instance.name : '';
  } else {
    fields = [{ label: 'PICK A READING', value: '--', bar: null, note: [] }];
  }

  fields = fields.slice(0, PANEL_FIELDS[panel.size]);

  // the phone writes the header's words into the first field's name: the wearer's own text, or the instance's name,
  // which a complication swaps for its field's unless its header asks for the instance. the panel's own name stays
  // in the library on the phone and never reaches the watch
  const name = panel.header === 'own' ? panel.ownText : panel.complication !== undefined && panel.header !== 'name' ? fields[0].label : named;
  // the phone cuts it to the bytes a slot keeps, in the characters the header fonts hold, and the watch draws the
  // field's name for a Reading header, or when the cut name comes out empty, as one in characters the fonts lack does.
  // with the header off it writes the same words on a caption line
  const fitted = fitReadingText(name, LABEL_CHARS, WIRE_CAPS.READINGS_NAME_MAX, true);
  const words = fitted || fields[0].label;

  return { header: panel.header === 'off' ? null : panel.header === 'field' ? fields[0].label : words, fields, named: words };
}

/** What a complication the Pebble app has nothing assigned to is called. */
const UNASSIGNED = 'Unassigned';

/** Why an unassigned complication cannot be placed, and where to fix it. */
export const ASSIGN_IT = 'Assign it in the Pebble app under Watch Settings, Complications.';

/**
 * Whether the Pebble app has something assigned to a complication. One with nothing would only place an
 * empty panel, so nothing places it.
 *
 * @param catalogue The phone's complication picks.
 * @param complication The complication, 1 to 5.
 * @return True when it has an assignment.
 */
export function isAssigned(catalogue: PanelCatalogue, complication: number): boolean {
  const entry = catalogue.complications.find((each) => each.number === complication);

  return Boolean(entry && entry.value);
}

/**
 * What a complication is, as the list names it: what the Pebble app has assigned to it, or Unassigned
 * when it has nothing. The reading itself shows on the panel, not in the list.
 *
 * @param catalogue The phone's complication picks.
 * @param complication The complication, 1 to 5.
 * @return The line.
 */
export function complicationIs(catalogue: PanelCatalogue, complication: number): string {
  const entry = catalogue.complications.find((each) => each.number === complication);

  return entry && entry.value ? entry.value : UNASSIGNED;
}

/** One complication's pick in the Pebble app, as the catalogue carries it. */
type CataloguePick = NonNullable<PanelCatalogue['complications'][number]['pick']>;

/**
 * The pick a complication panel was made for: the catalogue entry's own identity, which stays the same
 * however the Pebble app names it, and what it was called then, for the warning.
 */
export interface PickStamp extends CataloguePick {
  /** What the Pebble app called the pick, such as `Phone: Battery`. */
  value: string;
}

/**
 * The stamp for a panel made now for a complication, or undefined when there is nothing sure to stamp:
 * the complication is unassigned, or the phone gave no identity for it.
 *
 * @param catalogue The phone's picks.
 * @param complication The complication, 1 to 5.
 * @return The stamp, or undefined.
 */
export function pickStamp(catalogue: PanelCatalogue, complication: number): PickStamp | undefined {
  const entry = catalogue.complications.find((each) => each.number === complication);

  if (!entry || !entry.value || !entry.pick) {
    return undefined;
  }

  const { category, item, index, property } = entry.pick;

  return { category, item, index, property, value: entry.value };
}

/**
 * A panel's stamp, or undefined for a panel with none. The library text is the phone's to keep, so a
 * stamp that does not read as one counts as none.
 */
function stampOf(panel: LibraryPanel): PickStamp | undefined {
  const stamp = panel.madeFor;
  const fine = stamp && typeof stamp === 'object' && typeof stamp.category === 'string' && typeof stamp.item === 'string' && typeof stamp.property === 'string' && Number.isInteger(stamp.index) && typeof stamp.value === 'string';

  return fine ? stamp : undefined;
}

/**
 * A complication panel stamped with the pick it shows now, as a save in its editor does. One whose
 * complication has nothing sure to stamp keeps the stamp it had.
 *
 * @param panel The panel.
 * @param catalogue The phone's picks.
 * @return The panel with its stamp, or the same panel for one that follows no complication.
 */
export function restamped(panel: LibraryPanel, catalogue: PanelCatalogue): LibraryPanel {
  const stamp = panel.complication === undefined ? undefined : pickStamp(catalogue, panel.complication);

  return stamp ? { ...panel, madeFor: stamp } : panel;
}

/**
 * Panels without their stamps, for an export. A stamp names a pick on this phone, which means nothing on
 * another.
 *
 * @param panels The panels.
 * @return Copies without stamps.
 */
export function withoutStamps(panels: readonly LibraryPanel[]): PanelDef[] {
  return panels.map((panel) => {
    const copy = { ...panel };

    delete copy.madeFor;

    return copy;
  });
}

/** What a complication panel was made for and what its complication shows now. */
export interface StampChange {
  was: string;
  now: string;
}

/**
 * Whether a complication panel's complication shows something other than the pick it was made for. A
 * panel with no stamp takes the pick it has, and nothing is said while the complication is unassigned.
 *
 * @param panel The library panel.
 * @param catalogue The phone's picks.
 * @return The two picks' names, or null when there is nothing to say.
 */
export function stampChange(panel: LibraryPanel, catalogue: PanelCatalogue): StampChange | null {
  const stamp = stampOf(panel);
  const now = panel.complication === undefined ? undefined : pickStamp(catalogue, panel.complication);

  return stamp && now && !samePick(stamp, now) ? { was: stamp.value, now: now.value } : null;
}

/** Whether two stamps name one pick, whatever the Pebble app called it each time. */
function samePick(one: PickStamp, other: PickStamp): boolean {
  return one.category === other.category && one.item === other.item && one.index === other.index && one.property === other.property;
}

/**
 * The tile placing a complication at a size, stamped with the pick it shows now, so a panel the tile makes
 * knows what it was made for.
 *
 * @param catalogue The phone's picks.
 * @param complication The complication, 1 to 5.
 * @param size The size.
 * @return The tile.
 */
export function stampedTile(catalogue: PanelCatalogue, complication: number, size: SizeKey): Tile {
  const madeFor = pickStamp(catalogue, complication);

  return madeFor ? { kind: 'complication', complication, size, madeFor } : { kind: 'complication', complication, size };
}
