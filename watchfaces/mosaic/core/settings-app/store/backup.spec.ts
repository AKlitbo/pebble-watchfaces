/**
 * Specs for the full backup's export and import.
 *
 * A backup is the wearer's only way to carry everything to another phone or back after a reset, so a round
 * trip has to lose nothing, and an import has to change only the groups the wearer ticked. A text from another
 * face, a newer page, or with layouts or a library that does not read is turned away whole, since half an
 * import is worse than none. What belongs to this phone (the pin, the readings handout, and each complication
 * panel's pick) never goes out or comes back in.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../gridlock/src/settings-app/main';
import { face as sidereel } from '../../../sidereel/src/settings-app/main';
import config from '../../../gridlock/src/pkjs/config';
import sidereelConfig from '../../../sidereel/src/pkjs/config';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import { readPage } from '../../../paf/plugins/settings/app/rows/page';
import { KEPT_TYPES } from '../mosaic/sections';
import { writeValues } from './codec';
import { applySetting, isShellChange } from '../../../paf/plugins/settings/app/store/doc';
import type { ShellChange } from '../../../paf/plugins/settings/app/store/doc';
import { applyChange } from './doc';
import type { Change, MosaicDoc } from './doc';
import { makeReducer, startState } from './store';
import { LIBRARY_MAX, checkPanel } from '../../../paf/ts/readings/plugin-panels';
import type { PanelDef } from '../../../paf/ts/readings/plugin-panels';
import { BACKUP_BYTES_MAX, BACKUP_FORMAT, LIBRARY_BYTES_MAX, NOT_A_BACKUP, PANELS_NOT_A_BACKUP, applyImport, backupApp, exportBackup, planImport, readBackup, startTicked } from './backup';
import type { BackupFile, GroupName } from './backup';
import { readDoc } from '../testing/fixtures';

const page = readPage(config as ClayConfigItem[], 'emery', KEPT_TYPES);
const sidereelPage = readPage(sidereelConfig as ClayConfigItem[], 'emery', KEPT_TYPES);

/** A Plugin panel following complication 2. */
const HOME = { id: 'p1', name: 'Home', size: '1x2' as const, style: 'big' as const, header: 'name' as const, ownText: '', colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' }, complication: 2 };

/** A whole Doc with one change made, a settings row's or mosaic's. */
function edit(doc: MosaicDoc, change: Change | ShellChange): MosaicDoc {
  return isShellChange(change) ? applySetting(doc, change).doc : { ...doc, face: applyChange(face, doc.face, change).doc };
}

/** A Doc a wearer has worked on: a plugin panel placed on the day layout, a renamed layout, a coloured panel, a header off, and a setting changed. */
function workedDoc(): MosaicDoc {
  let doc = readDoc(face, page, {});

  doc = edit(doc, { type: 'clear', layout: doc.face.day });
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
function valuesOf(doc: MosaicDoc): Record<string, string | number | boolean> {
  return writeValues(face, doc).values;
}

/** Exports a Doc and reads the text back, as a wearer copying and pasting it would. */
function roundTrip(doc: MosaicDoc, values: Record<string, string | number | boolean> = valuesOf(doc)): BackupFile {
  const text = exportBackup({ face, page, platform: 'emery', values });
  const read = readBackup(text, face);

  if (!read.file) {
    throw new Error(read.error);
  }

  return read.file;
}

/** Imports a file onto a Doc with the given groups ticked. */
function imported(onto: MosaicDoc, file: BackupFile, picked: GroupName[]): MosaicDoc {
  const plan = planImport({ face, page, platform: 'emery', doc: onto, values: valuesOf(onto) }, file);

  return applyImport(face, page, onto, plan, picked);
}

/** A text that reads as a backup, with one part of it changed. */
function backupText(change: (file: Record<string, unknown>) => void): string {
  const file = JSON.parse(exportBackup({ face, page, platform: 'emery', values: valuesOf(workedDoc()) }));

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
  /** A stray paste such as a layout string must never be read as a backup and wipe the page. */
  test.each([
    ['not JSON', 'Work,0,0,2,2;'],
    ['another format', JSON.stringify({ format: 'pebble-other-text', version: 1, groups: {} })],
    ['no groups', JSON.stringify({ format: BACKUP_FORMAT, version: 1, app: backupApp(face), groups: {} })],
  ])('refuses %s as not a backup', (_name, text) => {
    const result = readBackup(text, face);

    expect(result.error).toBe(NOT_A_BACKUP);
  });

  /** A newer page can write keys or shapes this one misreads, so the wearer is told to update instead. */
  test('refuses a newer format and says to update', () => {
    const text = backupText((file) => {
      file.version = 2;
    });

    const result = readBackup(text, face);

    expect(result.error).toBe('This backup was made by a newer Gridlock. Update Gridlock on your phone, then import it again.');
  });

  /** Panels pasted here were only told they were not a backup, with no word of where they do go. */
  test('points plugin panels to Import Panels', () => {
    const text = JSON.stringify({ format: 'pebble-plugin-panels', version: 1, panels: [] });

    const result = readBackup(text, face);

    expect(result.error).toBe(PANELS_NOT_A_BACKUP);
  });

  /** A test build goes by the same name under its own uuid, and "from Sidereel, not Sidereel" made no sense. */
  test('refuses another build of the same face in words that tell them apart', () => {
    const text = backupText((file) => {
      file.app = { uuid: '00000000-0000-4000-8000-000000000000', name: 'Gridlock' };
    });

    const result = readBackup(text, face);

    expect(result.error).toBe('This backup is from a different build of Gridlock, so nothing was imported. Make a backup in this build and import that.');
  });

  /** A layout finds its panel by id, so two panels under one id were placed, edited, and deleted as one. */
  test('refuses a library with two panels under one id', () => {
    const text = backupText((file) => {
      layoutsOf(file).READINGS_PANEL_LIBRARY = JSON.stringify({ format: 'pebble-plugin-panels', version: 1, panels: [HOME, { ...HOME, name: 'Away' }] });
    });

    const result = readBackup(text, face);

    expect(result.error).toBe('Two plugin panels in this backup share an id, so nothing was imported. Export a fresh backup and paste that.');
  });

  /** Sidereel's module ids name different panels on Gridlock, so its layouts would come in as nonsense. */
  test('refuses another face and names it', () => {
    const text = exportBackup({ face: sidereel, page, platform: 'emery', values: { CLOCK_TIME_FORMAT: '1' } });

    const result = readBackup(text, face);

    expect(result.error).toBe('This backup is from Sidereel, not Gridlock. Import it in the settings of the watchface it came from.');
  });

  /** The layouts name their plugin panels by number, so layouts without a library that reads would drop every plugin panel. */
  test('refuses a plugin panel library that does not read', () => {
    const text = backupText((file) => {
      layoutsOf(file).READINGS_PANEL_LIBRARY = '{"panels": nope';
    });

    const result = readBackup(text, face);

    expect(result.error).toBe('The plugin panels in this backup do not read, so nothing was imported. Export a fresh backup and paste that.');
  });

  /** Layouts whose library is missing would read their plugin panels against an empty library and drop every one. */
  test('refuses layouts that came without their plugin panels', () => {
    const text = backupText((file) => {
      delete layoutsOf(file).READINGS_PANEL_LIBRARY;
    });

    const result = readBackup(text, face);

    expect(result.error).toBe('The layouts in this backup came without their plugin panels, so nothing was imported. Export a fresh backup and paste that.');
  });

  /** A library in a newer panels format can hold fields this face would drop, as the panel import refuses one. */
  test('refuses a plugin panel library in a newer panels version', () => {
    const text = backupText((file) => {
      layoutsOf(file).READINGS_PANEL_LIBRARY = JSON.stringify({ format: 'pebble-plugin-panels', version: 9, panels: [] });
    });

    const result = readBackup(text, face);

    expect(result.error).toBe('The plugin panels in this backup come from a newer Gridlock. Update Gridlock on your phone, then import it again.');
  });

  /**
   * A backup's library of 300 panels went in whole while Import Panels refused the same text, so a backup could
   * fill the library past what the page lets it hold.
   */
  test.each([
    ['more panels than a library holds', { panels: Array.from({ length: LIBRARY_MAX + 1 }, (_, index) => ({ ...HOME, id: 'p' + (index + 1), name: 'Home ' + index })) }, 'This backup has 49 plugin panels, but the library holds up to 48, so nothing was imported.'],
    ['more bytes than a library holds', { panels: [{ ...HOME, name: 'x'.repeat(LIBRARY_BYTES_MAX) }] }, 'The plugin panels in this backup run past 48 KB, more than a library holds, so nothing was imported.'],
  ])('refuses a plugin panel library with %s', (_name, library, words) => {
    const text = backupText((file) => {
      layoutsOf(file).READINGS_PANEL_LIBRARY = JSON.stringify({ format: 'pebble-plugin-panels', version: 1, ...library });
    });

    const result = readBackup(text, face);

    expect(result.error).toBe(words);
  });

  /** A 6 MB paste read like any backup, so the page sat busy reading and planning a text no backup could be. */
  test('refuses a text past the most a backup holds', () => {
    const text = backupText((file) => {
      file.padding = 'x'.repeat(BACKUP_BYTES_MAX);
    });

    const result = readBackup(text, face);

    expect(result.error).toBe('This text runs past 128 KB, more than any backup holds, so nothing was imported. Copy the backup again and paste only that.');
  });

  /**
   * The caps must never turn away a backup the page made. A full library of the biggest panels the editor lets a
   * wearer make, every text at its byte limit, has to read.
   */
  test('reads a backup with a full library of the biggest panels', () => {
    const wide = (bytes: number) => 'あ'.repeat(Math.floor(bytes / 3));
    const biggest = (index: number): PanelDef => ({
      id: 'p' + (index + 1),
      number: index + 1,
      name: wide(30) + String(index).padStart(2, '0'),
      size: '2x4',
      style: 'rows',
      header: 'own',
      ownText: wide(16),
      colours: { accent: '#00AA55', value: '#00AA55', icon: '#00AA55', sub: '#00AA55', background: '#00AA55' },
      border: false,
      from: { plugin: { uuid: '77e6eeb3-340a-46f8-ba39-5e2000b6fce3', name: wide(32) }, source: wide(24) + '/' + wide(24), instance: { id: 'i'.repeat(64), label: wide(32) }, fields: [wide(32), wide(30) + 'b', wide(30) + 'c'] },
      gauges: [0, 1, 2].map(() => ({ mode: 'goal' as const, goal: 99999.9, word: 'limit' as const })),
    });
    const panels = Array.from({ length: LIBRARY_MAX }, (_, index) => biggest(index));
    const values = { ...valuesOf(workedDoc()), READINGS_PANEL_LIBRARY: JSON.stringify({ format: 'pebble-plugin-panels', version: 1, panels }) };
    const text = exportBackup({ face, page, platform: 'emery', values });

    const result = readBackup(text, face);

    expect([panels.every((panel) => checkPanel(panel).length === 0), result.error]).toEqual([true, undefined]);
  });

  /** A layout library that does not read would come in as five blank layouts. */
  test('refuses layouts that do not read', () => {
    const text = backupText((file) => {
      layoutsOf(file).LAYOUT_SLOTS = 'oops';
    });

    const result = readBackup(text, face);

    expect(result.error).toBe('The layouts in this backup do not read, so nothing was imported. Export a fresh backup and paste that.');
  });
});

describe('picking groups', () => {
  /** A wearer taking only another phone's settings must keep their own layouts and colours. */
  test('changes only the settings when only Settings is ticked', () => {
    const before = readDoc(face, page, {});
    const file = roundTrip(workedDoc());

    const result = imported(before, file, ['settings']);

    expect([result.face.layouts, result.face.library, result.face.colors, result.face.headerless, result.settings.CLOCK_TIME_FORMAT]).toEqual([before.face.layouts, before.face.library, before.face.colors, before.face.headerless, '1']);
  });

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

  /** One Apply has to come back with one Undo, or the wearer steps through half an import. */
  test('is one undo step in the store', () => {
    const doc = readDoc(face, page, {});
    const reduce = makeReducer(face);
    const next = imported(doc, roundTrip(workedDoc()), ['layouts', 'look', 'settings']);
    const state = reduce(startState(doc), { type: 'importBackup', doc: next, note: 'Imported Layouts, Look, and Settings', fresh: true });

    const result = reduce(state, { type: 'undo' });

    expect([state.history.now === next, state.toast, result.history.now === doc]).toEqual([true, { text: 'Imported Layouts, Look, and Settings', undo: true }, true]);
  });

  /** An import that changes nothing must leave no undo step and no toast offering to undo nothing. */
  test('leaves the store alone for an import that hands back the same Doc', () => {
    const doc = readDoc(face, page, {});
    const reduce = makeReducer(face);
    const state = startState(doc);

    const result = reduce(state, { type: 'importBackup', doc, note: 'Imported Settings', fresh: false });

    expect(result).toBe(state);
  });
});

describe('values a row cannot hold', () => {
  /**
   * A backup's values went in unchecked. A choice a select does not offer or a select given true was saved and
   * sent to the watch, and the selects showed blank. A cut short Look string wiped every panel colour. Each is
   * left out with a note saying how many, text past an input's maxlength is cut to it, and the rest of the group
   * goes in.
   */
  test('leaves out what its row cannot hold and takes the rest of the group', () => {
    const text = backupText((file) => {
      const groups = file.groups as Record<string, Record<string, unknown>>;

      groups.settings.CLOCK_TIME_FORMAT = 'zz';
      groups.settings.HEALTH_GOAL_STEPS = -999999;
      groups.settings.CLOCK_HOURLY_VIBE = true;
      groups.settings.HEALTH_GOAL_VIBE_CUSTOM = '1'.repeat(121);
      groups.settings.CLOCK_WEEK_START = '1';
      groups.look.APPEARANCE_CUSTOM_COLORS = '~7Cw8P|';
    });
    const onto = readDoc(face, page, {});
    const plan = planImport({ face, page, platform: 'emery', doc: onto, values: valuesOf(onto) }, readBackup(text, face).file as BackupFile);

    const result = applyImport(face, page, onto, plan, ['settings', 'look']);

    const kept = ['CLOCK_TIME_FORMAT', 'HEALTH_GOAL_STEPS', 'CLOCK_HOURLY_VIBE'].map((key) => result.settings[key] === onto.settings[key]);

    expect([kept, result.settings.CLOCK_WEEK_START, result.settings.HEALTH_GOAL_VIBE_CUSTOM, result.face.colors, plan.notes]).toEqual([
      [true, true, true],
      '1',
      '1'.repeat(120),
      onto.face.colors,
      ['4 values in this backup are not ones this page takes, so they were left out and those settings stay as they are.'],
    ]);
  });
});

describe('a backup\'s Look string', () => {
  /** The read takes an untagged Look string, or one with a space in front, as no colours, so taking it wiped every panel's. */
  test.each([' ~6Cw8P.|', '~......Cw....'])('leaves out %j and keeps the colours as they are', (colours) => {
    const onto = workedDoc();
    const text = backupText((file) => {
      (file.groups as Record<string, Record<string, unknown>>).look.APPEARANCE_CUSTOM_COLORS = colours;
    });
    const plan = planImport({ face, page, platform: 'emery', doc: onto, values: valuesOf(onto) }, readBackup(text, face).file as BackupFile);

    const result = applyImport(face, page, onto, plan, ['look']);

    expect([result.face.colors, plan.notes.length]).toEqual([onto.face.colors, 1]);
  });
});

describe('what a backup leaves out', () => {
  /** The pin, the handout, and each pick belong to this phone, and a backup carrying them would mix up which reading shows where. */
  test('never writes the pin, the readings handout, or the pick stamps', () => {
    const stamped = edit(workedDoc(), { type: 'savePanel', panel: { ...HOME, madeFor: { category: 'health', item: 'steps', index: 0, property: 'value', value: 'Health: Steps' } } });
    const values = valuesOf({ ...stamped, face: { ...stamped.face, pin: true } });

    const result = exportBackup({ face, page, platform: 'emery', values });

    // the save itself carries all four, so the backup is what leaves them out
    expect([String(values.LAYOUT_PIN), String(values.READINGS_PANEL_LIBRARY).includes('madeFor'), 'READINGS_PANELS' in values, 'READINGS_PANELS_KEPT' in values]).toEqual(['1', true, true, true]);
    expect([result.includes('LAYOUT_PIN'), result.includes('"READINGS_PANELS"'), result.includes('READINGS_PANELS_KEPT'), result.includes('madeFor')]).toEqual([false, false, false, false]);
  });

  /** A hand edited backup must not reach the pin or a hidden store through a group. */
  test('never takes the pin or the handout from a backup', () => {
    const doc = readDoc(face, page, {});
    const file = roundTrip(workedDoc());
    const sneaky: BackupFile = { ...file, groups: { ...file.groups, settings: { ...file.groups.settings, LAYOUT_PIN: '1', READINGS_PANELS: 'zz' } } };

    const result = imported(doc, sneaky, ['layouts', 'look', 'settings']);

    expect([result.face.pin, result.settings.LAYOUT_PIN, result.settings.READINGS_PANELS]).toEqual([false, undefined, undefined]);
  });
});

describe('a backup made on the settings site', () => {
  /** The ticks the summary starts with for a backup made in a browser or on the phone. */
  function ticked(from: 'browser' | 'phone' | undefined): GroupName[] {
    const doc = workedDoc();
    const file = JSON.parse(exportBackup({ face, page, platform: 'emery', values: valuesOf(doc), from }));

    if (from === undefined) {
      delete file.from;
    }

    const read = readBackup(JSON.stringify(file), face);

    return startTicked(planImport({ face, page, platform: 'emery', doc: readDoc(face, page, {}), values: valuesOf(readDoc(face, page, {})) }, read.file as BackupFile));
  }

  /** The site's places, units, and weather source are its own, so a design brought over must not reset the watch's. */
  test('starts with Settings unticked', () => {
    const result = ticked('browser');

    expect(result).toEqual(['layouts', 'look']);
  });

  /** A backup from a phone carries everything the wearer had, so moving to a new phone takes it all by default. */
  test('starts a phone backup with every group ticked', () => {
    const result = ticked('phone');

    expect(result).toEqual(['layouts', 'look', 'settings']);
  });

  /** A backup written before it said where it came from is one the phone made. */
  test('reads a backup that does not say where it came from as the phone', () => {
    const result = ticked(undefined);

    expect(result).toEqual(['layouts', 'look', 'settings']);
  });
});

describe('what a backup brings to this face and this watch', () => {
  /** Sidereel has no Big Wide, so a panel at that size sat in its library with + Place greyed on an empty watch. */
  test('leaves out a plugin panel at a size the face does not take, and says so', () => {
    const doc = readDoc(sidereel, sidereelPage, {});
    const values = writeValues(sidereel, doc).values;
    const file = JSON.parse(exportBackup({ face: sidereel, page: sidereelPage, platform: 'emery', values }));

    file.groups.layouts.READINGS_PANEL_LIBRARY = JSON.stringify({ format: 'pebble-plugin-panels', version: 1, panels: [{ ...HOME, id: 'p2', name: 'Wide One', size: '2x4' }, HOME] });
    const read = readBackup(JSON.stringify(file), sidereel);

    const result = planImport({ face: sidereel, page: sidereelPage, platform: 'emery', doc, values }, read.file as BackupFile);

    expect([result.read.face.library.map((panel) => panel.name), result.notes]).toEqual([['Home'], ['Wide One was left out, since Sidereel takes Small and Big only.']]);
  });

  /** The round watch has no heart rate sensor, so an emery backup brought Heart Rate in as an empty dashed box. */
  test('leaves out a panel the round watch does not show, and names it', () => {
    let made = readDoc(face, page, {});

    made = edit(made, { type: 'clear', layout: made.face.day });
    made = edit(made, { type: 'place', layout: made.face.day, tile: { kind: 'module', module: 5, size: '1x2' }, row: 0, col: 0 });

    const file = roundTrip(made);
    const onto = readDoc(face, page, {});

    const result = planImport({ face, page, platform: 'gabbro', doc: onto, values: valuesOf(onto) }, file);

    expect([result.read.face.layouts[result.read.face.day].blocks.map((block) => block.module), result.notes.includes("Heart Rate isn't on the round watch, so it was left out.")]).toEqual([[], true]);
  });

  /** Complication variations live in the library too, so three of them read as plugin panels the wearer never made. */
  test('counts only the wearer\'s own plugin panels in the Layouts line', () => {
    const file = roundTrip(workedDoc());
    const onto = readDoc(face, page, {});

    const result = planImport({ face, page, platform: 'emery', doc: onto, values: valuesOf(onto) }, file);

    expect(result.groups.find((group) => group.group === 'layouts')?.line).toContain('and no plugin panels.');
  });
});
