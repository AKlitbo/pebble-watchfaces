/**
 * The full backup: every layout, colour, and setting as one piece of text the wearer copies out, and an import
 * that reads one back as one undo step.
 *
 * The file holds each key the way the save writes it, the same values the phone keeps, so it needs no codec of
 * its own. Its keys sit in three groups, and a group goes in all together or not at all. Layouts holds the five
 * layouts with their roles and themes, the Plugin panel library, and the Layout section's own rows. A layout
 * names its Plugin panels by watch number, and the numbers only mean something next to the library they came
 * with, so the two never import apart. Look holds the Look string and the Appearance section's rows. Settings
 * holds every other row on the page.
 *
 * Left out always: the pin, the readings handout, and the pick each complication panel was made for, which
 * belong to this phone. Neither mosaic face draws an API key row, the rows the framework's KEYED_SELECTS pairs
 * with a provider select, so a backup holds no keys. A face that draws one has to leave it out, since a backup
 * gets shared. It also needs an Include API Keys switch, and an import that swaps the key row when it changes
 * the provider, or an imported provider would go out with this phone's key for another one.
 *
 * Nothing here draws, so the card on the Settings page is a thin view over it.
 */

import { PAGE_KEYS_FIELD } from '../../../paf/ts/pkjs/provider-keys';
import { readPlace } from '../../../paf/ts/pkjs/place';
import { byteLength } from '../../../paf/ts/pkjs/wire';
import { IMPORT_BYTES_MAX, IMPORT_PANELS_MAX, LIBRARY_MAX, PANELS_FORMAT, PANELS_VERSION } from '../../../paf/ts/readings/plugin-panels';
import type { PanelCatalogue, SlotAssignment } from '../../../paf/ts/readings/plugin-panels';
import { readLibraryState } from '../../../paf/ts/readings/panel-records';
import type { SettingValue } from '../data';
import type { FaceSetup } from '../face';
import { LAYOUT_SECTION, LOOK_SECTION } from '../model/page';
import type { Page, Row } from '../model/page';
import { looksLikeAppearance, savedTag } from '../theme/codec';
import { openDoc, writeValues } from './codec';
import type { Doc } from './doc';
import { fitBlocks, fitNote, sizesLine, takesSize } from '../layout/fit';

/** What the file says it is. */
export const BACKUP_FORMAT = 'pebble-settings-backup';

/** The newest file this page reads, and the one it writes. */
export const BACKUP_VERSION = 1;

/** The groups a backup holds, in the order the import lists them. */
export type GroupName = 'layouts' | 'look' | 'settings';

export const GROUPS: GroupName[] = ['layouts', 'look', 'settings'];

/** Each group's name as the import's tick boxes show it. */
export const GROUP_LABELS: Record<GroupName, string> = { layouts: 'Layouts', look: 'Look', settings: 'Settings' };

/** Where a backup was made. */
export type BackupFrom = 'phone' | 'browser';

/** The face a backup belongs to. */
export interface BackupApp {
  uuid: string;
  name: string;
}

/** The file as it is written. */
export interface BackupFile {
  format: string;
  version: number;
  app: BackupApp;
  /** The watch it was made on, such as emery or gabbro. */
  platform: string;
  /** Where it was made: on the phone, or on the settings site in a browser. Left out reads as the phone. */
  from?: BackupFrom;
  groups: Partial<Record<GroupName, Record<string, SettingValue>>>;
}

/**
 * The app a face's backups carry.
 *
 * @param face The face.
 * @return Its uuid and name.
 */
export function backupApp(face: Pick<FaceSetup, 'name' | 'uuid'>): BackupApp {
  return { uuid: face.uuid, name: face.name };
}

/** The layout library and the Plugin panel library, which the save writes as JSON text. */
const LAYOUTS_KEY = 'LAYOUT_SLOTS';
const LIBRARY_KEY = 'READINGS_PANEL_LIBRARY';
const LOOK_KEY = 'APPEARANCE_CUSTOM_COLORS';

/**
 * The keys no backup carries, whatever a row says: the pin, the readings handout, and the hidden store the
 * page's save carries every provider's key in. The watch's own layout and theme values are left out too, since
 * the save works them out of the layout library again.
 */
export const LOCAL_KEYS = ['LAYOUT_PIN', 'READINGS_PANELS', 'READINGS_PANELS_KEPT', PAGE_KEYS_FIELD, 'LAYOUT', 'LAYOUT_NIGHT', 'LAYOUT_QUIET', 'APPEARANCE_THEME', 'LAYOUT_NIGHT_THEME', 'LAYOUT_QUIET_THEME'];

/**
 * The keys each group holds on this page.
 *
 * @param face The face, for whether it has Plugin panels.
 * @param page The page as the phone folded it.
 * @return The keys by group.
 */
export function groupKeys(face: FaceSetup, page: Page): Record<GroupName, string[]> {
  const rowKeys = (wanted: (id: string) => boolean) =>
    page.sections
      .filter((section) => wanted(section.id))
      .flatMap((section) => section.rows.map((row) => row.key))
      .filter((key): key is string => Boolean(key) && !LOCAL_KEYS.includes(key as string));
  const library = face.data.pluginFirstId !== null ? [LIBRARY_KEY] : [];

  return {
    layouts: unique([LAYOUTS_KEY, ...library, ...rowKeys((id) => id === LAYOUT_SECTION)]),
    look: unique([LOOK_KEY, ...rowKeys((id) => id === LOOK_SECTION)]),
    settings: unique(rowKeys((id) => id !== LAYOUT_SECTION && id !== LOOK_SECTION)),
  };
}

/** A list with each entry once, first place kept. */
function unique(keys: string[]): string[] {
  return keys.filter((key, index) => keys.indexOf(key) === index);
}

/** The library text with each panel's pick stamp taken off, since the pick belongs to the phone it was made on. */
function withoutStamps(text: string): string {
  try {
    const parsed = JSON.parse(text);

    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.panels)) {
      return text;
    }

    const panels = parsed.panels.map((panel: unknown) => {
      if (!panel || typeof panel !== 'object') {
        return panel;
      }

      const copy = { ...(panel as Record<string, unknown>) };

      delete copy.madeFor;

      return copy;
    });

    return JSON.stringify({ ...parsed, panels });
  } catch {
    return text;
  }
}

/** What to make a backup from. */
export interface ExportInput {
  face: FaceSetup;
  page: Page;
  platform: string;
  /** Every value as the save writes it, which the store works out once per change. */
  values: Record<string, SettingValue>;
  /** Where the backup is made, the browser for a host with no phone behind it. Left out, the phone. */
  from?: BackupFrom;
}

/**
 * The backup as the file holds it, before it becomes text.
 *
 * @param input The face, the page, the watch, and the values.
 * @return The file.
 */
export function makeBackup(input: ExportInput): BackupFile {
  const keys = groupKeys(input.face, input.page);
  const groups: BackupFile['groups'] = {};

  GROUPS.forEach((group) => {
    const values: Record<string, SettingValue> = {};

    keys[group].forEach((key) => {
      const value = input.values[key];

      if (value === undefined) {
        return;
      }

      values[key] = key === LIBRARY_KEY ? withoutStamps(String(value)) : value;
    });

    groups[group] = values;
  });

  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, app: backupApp(input.face), platform: input.platform, from: input.from || 'phone', groups };
}

/**
 * The backup as the text the wearer copies.
 *
 * @param input The face, the page, the watch, and the values.
 * @return The text.
 */
export function exportBackup(input: ExportInput): string {
  return JSON.stringify(makeBackup(input));
}

/**
 * The most bytes a backup's Plugin panel library can run to. A backup replaces the whole library, so it takes
 * the panels a library holds, at the panel import's allowance of bytes for each. That allowance is past what
 * the biggest panel the page lets a wearer make takes, so a full library of the biggest panels still fits.
 */
export const LIBRARY_BYTES_MAX = (IMPORT_BYTES_MAX / IMPORT_PANELS_MAX) * LIBRARY_MAX;

/**
 * The most bytes a pasted backup can run to, checked before it is read. The library is the biggest part by far,
 * and as text inside the file each of its quotes takes a backslash, so it counts twice. The layouts, the Look
 * string, and the settings run to a few KB between them, and the rest is headroom.
 */
export const BACKUP_BYTES_MAX = 2 * LIBRARY_BYTES_MAX + 32 * 1024;

/** A backup read, or why it was turned away. */
export type ReadResult = { file: BackupFile; error?: undefined } | { file?: undefined; error: string };

/** The words for a text that is not a backup at all. */
export const NOT_A_BACKUP = 'This text is not a settings backup. Copy the whole backup again, from the first { to the last }, and paste it here.';

/** The words for plugin panels pasted where a backup goes. */
export const PANELS_NOT_A_BACKUP = 'This is plugin panels, not a settings backup. Import them with Import Panels on the Plugins page.';

/** A group's values, keeping only those a setting can hold. */
function readGroup(value: unknown): Record<string, SettingValue> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  const values: Record<string, SettingValue> = {};

  Object.entries(value as Record<string, unknown>).forEach(([key, each]) => {
    if (typeof each === 'string' || typeof each === 'number' || typeof each === 'boolean') {
      values[key] = each;
    }
  });

  return values;
}

/**
 * Why the layout library or the Plugin panel library in a Layouts group cannot be read, or null when both read.
 * On a face with Plugin panels the two go together, since the layouts name their panels by watch number.
 */
function libraryError(face: FaceSetup, layouts: Record<string, SettingValue>): string | null {
  const name = face.name;

  if (layouts[LAYOUTS_KEY] !== undefined) {
    let parsed: unknown;

    try {
      parsed = JSON.parse(String(layouts[LAYOUTS_KEY]));
    } catch {
      parsed = null;
    }

    if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as { layouts?: unknown }).layouts)) {
      return 'The layouts in this backup do not read, so nothing was imported. Export a fresh backup and paste that.';
    }
  }

  if (layouts[LIBRARY_KEY] === undefined) {
    return layouts[LAYOUTS_KEY] !== undefined && face.data.pluginFirstId !== null ? 'The layouts in this backup came without their plugin panels, so nothing was imported. Export a fresh backup and paste that.' : null;
  }

  const text = String(layouts[LIBRARY_KEY]);

  if (byteLength(text) > LIBRARY_BYTES_MAX) {
    return 'The plugin panels in this backup run past ' + LIBRARY_BYTES_MAX / 1024 + ' KB, more than a library holds, so nothing was imported.';
  }

  if (!readLibraryState(text).parsed) {
    return 'The plugin panels in this backup do not read, so nothing was imported. Export a fresh backup and paste that.';
  }

  const parsed = JSON.parse(text) as { format?: unknown; version?: unknown; panels: unknown[] };

  if (parsed.panels.length > LIBRARY_MAX) {
    return 'This backup has ' + parsed.panels.length + ' plugin panels, but the library holds up to ' + LIBRARY_MAX + ', so nothing was imported.';
  }

  if (parsed.format !== PANELS_FORMAT || typeof parsed.version !== 'number') {
    return 'The plugin panels in this backup do not read, so nothing was imported. Export a fresh backup and paste that.';
  }

  if (parsed.version > PANELS_VERSION) {
    return 'The plugin panels in this backup come from a newer ' + name + '. Update ' + name + ' on your phone, then import it again.';
  }

  // a layout finds its panel by id, so two panels under one id would be placed, edited, and deleted as one
  const ids = parsed.panels.map((panel) => (panel && typeof panel === 'object' ? (panel as { id?: unknown }).id : undefined)).filter((id) => typeof id === 'string' && id !== '');

  if (new Set(ids).size < ids.length) {
    return 'Two plugin panels in this backup share an id, so nothing was imported. Export a fresh backup and paste that.';
  }

  return null;
}

/**
 * Reads a pasted backup, or turns it away whole: text past BACKUP_BYTES_MAX, text that is not a backup, a newer
 * format, another face's backup, or a library that does not read or holds more than a library takes. Each
 * refusal says why and what to do.
 *
 * The text is read with JSON.parse and never run. A value no setting can hold, such as a list, is dropped, and
 * planImport checks the rest against each setting's row.
 *
 * @param text What the wearer pasted.
 * @param face The face reading it.
 * @return The file, or why it was refused.
 */
export function readBackup(text: string, face: FaceSetup): ReadResult {
  const app = backupApp(face);
  let parsed: Record<string, unknown>;

  if (byteLength(text) > BACKUP_BYTES_MAX) {
    return { error: 'This text runs past ' + BACKUP_BYTES_MAX / 1024 + ' KB, more than any backup holds, so nothing was imported. Copy the backup again and paste only that.' };
  }

  try {
    parsed = JSON.parse(text.trim());
  } catch {
    return { error: NOT_A_BACKUP };
  }

  if (parsed && typeof parsed === 'object' && parsed.format === PANELS_FORMAT && face.data.pluginFirstId !== null) {
    return { error: PANELS_NOT_A_BACKUP };
  }

  if (!parsed || typeof parsed !== 'object' || parsed.format !== BACKUP_FORMAT || typeof parsed.version !== 'number') {
    return { error: NOT_A_BACKUP };
  }

  if (parsed.version > BACKUP_VERSION) {
    return { error: 'This backup was made by a newer ' + app.name + '. Update ' + app.name + ' on your phone, then import it again.' };
  }

  const fileApp = parsed.app && typeof parsed.app === 'object' ? (parsed.app as Record<string, unknown>) : {};
  const uuid = typeof fileApp.uuid === 'string' ? fileApp.uuid.toLowerCase() : '';
  const fileName = typeof fileApp.name === 'string' && fileApp.name !== '' ? fileApp.name : 'another watchface';

  // a test build of the face goes by the same name under its own uuid, and its settings can differ from this one's
  if (uuid !== app.uuid.toLowerCase() && fileName === app.name) {
    return { error: 'This backup is from a different build of ' + app.name + ', so nothing was imported. Make a backup in this build and import that.' };
  }

  if (uuid !== app.uuid.toLowerCase()) {
    return { error: 'This backup is from ' + fileName + ', not ' + app.name + '. Import it in the settings of the watchface it came from.' };
  }

  const rawGroups = parsed.groups && typeof parsed.groups === 'object' ? (parsed.groups as Record<string, unknown>) : {};
  const groups: BackupFile['groups'] = {};

  GROUPS.forEach((group) => {
    const values = readGroup(rawGroups[group]);

    if (values) {
      groups[group] = values;
    }
  });

  if (GROUPS.every((group) => !groups[group] || Object.keys(groups[group] as object).length === 0)) {
    return { error: NOT_A_BACKUP };
  }

  const refused = groups.layouts ? libraryError(face, groups.layouts) : null;

  if (refused) {
    return { error: refused };
  }

  return {
    file: {
      format: BACKUP_FORMAT,
      version: parsed.version,
      app: { uuid, name: fileName },
      platform: typeof parsed.platform === 'string' ? parsed.platform : '',
      from: parsed.from === 'browser' ? 'browser' : 'phone',
      groups,
    },
  };
}

/** One group as the import's summary lists it. */
export interface GroupSummary {
  group: GroupName;
  label: string;
  /** What taking it changes, in a sentence or two. */
  line: string;
}

/** What a backup would change, worked out before anything changes. */
export interface ImportPlan {
  file: BackupFile;
  /** The Doc the whole backup reads as, laid over what the page has now. */
  read: Doc;
  /** The groups the backup holds, in order. */
  groups: GroupSummary[];
  /** Anything worth a word before Apply, such as a backup from the other watch shape. */
  notes: string[];
}

/** What to plan an import against. */
export interface PlanInput {
  face: FaceSetup;
  page: Page;
  platform: string;
  /** The Doc as it stands. */
  doc: Doc;
  /** Every value as the save writes it now. */
  values: Record<string, SettingValue>;
  catalogue?: PanelCatalogue | null;
}

/** Whether a value is a whole number, or the text of one, from min to max. */
function wholeIn(value: SettingValue, min: number, max: number): boolean {
  const number = typeof value === 'number' ? value : typeof value === 'string' && /^-?\d+$/.test(value) ? Number(value) : NaN;

  return Number.isInteger(number) && number >= min && number <= max;
}

/** A number an input row's attributes give, such as its maxlength, or null for none. */
function attributeNumber(row: Row, name: string): number | null {
  const value = Number(row.attributes?.[name]);

  return row.attributes?.[name] !== undefined && row.attributes?.[name] !== '' && Number.isFinite(value) ? value : null;
}

/**
 * Whether a row can hold a value from a backup, by the row's own definition on the page: one of a select's
 * choices, a toggle's on or off, a colour, a place a location row reads, or text within a number input's min
 * and max. Text past an input's maxlength is not checked here, since fitted cuts it to the maxlength. A
 * select's choice is compared as text, since a select keeps its value as text and a default as a number. A row
 * type with no rule here takes any value.
 */
function rowHolds(row: Row, value: SettingValue): boolean {
  switch (row.type) {
    case 'select':
      return !row.options || row.options.length === 0 || row.options.some((option) => String(option.value) === String(value));

    case 'toggle':
      return [true, false, 0, 1, '0', '1', 'true', 'false'].includes(value);

    case 'color':
      return wholeIn(value, 0, 0xffffff);

    case 'locationsearch':
      return value === '' || (typeof value === 'string' && readPlace(value) !== null);

    case 'input': {
      const min = attributeNumber(row, 'min');
      const max = attributeNumber(row, 'max');
      const number = Number(value);

      if (typeof value === 'boolean') {
        return false;
      }

      return row.attributes?.type !== 'number' || value === '' || (Number.isFinite(number) && (min === null || number >= min) && (max === null || number <= max));
    }

    default:
      return true;
  }
}

/**
 * A backup's value as its row keeps it: text past an input's maxlength is cut to it, and anything else comes as
 * it is. A watch keeps a char or so past the maxlength, and a page whose box did not enforce it saved text that
 * long, so a real backup can carry one. Cutting it keeps the wearer's text, where leaving it out would lose it
 * on a new phone.
 */
function fitted(rows: Map<string, Row>, key: string, value: SettingValue): SettingValue {
  const row = rows.get(key);
  const most = row && row.type === 'input' ? attributeNumber(row, 'maxlength') : null;

  return most !== null && typeof value === 'string' && value.length > most ? value.slice(0, most) : value;
}

/**
 * Whether a backup's value for a key can go in: what its row holds, or a Look string the read takes as written.
 * A Look string has to be the empty table or tagged and whole records, since the read takes an untagged one,
 * or one with a space in front, as no colours, which would wipe every panel's.
 */
function holds(rows: Map<string, Row>, key: string, value: SettingValue): boolean {
  if (key === LOOK_KEY) {
    return value === '' || value === '0' || (typeof value === 'string' && savedTag(value) !== null && looksLikeAppearance(value));
  }

  const row = rows.get(key);

  return !row || rowHolds(row, value);
}

/** A count with its noun, as "no panels", "1 panel", or "3 panels". */
function count(amount: number, noun: string): string {
  return (amount === 0 ? 'no' : amount) + ' ' + noun + (amount === 1 ? '' : 's');
}

/** Names in a sentence, as "Clock, Weather, and Health". */
function listed(names: string[]): string {
  if (names.length <= 1) {
    return names.join('');
  }

  if (names.length === 2) {
    return names[0] + ' and ' + names[1];
  }

  return names.slice(0, -1).join(', ') + ', and ' + names[names.length - 1];
}

/** The Layouts group's line: what it replaces, and how much the backup holds. */
function layoutsLine(face: FaceSetup, read: Doc): string {
  const plugins = face.data.pluginFirstId !== null;
  const used = read.layouts.filter((layout) => layout.blocks.length > 0).length;

  return (
    'Replaces all five layouts with their roles and themes' +
    (plugins ? ', and the plugin panel library. ' : '. ') +
    'The backup has ' +
    count(used, 'layout') +
    ' in use' +
    (plugins ? ' and ' + count(read.library.filter((panel) => panel.complication === undefined).length, 'plugin panel') + '.' : '.')
  );
}

/** The Look group's line. */
function lookLine(read: Doc): string {
  const coloured = Object.values(read.colors).filter((record) => record && (record.accent !== null || record.value !== null || record.icon !== null || record.subtitle !== null || (record.background ?? null) !== null)).length;

  return 'Replaces every panel colour, header, and border, and the rest of the Look settings. The backup has ' + count(coloured, 'coloured panel') + '.';
}

/** The Settings group's line: how many settings change, and in which sections. */
function settingsLine(page: Page, keys: string[], doc: Doc, read: Doc): string {
  const changed = keys.filter((key) => read.settings[key] !== undefined && String(read.settings[key]) !== String(doc.settings[key]));

  if (changed.length === 0) {
    return 'Matches the settings you have now.';
  }

  const sections = page.sections.filter((section) => section.rows.some((row) => row.key !== undefined && changed.includes(row.key))).map((section) => section.title);
  const where = sections.length > 3 ? count(sections.length, 'section') : listed(sections);

  return (changed.length === 1 ? '1 change' : changed.length + ' changes') + ' in ' + where + '.';
}

/**
 * A backup's read with only what this face and this watch can place. A plugin panel at a size the face does not
 * take goes with every block placing it, since it would sit in the library with nowhere to go. A block naming a
 * panel this watch leaves out, one the face does not have, or one overlapping a block before it goes too, as a
 * pasted layout's does.
 */
function fitImport(face: FaceSetup, doc: Doc, platform: string): { doc: Doc; note: string } {
  const sized = doc.library.filter((panel) => !takesSize(face, panel.size));
  const library = doc.library.filter((panel) => takesSize(face, panel.size));
  const left = { notOnWatch: [] as string[], overlapped: 0, unknown: 0 };
  const layouts = doc.layouts.map((layout) => {
    const fit = fitBlocks(
      face,
      layout.blocks.filter((block) => !block.plugin || library.some((panel) => panel.id === block.plugin)),
      platform
    );

    fit.notOnWatch.forEach((name) => {
      if (!left.notOnWatch.includes(name)) {
        left.notOnWatch.push(name);
      }
    });
    left.overlapped += fit.overlapped;
    left.unknown += fit.unknown;

    return fit.blocks.length === layout.blocks.length ? layout : { ...layout, blocks: fit.blocks };
  });
  const sizeNote = sized.length === 0 ? '' : listed(sized.map((panel) => panel.name)) + (sized.length === 1 ? ' was' : ' were') + ' left out, since ' + sizesLine(face).replace(/\.$/, '') + '.';

  return { doc: { ...doc, layouts, library }, note: [fitNote(left, platform), sizeNote].filter(Boolean).join(' ') };
}

/** What the platforms are called in a note. */
const SHAPES: Record<string, string> = { emery: 'square', gabbro: 'round' };

/**
 * What a backup would change, group by group, before the wearer picks.
 *
 * The backup's values are laid over the values the save writes now and read the way a fresh open reads the
 * phone's settings, so a value from an older page is cleaned up the same way, and a key this page does not
 * know is dropped. A value its row cannot hold, such as a choice a select does not offer, the wrong type, or a
 * Look string the read would take as no colours, is left out too, and a note says how many. Text past an
 * input's maxlength is cut to it. The
 * setting keeps what it has now, and the rest of its group still goes in. The readings handout is cleared under
 * the backup's Layouts, since an imported panel id can name a different panel on this phone, so the read takes
 * each panel's watch number from the backup's own library.
 *
 * @param input The face, the page, the watch, the Doc and its values now, and the plugin catalogue.
 * @param file The backup.
 * @return The plan.
 */
export function planImport(input: PlanInput, file: BackupFile): ImportPlan {
  const { face, page } = input;
  const keys = groupKeys(face, page);
  const merged: Record<string, unknown> = { ...input.values };
  const rows = new Map<string, Row>();
  let left = 0;

  page.sections.forEach((section) => {
    section.rows.forEach((row) => {
      if (row.key && !rows.has(row.key)) {
        rows.set(row.key, row);
      }
    });
  });

  GROUPS.forEach((group) => {
    const values = file.groups[group] || {};

    // only the group's own keys go in, so a backup cannot set the pin, the handout, a hidden store, or a key
    // the page does not draw. an API key row the page draws is not held back here. a value its row cannot
    // hold stays as it is now, and the rest of the group still goes in
    keys[group].forEach((key) => {
      if (values[key] === undefined) {
        return;
      }

      if (!holds(rows, key, values[key])) {
        left++;
        return;
      }

      merged[key] = fitted(rows, key, values[key]);
    });
  });

  if (file.groups.layouts && Object.keys(file.groups.layouts).length > 0) {
    merged.READINGS_PANELS = '';
    merged.READINGS_PANELS_KEPT = '';
  }

  // an older Look string in the backup has its groups split with nothing left off, since importing it is the
  // wearer's own choice, as a colour paste is
  const opened = openDoc(face, page, merged, input.catalogue || null, false).doc;
  const kept = fitImport(face, opened, input.platform);
  const read = kept.doc;
  const has = (group: GroupName) => Object.keys(file.groups[group] || {}).length > 0;
  const lines: Record<GroupName, () => string> = {
    layouts: () => layoutsLine(face, read),
    look: () => lookLine(read),
    settings: () => settingsLine(page, keys.settings, input.doc, read),
  };
  const groups = GROUPS.filter(has).map((group) => ({ group, label: GROUP_LABELS[group], line: lines[group]() }));
  const notes: string[] = [];

  if (file.platform && file.platform !== input.platform && SHAPES[file.platform] && SHAPES[input.platform]) {
    notes.push('This backup was made on a ' + SHAPES[file.platform] + ' watch, so some panels may sit differently on this ' + SHAPES[input.platform] + ' one.');
  }

  if (has('layouts') && kept.note) {
    notes.push(kept.note);
  }

  if (left > 0) {
    notes.push(left === 1 ? '1 value in this backup is not one this page takes, so it was left out and that setting stays as it is.' : left + ' values in this backup are not ones this page takes, so they were left out and those settings stay as they are.');
  }

  if (file.from === 'browser' && has('settings')) {
    notes.push('This backup was made on the settings site, so Settings starts unticked and your places, units, and sources stay as they are.');
  }

  return { file, read, groups, notes };
}

/**
 * The groups the import's summary starts with ticked. A backup made in a browser leaves Settings unticked,
 * since its places, units, and sources are the site's own and not what the watch runs on, so designing on
 * a computer never resets them. The wearer can still tick it.
 *
 * @param plan The plan the summary shows.
 * @return The groups to tick.
 */
export function startTicked(plan: ImportPlan): GroupName[] {
  return plan.groups.map((each) => each.group).filter((group) => plan.file.from !== 'browser' || group !== 'settings');
}

/**
 * The Doc once the picked groups are taken from the backup. Only those groups change, and the pin stays as
 * it is.
 *
 * A backup that would save exactly what the page saves now hands the same Doc back, so the store pushes no
 * undo step and sends no save. The two are compared by what they write rather than field by field, since a
 * read gives every placed panel a fresh id.
 *
 * @param face The face.
 * @param page The page as the phone folded it.
 * @param doc The Doc as it stands.
 * @param plan The plan the summary showed.
 * @param picked The groups the wearer ticked.
 * @param last The handout the next save starts from, so both sides number the plugin panels alike.
 * @return The new Doc, or the same one when nothing was picked or nothing would change.
 */
export function applyImport(face: FaceSetup, page: Page, doc: Doc, plan: ImportPlan, picked: GroupName[], last: SlotAssignment | null = null): Doc {
  const taking = plan.groups.map((each) => each.group).filter((group) => picked.includes(group));

  if (taking.length === 0) {
    return doc;
  }

  const keys = groupKeys(face, page);
  const read = plan.read;
  const settings = { ...doc.settings };
  let next: Doc = { ...doc, settings };

  taking.forEach((group) => {
    keys[group].forEach((key) => {
      if (read.settings[key] !== undefined) {
        settings[key] = read.settings[key];
      }
    });

    if (group === 'layouts') {
      next = { ...next, layouts: read.layouts, day: read.day, night: read.night, quiet: read.quiet, library: read.library };
    }

    if (group === 'look') {
      next = { ...next, colors: read.colors, headerless: read.headerless, borderless: read.borderless };
    }
  });

  return sameValues(writeValues(face, next, last).values, writeValues(face, doc, last).values) ? doc : next;
}

/** Whether two saves write the same value for every key, compared as text, since a select keeps its value as text. */
function sameValues(first: Record<string, SettingValue>, second: Record<string, SettingValue>): boolean {
  const keys = unique([...Object.keys(first), ...Object.keys(second)]);

  return keys.every((key) => first[key] !== undefined && second[key] !== undefined && String(first[key]) === String(second[key]));
}

/**
 * The toast's line once an import has gone in.
 *
 * @param picked The groups taken, in the summary's order.
 * @return The line.
 */
export function importedNote(picked: GroupName[]): string {
  return 'Imported ' + listed(GROUPS.filter((group) => picked.includes(group)).map((group) => GROUP_LABELS[group]));
}
