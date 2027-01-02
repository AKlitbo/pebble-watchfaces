/**
 * Specs for reading the phone's settings into the Doc and writing them back.
 *
 * A wearer moving from the Clay page to the app must lose nothing, so what the Clay page saved has to
 * come back out unchanged. A reinstall has to rebuild the five layouts from what the watch wears, and
 * a plugin panel's watch number has to tie its block to its library entry both ways.
 *
 * A layout from the old Custom theme has to stay written as Custom, since the watch shows an old Look string's
 * colours only there until the first save reaches it, and the Look string has to wait with the layouts on a save
 * that leaves them out.
 *
 * The Look string keeps each panel's own colours. It has to read back the same so an unchanged Doc writes nothing
 * new, and carry only the face's own panels, since the watch cuts what runs past its room and a cut string never
 * matches on the way back.
 *
 * A text box the phone keeps nothing for has to sit in the Doc empty. The phone lays a save over what it keeps,
 * so a box missing from the Doc an undo goes back to would leave the typed value on the watch.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../../../../watchfaces/gridlock/src/settings-app/face';
import config from '../../../../../../watchfaces/gridlock/src/pkjs/config';
import { face as sidereel } from '../../../../../../watchfaces/sidereel/src/settings-app/face';
import sidereelConfig from '../../../../../../watchfaces/sidereel/src/pkjs/config';
import type { ClayConfigItem } from '../../../../paf/ts/clay/types';
import { readPage } from '../../../../paf/plugins/settings/app/rows/page';
import { KEPT_TYPES } from '../../app.sections';
import { withoutStamps } from '../../../../paf/plugins/settings/app/plugins/plugin-view';
import { readReadingsPanels } from '../../../../paf/ts/pkjs/wire';
import { carryAssignment } from '../../../../paf/plugins/settings/app/plugins/handouts';
import { readAssignment, sizesByNumber } from './settings-codec';
import { applyChange } from '../store/doc';
import type { Change, PanelKitDoc, PanelKitFace } from '../store/doc';
import { readDoc, writeValues } from '../../testing/fixtures';
import { makeReducer, startState } from '../store/store';
import { BACKUP_BYTES_MAX, applyImport, backupApp, backupWith, exportBackup, planImport, readBackup } from '../../../../paf/plugins/settings/app/backup/backup';
import type { BackupFile } from '../../../../paf/plugins/settings/app/backup/backup';
import { panelKitModel } from '../store/panel-kit-model';

const page = readPage(config as ClayConfigItem[], 'emery', KEPT_TYPES);

const LIBRARY = JSON.stringify({
  format: 'pebble-plugin-panels',
  version: 1,
  panels: [{ id: 'p1', name: 'Home', size: '1x2', style: 'big', header: 'name', ownText: '', colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' }, number: 1, complication: 2 }],
});

/** A Plugin panel reading one field from the made up home plugin. */
function homePanel(id: string, field: string) {
  return { id, name: id, size: '1x2' as const, style: 'big' as const, header: 'name' as const, ownText: '', colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' }, from: { plugin: { uuid: '8a3f4c2e-1d5b-4e7a-9c0f-2b6d8e4a1c3f', name: 'Home' }, source: 'home/sensors', instance: { id: 'a', label: '' }, fields: [field] } };
}

/** A whole Doc with one change made to panel-kit's part. */
function edit(doc: PanelKitDoc, change: Change): PanelKitDoc {
  return { ...doc, face: applyChange(face, doc.face, change).doc };
}

/** A whole Doc with panel-kit's part swapped for what a call makes of it. */
function withFace(doc: PanelKitDoc, make: (part: PanelKitFace) => PanelKitFace): PanelKitDoc {
  return { ...doc, face: make(doc.face) };
}

/** A Doc with Plugin panels placed side by side down the day layout, one to a row. */
function withPanels(ids: string[]): PanelKitDoc {
  let doc = withFace(readDoc(face, page, {}), (part) => ({ ...part, layouts: part.layouts.map((layout, index) => (index === part.day ? { ...layout, blocks: [] } : layout)) }));

  ids.forEach((id, row) => {
    doc = edit(doc, { type: 'savePanel', panel: homePanel(id, 'f' + row) });
    doc = edit(doc, { type: 'place', layout: doc.face.day, tile: { kind: 'plugin', panel: id }, row, col: 0 });
  });

  return doc;
}

const SAVED = {
  LAYOUT_SLOTS: JSON.stringify({ layouts: ['2,0,0,2,1;80,0,2,2,1', '3,0,0,2,2', '0', '0', '0'], names: ['Work', ''], themes: [1, 0, 1, 1, 1], day: 0, night: 1, quiet: -1 }),
  READINGS_PANEL_LIBRARY: LIBRARY,
  APPEARANCE_CUSTOM_COLORS: '~6CA..A|',
  CLOCK_TIME_FORMAT: '1',
};

describe('readDoc and writeValues', () => {
  /** What the Clay page saved has to come back out the same, or the first save from the app rewrites the wearer's layouts. */
  test('writes back the layouts the Clay page saved', () => {
    const doc = readDoc(face, page, SAVED);

    const result = writeValues(face, doc).values;

    expect([result.LAYOUT, result.LAYOUT_NIGHT, result.LAYOUT_QUIET, result.APPEARANCE_THEME, result.LAYOUT_NIGHT_THEME]).toEqual(['2,0,0,2,1;80,0,2,2,1', '3,0,0,2,2', '0', '1', '0']);
  });

  /** The appearance string carries every panel's colours, so a round trip that changed it would repaint the watch. */
  test('writes back the appearance string unchanged', () => {
    const doc = readDoc(face, page, SAVED);

    const result = writeValues(face, doc).values.APPEARANCE_CUSTOM_COLORS;

    expect(result).toBe('~6CA..A|');
  });

  /** A ~7 string is each panel's own like ~6, so moving it as a group head's would spread one panel's colours over its group. */
  test('writes back a ~7 string unchanged', () => {
    const doc = readDoc(face, page, { ...SAVED, APPEARANCE_CUSTOM_COLORS: '~7CA..A_|' });

    const result = writeValues(face, doc).values.APPEARANCE_CUSTOM_COLORS;

    expect(result).toBe('~7CA..A_|');
  });

  /** A library saved before the background had four colours a panel, and reading one has to keep its panels with the background on the theme. */
  test('reads a library saved with four colours with the background on the theme', () => {
    const four = LIBRARY.replace(", background: 'theme'", '').replace(',"background":"theme"', '');
    const doc = readDoc(face, page, { ...SAVED, READINGS_PANEL_LIBRARY: four });

    const result = doc.face.library.map((panel) => panel.colours.background);

    expect([four.includes('background'), result]).toEqual([false, ['theme']]);
  });

  /** A plugin block names its panel by watch number, so the number has to find the library panel on the way in. */
  test('ties a plugin block to the library panel with its watch number', () => {
    const doc = readDoc(face, page, SAVED);

    const result = doc.face.layouts[0].blocks.find((block) => block.module === 80);

    expect(result && result.plugin).toBe('p1');
  });

  /** After a reinstall the library is empty and the watch still wears its layouts, which must not be wiped. */
  test('rebuilds the library from the watch when the library is empty', () => {
    const kept = { LAYOUT_SLOTS: '', LAYOUT: '2,0,0,2,1', LAYOUT_NIGHT: '3,0,0,2,2', APPEARANCE_THEME: '1', LAYOUT_NIGHT_THEME: '3' };

    const result = readDoc(face, page, kept);

    expect([result.face.layouts[0].blocks.length, result.face.layouts[1].blocks.length, result.face.night, result.face.layouts[1].theme]).toEqual([1, 1, 1, 3]);
  });

  /**
   * A reinstall empties the library but the watch hands its placed Plugin panels back as kept text. Reading
   * only the empty library dropped every Plugin panel off its layout, and the first save wrote them away.
   */
  test('rebuilds the placed Plugin panels from the kept text after a reinstall', () => {
    const saved = writeValues(face, withPanels(['a', 'b'])).values;
    const kept = { ...saved, READINGS_PANEL_LIBRARY: '' };

    const result = readDoc(face, page, kept);

    expect([result.face.library.length, result.face.layouts[result.face.day].blocks.filter((block) => block.plugin).length]).toEqual([2, 2]);
  });

  /** A setting the phone kept in Clay's `{ value }` wrapper has to read as its value, not as missing. */
  test('reads a setting kept in the value wrapper', () => {
    const result = readDoc(face, page, { CLOCK_TIME_FORMAT: { value: '1' } }).settings.CLOCK_TIME_FORMAT;

    expect(result).toBe('1');
  });

  /** Layouts needing more readings than the watch has would name panels with no slot, so they stay out of the save. */
  test('leaves the layouts out of a save that needs more readings than the watch has', () => {
    let doc = readDoc(face, page, {});

    for (let index = 0; index < 17; index++) {
      const panel = { id: 'x' + index, name: 'P' + index, size: '1x2' as const, style: 'big' as const, header: 'name' as const, ownText: '', colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' }, from: { plugin: { uuid: '8a3f4c2e-1d5b-4e7a-9c0f-2b6d8e4a1c3f', name: 'Home' }, source: 'home/sensors', instance: { id: 'a', label: '' }, fields: ['temperature'] } };

      doc = edit(doc, { type: 'savePanel', panel });
      doc = withFace(doc, (part) => ({ ...part, layouts: part.layouts.map((layout, place) => (place === index % 5 ? { ...layout, blocks: [...layout.blocks, { id: 'b' + index, module: 80, row: 0, col: 0, w: 2, h: 1, plugin: 'x' + index }] } : layout)) }));
    }

    const result = writeValues(face, doc);

    expect([result.refused !== null, 'LAYOUT' in result.values]).toEqual([true, false]);
  });

  /** A Look string sent without the layouts it was worked out for would paint them over the layouts the watch still wears. */
  test('leaves the Look string out of a save that leaves the layouts out', () => {
    let doc = withFace(readDoc(face, page, {}), (part) => ({ ...part, colors: { 2: { accent: 192, value: null, icon: null, subtitle: null } } }));

    for (let index = 0; index < 17; index++) {
      const panel = { id: 'x' + index, name: 'P' + index, size: '1x2' as const, style: 'big' as const, header: 'name' as const, ownText: '', colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' }, from: { plugin: { uuid: '8a3f4c2e-1d5b-4e7a-9c0f-2b6d8e4a1c3f', name: 'Home' }, source: 'home/sensors', instance: { id: 'a', label: '' }, fields: ['temperature'] } };

      doc = edit(doc, { type: 'savePanel', panel });
      doc = withFace(doc, (part) => ({ ...part, layouts: part.layouts.map((layout, place) => (place === index % 5 ? { ...layout, blocks: [...layout.blocks, { id: 'b' + index, module: 80, row: 0, col: 0, w: 2, h: 1, plugin: 'x' + index }] } : layout)) }));
    }

    const result = writeValues(face, doc).values;

    expect(['APPEARANCE_CUSTOM_COLORS' in result, 'LAYOUT_SLOTS' in result]).toEqual([false, false]);
  });
});

describe('the styles', () => {
  const sidereelPage = readPage(sidereelConfig as ClayConfigItem[], 'emery', KEPT_TYPES);
  const styled = { LAYOUT_SLOTS: JSON.stringify({ layouts: ['2,0,0,2,1', '3,0,0,2,2', '0', '0', '0'], names: [], themes: [4, 1, 1, 1, 1], styles: [6, 9, 0, 0, 0], day: 0, night: 1, quiet: -1 }) };

  /** The page keeps the styles in its library and the watch reads three keys, so a save has to write both the same. */
  test('sends the watch each job\'s style and keeps them in the library', () => {
    const doc = readDoc(sidereel, sidereelPage, styled);

    const result = writeValues(sidereel, doc).values;

    expect([result.APPEARANCE_THEME, result.APPEARANCE_REEL_STYLE, result.LAYOUT_NIGHT_REEL_STYLE, result.LAYOUT_QUIET_REEL_STYLE]).toEqual(['4', '6', '9', '31']);
    expect(JSON.parse(String(result.LAYOUT_SLOTS)).styles).toEqual([6, 9, 0, 0, 0]);
  });

  /** Gridlock's watch has no style key, and one in its save would reach it as a number it cannot place. */
  test('writes no style for a face with none', () => {
    const doc = readDoc(face, page, SAVED);

    const result = writeValues(face, doc).values;

    expect(Object.keys(result).filter((key) => key.includes('STYLE') && key.includes('REEL'))).toEqual([]);
    expect('styles' in JSON.parse(String(result.LAYOUT_SLOTS))).toBe(false);
  });
});

describe('the slot handout', () => {
  /**
   * Each save handed the slots out afresh, so taking the first panel off moved the next one's reading to
   * slot 0 and it blinked to dashes until the phone sent it again. Starting from the last handout keeps it
   * where the watch already reads it.
   */
  test('keeps a reading on its slot when a panel before it comes off', () => {
    const doc = withPanels(['a', 'b']);
    const first = writeValues(face, doc);
    const read = readDoc(face, page, first.values);
    const last = carryAssignment(readAssignment(read.face, page, first.values), first.assignment as NonNullable<typeof first.assignment>);
    const without = edit(read, { type: 'remove', layout: read.face.day, id: (read.face.layouts[read.face.day].blocks.find((block) => block.plugin === read.face.library[0].id) as { id: string }).id });

    const result = readReadingsPanels(writeValues(face, without, last).values.READINGS_PANELS)
      .filter((place) => place !== null)
      .map((place) => place && place.firstSlot);

    expect(result).toEqual([1]);
  });
});

describe('a plugin panel look from the sheet or Look', () => {
  /** The day layout with a header off panel and a border off panel, set the way the toggles set them. */
  function lookDoc(): PanelKitDoc {
    let doc = withPanels(['a', 'b']);

    doc = edit(doc, { type: 'panelLook', id: 'a', look: { header: 'off' } });
    doc = edit(doc, { type: 'panelLook', id: 'b', look: { border: false, colours: { accent: '#FF5500', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' } } });

    return doc;
  }

  /** The watch draws from these records, so a header or border toggled off has to reach it as off. */
  test('writes the header and border the toggles set into the watch records', () => {
    const written = writeValues(face, lookDoc()).values;

    const result = readReadingsPanels(written.READINGS_PANELS)
      .filter((place) => place !== null)
      .map((place) => place && [place.header, place.border, place.colours.accent]);

    expect(result).toEqual([
      ['off', true, 0],
      ['name', false, 0xf4],
    ]);
  });

  /** A toggle that did not read back the same would flip on the next visit, and the next save would undo it on the watch. */
  test('reads the toggled panels back and writes them again unchanged', () => {
    const first = writeValues(face, lookDoc()).values;
    const read = readDoc(face, page, first);

    const result = writeValues(face, read).values;

    expect([result.READINGS_PANELS, result.READINGS_PANEL_LIBRARY, read.face.library.map((panel) => [panel.header, panel.border !== false])]).toEqual([
      first.READINGS_PANELS,
      first.READINGS_PANEL_LIBRARY,
      [
        ['off', true],
        ['name', false],
      ],
    ]);
  });
});

describe('the pick a variation was made for', () => {
  const MADE_FOR = { category: 'phone', item: 'battery', index: 0, property: 'level', value: 'Phone: Battery' };

  /** The day layout with Complication 1 placed by a tile stamped for the battery. */
  function stampedDoc(): PanelKitDoc {
    const blank = withFace(readDoc(face, page, {}), (part) => ({ ...part, layouts: part.layouts.map((layout, index) => (index === part.day ? { ...layout, blocks: [] } : layout)) }));

    return edit(blank, { type: 'add', layout: blank.face.day, tile: { kind: 'complication', complication: 1, size: '1x2', madeFor: MADE_FOR } });
  }

  /** The pick changes in the Pebble app between visits, so the stamp has to come back from the phone with the library. */
  test('keeps the stamp through a save and a reload', () => {
    const values = writeValues(face, stampedDoc()).values;

    const result = readDoc(face, page, values).face.library[0].madeFor;

    expect(result).toEqual(MADE_FOR);
  });

  /** The watch reads its two stores byte by byte, so a stamp reaching either would change what it draws or refuse the save. */
  test('keeps the stamp out of what goes to the watch', () => {
    const doc = stampedDoc();
    const bare = withFace(doc, (part) => ({ ...part, library: withoutStamps(part.library) }));

    const result = [writeValues(face, doc).values, writeValues(face, bare).values].map((values) => [values.READINGS_PANELS, values.READINGS_PANELS_KEPT]);

    expect(result[0]).toEqual(result[1]);
  });
});

describe('the old Custom theme', () => {
  /** A layout saved with Custom written back as Mono would go plain until the first save brought the watch the new Look string. */
  test('reads Custom as Mono and writes it back as Custom', () => {
    const kept = { LAYOUT_SLOTS: JSON.stringify({ layouts: ['2,0,0,2,1', '3,0,0,2,1'], themes: [2, 3], day: 0, night: 1, quiet: -1 }) };
    const doc = readDoc(face, page, kept);

    const result = writeValues(face, doc).values;

    expect([doc.face.layouts[0].theme, doc.face.layouts[0].fromCustom, result.APPEARANCE_THEME, result.LAYOUT_NIGHT_THEME]).toEqual([0, true, '2', '3']);
  });

  /** The watch draws an untagged or bare ~ string as nothing, so reading its colours would turn on colours it has not shown. */
  test.each([
    ['an untagged string', '.....CA...'],
    ['a bare ~ string', '~......CA....'],
  ])('drops %s to nothing', (_name, text) => {
    const result = writeValues(face, readDoc(face, page, { APPEARANCE_CUSTOM_COLORS: text })).values.APPEARANCE_CUSTOM_COLORS;

    expect(result).toBe('0');
  });

  /**
   * A watch that never met this page hands back a ~4 string and Custom, which have to move the way an open of
   * the page moves them. Battery only showed on the Vibrant night layout, so it comes off, and the Weather group
   * on the Custom day layout lands on Weather Now too, as do Battery's panels that no layout draws.
   */
  test('moves a restored watch off Custom', () => {
    const kept = { LAYOUT_SLOTS: '', LAYOUT: '3,0,0,2,1', APPEARANCE_THEME: '2', LAYOUT_NIGHT: '2,0,0,2,1', LAYOUT_NIGHT_THEME: '1', APPEARANCE_CUSTOM_COLORS: '~4CA...Dw...|' };

    const result = writeValues(face, readDoc(face, page, kept)).values;

    expect([result.APPEARANCE_CUSTOM_COLORS, result.APPEARANCE_THEME]).toEqual(['~6Dw...bw...0A...!MA...|', '2']);
  });
});

describe('the Look string', () => {
  /** Big Hour is Gridlock's alone, so a Gridlock export carried onto Sidereel has to write only the panels Sidereel draws. */
  test('writes only the face\'s own panels from another face\'s string', () => {
    const sidereelPage = readPage(sidereelConfig as ClayConfigItem[], 'emery', KEPT_TYPES);

    const result = writeValues(sidereel, readDoc(sidereel, sidereelPage, { APPEARANCE_CUSTOM_COLORS: '~6Cw...1w...|' })).values.APPEARANCE_CUSTOM_COLORS;

    expect(result).toBe('~6Cw...|');
  });
});

describe('a box the phone keeps nothing for', () => {
  /**
   * A Custom Vibration Pattern typed and then undone stayed on the watch. The opening Doc held no value for the
   * box, so the save after the undo sent nothing for it, and the phone kept the pattern laid over it.
   */
  test('writes it empty after an undo back to the opening Doc', () => {
    const reduce = makeReducer(face);
    const typed = reduce(startState(readDoc(face, page, {})), { type: 'change', change: { type: 'setting', key: 'HEALTH_GOAL_VIBE_CUSTOM', value: '100,80,300' } });

    const result = writeValues(face, reduce(typed, { type: 'undo' }).history.now).values;

    expect([result.HEALTH_GOAL_VIBE_CUSTOM, result.LOCATION_NAME, result.CLOCK_TIMEZONE_1]).toEqual(['', '', '']);
  });

  /** Undoing an import that brought a place and a second clock left both behind on the phone. */
  test('writes it empty after an undo of a backup import', () => {
    const reduce = makeReducer(face);
    const opening = readDoc(face, page, {});
    const values = { ...writeValues(face, opening).values, LOCATION_NAME: '{"name":"Lisbon","lat":38.72,"lon":-9.14}', CLOCK_TIMEZONE_1: '0,Lisbon' };
    const model = panelKitModel(face);
    const backup = backupWith(model.backup, model);
    const read = readBackup(backup, exportBackup(backup, { app: backupApp(face.name, face.uuid), page, platform: 'emery', values }), backupApp(face.name, face.uuid), BACKUP_BYTES_MAX);
    const plan = planImport(backup, { page, platform: 'emery', doc: opening, values: writeValues(face, opening).values }, read.file as BackupFile);
    const imported = reduce(startState(opening), { type: 'importBackup', doc: applyImport(backup, page, opening, plan, ['settings']), note: 'Imported Settings', fresh: false });

    const result = writeValues(face, reduce(imported, { type: 'undo' }).history.now).values;

    expect([imported.history.now.settings.LOCATION_NAME !== '', result.LOCATION_NAME, result.CLOCK_TIMEZONE_1]).toEqual([true, '', '']);
  });
});

describe('reading the page', () => {
  /** After a reinstall the library is rebuilt from the kept text, and each panel's size can only come from a layout placing it. */
  test('takes each number\'s size from the first layout that places it', () => {
    const result = sizesByNumber([[{ module: 80, row: 0, col: 0, w: 4, h: 1 }], [{ module: 80, row: 0, col: 0, w: 2, h: 2 }, { module: 82, row: 2, col: 0, w: 2, h: 2 }]], 80);

    expect(result).toEqual({ 1: '1x4', 3: '2x2' });
  });
});
