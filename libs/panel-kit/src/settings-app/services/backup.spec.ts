/**
 * Specs for panel-kit's side of the full backup.
 *
 * A backup is the wearer's only way to carry everything to another phone or back after a reset, so a round
 * trip of panel-kit's layouts, panels, and colours has to lose nothing, and Look has to take only the colours,
 * headers, and borders. Layouts that do not read are turned away whole, since half an import is worse than
 * none. What belongs to this phone (the pin, the readings handout, and each complication panel's pick) never
 * goes out. The shell's own reading, ticking, and refusals are pinned in the framework.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../../../watchfaces/gridlock/src/settings-app/face';
import { face as sidereel } from '../../../../../watchfaces/sidereel/src/settings-app/face';
import config from '../../../../../watchfaces/gridlock/src/pkjs/config';
import sidereelConfig from '../../../../../watchfaces/sidereel/src/pkjs/config';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import { readPage } from '../../../paf/plugins/settings/app/rows/page';
import { KEPT_TYPES } from '../app.sections';
import { applySetting, isShellChange } from '../../../paf/plugins/settings/app/store/doc';
import type { ShellChange } from '../../../paf/plugins/settings/app/store/doc';
import { BACKUP_BYTES_MAX, applyImport, backupApp, backupWith, exportBackup, planImport, readBackup } from '../../../paf/plugins/settings/app/backup/backup';
import type { BackupFile, FullBackup } from '../../../paf/plugins/settings/app/backup/backup';
import type { FaceSetup } from '../models/face.models';
import { panelKitModel } from './store/panel-kit-model';
import { applyChange } from './store/doc';
import type { Change, PanelKitDoc, PanelKitFace } from './store/doc';
import { readDoc, writeValues } from '../testing/fixtures';

const page = readPage(config as ClayConfigItem[], 'emery', KEPT_TYPES);
const sidereelPage = readPage(sidereelConfig as ClayConfigItem[], 'emery', KEPT_TYPES);

/** A face's backup with the write its model saves with, as the Backup card runs it. */
function backupOf(of: FaceSetup): FullBackup<PanelKitFace> {
  const model = panelKitModel(of);

  return backupWith(model.backup, model);
}

const BACKUP = backupOf(face);

/** A Plugin panel following complication 2. */
const HOME = { id: 'p1', name: 'Home', size: '1x2' as const, style: 'big' as const, header: 'name' as const, ownText: '', colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' }, complication: 2 };

/** A whole Doc with one change made, a settings row's or panel-kit's. */
function edit(doc: PanelKitDoc, change: Change | ShellChange): PanelKitDoc {
  return isShellChange(change) ? applySetting(doc, change).doc : { ...doc, face: applyChange(face, doc.face, change).doc };
}

/** A Doc a wearer has worked on: a plugin panel placed on the day layout, a renamed layout, a coloured panel, a header off, and a setting changed. */
function workedDoc(): PanelKitDoc {
  let doc = readDoc(face, page, {});

  doc = edit(doc, { type: 'clearAll', layout: doc.face.day });
  doc = edit(doc, { type: 'savePanel', panel: HOME });
  doc = edit(doc, { type: 'place', layout: doc.face.day, tile: { kind: 'plugin', panel: 'p1' }, row: 0, col: 0 });
  doc = edit(doc, { type: 'place', layout: doc.face.day, tile: { kind: 'module', module: 3, size: '2x2' }, row: 1, col: 0 });
  doc = edit(doc, { type: 'rename', layout: doc.face.day, name: 'Work' });
  doc = edit(doc, { type: 'theme', layout: 1, theme: 3 });
  doc = edit(doc, { type: 'role', role: 'night', layout: 1 });
  doc = edit(doc, { type: 'colours', module: 3, record: { accent: 0xc3, value: null, icon: 0xf0, subtitle: null } });
  doc = edit(doc, { type: 'flag', module: 3, size: '2x2', flag: 'header', on: false });
  doc = edit(doc, { type: 'setting', key: 'CLOCK_TIME_FORMAT', value: '1' });

  return doc;
}

/** The values a save writes for a Doc, which is what a backup is made from and what an import has to match. */
function valuesOf(doc: PanelKitDoc): Record<string, string | number | boolean> {
  return writeValues(face, doc).values;
}

/** Exports a Doc's values as a backup's text. */
function exported(values: Record<string, string | number | boolean>): string {
  return exportBackup(BACKUP, { app: backupApp(face.name, face.uuid), page, platform: 'emery', values });
}

/** Reads a backup's text, as the Backup card does. */
function read(text: string) {
  return readBackup(BACKUP, text, backupApp(face.name, face.uuid), BACKUP_BYTES_MAX);
}

/** Exports a Doc and reads the text back, as a wearer copying and pasting it would. */
function roundTrip(doc: PanelKitDoc, values: Record<string, string | number | boolean> = valuesOf(doc)): BackupFile {
  const taken = read(exported(values));

  if (!taken.file) {
    throw new Error(taken.error);
  }

  return taken.file;
}

/** What a backup would change on a Doc. */
function planOn(onto: PanelKitDoc, file: BackupFile) {
  return planImport(BACKUP, { page, platform: 'emery', doc: onto, values: valuesOf(onto) }, file);
}

/** Imports a file onto a Doc with the given groups ticked. */
function imported(onto: PanelKitDoc, file: BackupFile, picked: string[]): PanelKitDoc {
  return applyImport(BACKUP, page, onto, planOn(onto, file), picked);
}

/** A text that reads as a backup, with one part of it changed. */
function backupText(change: (file: Record<string, unknown>) => void): string {
  const file = JSON.parse(exported(valuesOf(workedDoc())));

  change(file);

  return JSON.stringify(file);
}

/** The Layouts group of a backup text, to change one key of it. */
function layoutsOf(file: Record<string, unknown>): Record<string, unknown> {
  return (file.groups as Record<string, Record<string, unknown>>).layouts;
}

describe('a backup round trip', () => {
  /** Anything lost on the way through is a layout, a colour, or a setting the wearer has to rebuild by hand on the new phone. */
  test('puts back every layout, panel, colour, and setting it carries', () => {
    const before = workedDoc();
    const had = valuesOf(before);
    const fresh = readDoc(face, page, {});

    const result = valuesOf(imported(fresh, roundTrip(before), ['layouts', 'look', 'settings']));

    expect([result.LAYOUT_SLOTS, result.READINGS_PANEL_LIBRARY, result.APPEARANCE_CUSTOM_COLORS, result.CLOCK_TIME_FORMAT, result.LAYOUT, result.LAYOUT_NIGHT]).toEqual([
      had.LAYOUT_SLOTS,
      had.READINGS_PANEL_LIBRARY,
      had.APPEARANCE_CUSTOM_COLORS,
      '1',
      had.LAYOUT,
      had.LAYOUT_NIGHT,
    ]);
  });

  /** A backup pasted onto the settings it came from must change nothing, so it pushes no undo step and sends no save. */
  test('hands back the same Doc when imported onto the settings it was made from', () => {
    const doc = workedDoc();

    const result = imported(doc, roundTrip(doc), ['layouts', 'look', 'settings']);

    expect(result).toBe(doc);
  });

  /**
   * A backup with no plugin panels leaves the library empty, and a fresh read of an empty library rebuilds it from
   * the phone's kept text for each plugin number its layouts name. Without the kept text cleared, this phone's
   * panel would come back on the backup's layout in place of the one the backup dropped.
   */
  test('leaves the library empty when a backup with no plugin panels replaces placed ones', () => {
    const onto = workedDoc();
    const file = roundTrip(onto);
    const bare: BackupFile = { ...file, groups: { ...file.groups, layouts: { ...file.groups.layouts, READINGS_PANEL_LIBRARY: JSON.stringify({ format: 'pebble-plugin-panels', version: 1, panels: [] }) } } };

    const result = imported(onto, bare, ['layouts']);

    expect([String(valuesOf(onto).READINGS_PANELS_KEPT) !== '', result.face.library, result.face.layouts[result.face.day].blocks.some((block) => block.plugin)]).toEqual([true, [], false]);
  });
});

describe('readBackup', () => {
  /** A layout library that does not read would come in as five blank layouts. */
  test('refuses layouts that do not read', () => {
    const text = backupText((file) => {
      layoutsOf(file).LAYOUT_SLOTS = 'oops';
    });

    const result = read(text).error;

    expect(result).toBe('The layouts in this backup do not read, so nothing was imported. Export a fresh backup and paste that.');
  });
});

describe('picking groups', () => {
  /** Taking only the look must leave the layouts, the panels, and the clock as the wearer has them. */
  test('changes only the colours, headers, and borders when only Look is ticked', () => {
    const before = readDoc(face, page, {});
    const worked = workedDoc();
    const file = roundTrip(worked);

    const result = imported(before, file, ['look']);

    expect([result.face.layouts, result.face.library, result.settings, result.face.colors, result.face.headerless]).toEqual([before.face.layouts, before.face.library, before.settings, worked.face.colors, worked.face.headerless]);
  });

  /**
   * A backup from a released page keeps the Weather group's colours on its head, and the layouts it brings put
   * Weather on a theme other than Custom. The wearer picked the import, so every panel of the group comes in
   * coloured, as a colour paste does, rather than the colours coming off with no Bring Back.
   */
  test('splits an older Look string\'s groups with nothing left off', () => {
    const before = readDoc(face, page, {});
    const file = roundTrip(workedDoc(), { ...valuesOf(workedDoc()), APPEARANCE_CUSTOM_COLORS: '~4Dw...|' });

    const result = imported(before, file, ['layouts', 'look']).face.colors;

    expect(result).toEqual({ 3: { accent: 0xf0, value: null, icon: null, subtitle: null }, 27: { accent: 0xf0, value: null, icon: null, subtitle: null } });
  });
});

describe('a backup\'s Look string', () => {
  /** The read takes an untagged Look string, or one with a space in front, as no colours, so taking it wiped every panel's. */
  test.each([' ~6Cw8P.|', '~......Cw....'])('leaves out %j and keeps the colours as they are', (colours) => {
    const onto = workedDoc();
    const text = backupText((file) => {
      (file.groups as Record<string, Record<string, unknown>>).look.APPEARANCE_CUSTOM_COLORS = colours;
    });
    const plan = planOn(onto, read(text).file as BackupFile);

    const result = applyImport(BACKUP, page, onto, plan, ['look']);

    expect([result.face.colors, plan.notes.length]).toEqual([onto.face.colors, 1]);
  });
});

describe('what a backup leaves out', () => {
  /** The pin, the handout, and each pick belong to this phone, and a backup carrying them would mix up which reading shows where. */
  test('never writes the pin, the readings handout, or the pick stamps', () => {
    const stamped = edit(workedDoc(), { type: 'savePanel', panel: { ...HOME, madeFor: { category: 'health', item: 'steps', index: 0, property: 'value', value: 'Health: Steps' } } });
    const values = valuesOf({ ...stamped, face: { ...stamped.face, pin: true } });

    const result = exported(values);

    // the save itself carries all four, so the backup is what leaves them out
    expect([String(values.LAYOUT_PIN), String(values.READINGS_PANEL_LIBRARY).includes('madeFor'), 'READINGS_PANELS' in values, 'READINGS_PANELS_KEPT' in values]).toEqual(['1', true, true, true]);
    expect([result.includes('LAYOUT_PIN'), result.includes('"READINGS_PANELS"'), result.includes('READINGS_PANELS_KEPT'), result.includes('madeFor')]).toEqual([false, false, false, false]);
  });
});

describe('what a backup brings to this face and this watch', () => {
  /** Sidereel has no Big Wide, so a panel at that size sat in its library with + Place greyed on an empty watch. */
  test('leaves out a plugin panel at a size the face does not take, and says so', () => {
    const doc = readDoc(sidereel, sidereelPage, {});
    const values = writeValues(sidereel, doc).values;
    const backup = backupOf(sidereel);
    const file = JSON.parse(exportBackup(backup, { app: backupApp(sidereel.name, sidereel.uuid), page: sidereelPage, platform: 'emery', values }));

    file.groups.layouts.READINGS_PANEL_LIBRARY = JSON.stringify({ format: 'pebble-plugin-panels', version: 1, panels: [{ ...HOME, id: 'p2', name: 'Wide One', size: '2x4' }, HOME] });
    const taken = readBackup(backup, JSON.stringify(file), backupApp(sidereel.name, sidereel.uuid), BACKUP_BYTES_MAX);

    const result = planImport(backup, { page: sidereelPage, platform: 'emery', doc, values }, taken.file as BackupFile);

    expect([result.read.face.library.map((panel) => panel.name), result.notes]).toEqual([['Home'], ['Wide One was left out, since Sidereel takes Small and Big only.']]);
  });

  /** The round watch has no heart rate sensor, so an emery backup brought Heart Rate in as an empty dashed box. */
  test('leaves out a panel the round watch does not show, and names it', () => {
    let made = readDoc(face, page, {});

    made = edit(made, { type: 'clearAll', layout: made.face.day });
    made = edit(made, { type: 'place', layout: made.face.day, tile: { kind: 'module', module: 5, size: '1x2' }, row: 0, col: 0 });

    const file = roundTrip(made);
    const onto = readDoc(face, page, {});

    const result = planImport(BACKUP, { page, platform: 'gabbro', doc: onto, values: valuesOf(onto) }, file);

    expect([result.read.face.layouts[result.read.face.day].blocks.map((block) => block.module), result.notes.includes("Heart Rate isn't on the round watch, so it was left out.")]).toEqual([[], true]);
  });

  /** Complication variations live in the library too, so three of them read as plugin panels the wearer never made. */
  test('counts only the wearer\'s own plugin panels in the Layouts line', () => {
    const file = roundTrip(workedDoc());
    const onto = readDoc(face, page, {});

    const result = planOn(onto, file);

    expect(result.groups.find((group) => group.group === 'layouts')?.line).toContain('and no plugin panels.');
  });
});
