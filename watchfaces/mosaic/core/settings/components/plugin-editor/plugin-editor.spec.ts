// @vitest-environment jsdom
/**
 * Specs for the plugin panel editor's logic.
 *
 * The plugin list must never offer a complication, since complications have their own tiles and a panel
 * following one in place of plugin fields would be a second way to the same reading. A panel holds only as
 * many fields as its size draws, and they come from one instance. On a Big panel the order of the picks is
 * what the watch draws, so each row's tag and the move to the front have to follow it. The live preview has
 * to fit the column, since a wide panel drawn at twice its size is wider than a phone. The goal box has to
 * leave the wearer's text alone while they type, or a cleared box or a decimal point is rewritten under them.
 * A new panel's Save & Place has to land in the spot the wearer tapped and go back with one Undo, and the taps
 * it saves (the list opening on its own, the name from the pick, the grow past a full size) each have a rule. A
 * grow has to land on the smallest size that shows the new field, go back whole with Undo, and never take a panel
 * started from an open spot past what fits there. A smaller size that lets fields go has to name them and give
 * them back with Undo. A name such as Now says nothing, so the plugin's name stands in for it.
 *
 * A pick the phone's read does not hold, such as a position made on the settings site or a plugin not on the
 * phone, has to stay in the list as picked, or the panel opens with nothing to show it reads anything. On the
 * site Which One turns a position or a typed id into the instance a panel saves, and only Stocks + Crypto's
 * hint gives a ticker as the id.
 *
 * A complication's edit view moves between its sizes with tabs. Each move keeps the size in view as its own
 * undo step and keeps nothing for a size only looked at, by a tab or by Done. Its Delete and its Place keep the
 * view open, and Place saves the size's changes with the placing as one undo step. Remove takes the size off the
 * open layout and keeps its look. Its Discard Changes is greyed while the size in view has nothing to drop, and it
 * offers no Style and no Name header, since its reading comes from the Pebble app. A variation of an unassigned
 * complication still draws, with its size and no tabs.
 */

import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { joinSheets } from '../sheet/sheet-stack';
import type { PanelCatalogue, PanelDef, PickInstance } from '../../../../paf/ts/readings/plugin-panels';
import { face } from '../../../../gridlock/src/settings/main';
import { applyChange, noRoomText, placedFrom } from '../../store/doc';
import { makeReducer, startState } from '../../store/store';
import { writeValues } from '../../store/codec';
import { StoreProvider, useStore } from '../../store/context';
import type { Action, State } from '../../store/store';
import type { Host } from '../../host';
import type { Doc } from '../../store/doc';
import type { SizeKey } from '../../../pkjs/types';
import { PICK_A_READING, draftFor, editorKey, editorTitle, fieldModes, fieldRole, fieldToFront, goalOf, GOAL_MAX, fieldsShown, goalHidesFields, grownPick, namedAfterPick, namedForSave, newEditId, orderHint, previewSize, usePluginEditor, reasonsOf, rowsHelp, saveOf, savePlaceOf, settledGoal, showsAs, startOpen, toggleField, idMissing, keptPick, listingOf, movedTo, searchPlugins, whichInstance, whichOneHelp } from './plugin-editor.ts';
import { assignmentFrom, checkPanel, pickOptions } from '../../../../paf/ts/readings/plugin-panels';
import { PluginEditor } from './plugin-editor.tsx';
import { emptyDoc } from '../../testing/fixtures';

const UUID = '8a3f4c2e-1d5b-4e7a-9c0f-2b6d8e4a1c3f';

const CATALOGUE: PanelCatalogue = {
  plugins: [{ uuid: UUID, name: 'Home Hub', sources: [{ category: 'home', items: ['sensors'], properties: { temperature: ['numericValue'], humidity: ['numericValue'], door: ['shortText'] } }] }],
  copy: {
    [UUID]: {
      name: 'Home Hub',
      sources: {
        'home/sensors': [
          { id: 'living', name: 'Living Room', values: { temperature: '20 C', humidity: '41%', door: 'CLOSED' } },
          { id: 'garage', name: 'Garage', values: { temperature: '12 C', humidity: '63%', door: 'OPEN' } },
        ],
      },
    },
  },
  complications: [{ number: 1, label: 'Complication 1', value: 'Weather: Temperature' }],
};

const plugin = pickOptions(CATALOGUE).plugins[0];
const source = plugin.sources[0];
const [living, garage] = source.instances;

describe('showsAs', () => {
  /** A panel saved as a position named nothing once the phone read real ids, so the line under the preview lost which instance it reads. */
  test('names the instance a panel saved as #1 reads now', () => {
    const draft: PanelDef = { ...(draftFor('new:1x2', []) as PanelDef), from: { plugin: { uuid: UUID, name: 'Home Hub' }, source: 'home/sensors', instance: { id: '#1', label: 'Second Sensors' }, fields: ['temperature'] } };

    const result = showsAs(draft, [plugin]);

    expect(result).toBe('Home Hub · Garage · Temperature');
  });
});

describe('toggleField', () => {
  /** A Wide panel draws two fields, so a third pick is turned away rather than sent to a watch that drops it. */
  test('stops at the fields the size holds', () => {
    const draft = draftFor('new:1x4', []) as PanelDef;
    const two = toggleField(toggleField(draft, plugin, source, living, living.fields[0]), plugin, source, living, living.fields[1]);

    const result = toggleField(two, plugin, source, living, living.fields[2]);

    expect(result).toBe(two);
  });

  /**
   * A new panel opens Small, which holds one field. Once Price was picked, a tap on any other field of the
   * same quote did nothing, so the editor looked frozen with only Cancel left to try.
   */
  test('swaps the one field of a Small panel for the next pick', () => {
    const draft = draftFor('new:1x2', []) as PanelDef;
    const one = toggleField(draft, plugin, source, living, living.fields[0]);

    const result = toggleField(one, plugin, source, living, living.fields[1]);

    expect([result.from && result.from.fields, result.gauges]).toEqual([['humidity'], [{ mode: 'plugin' }]]);
  });

  /** A panel reads one instance, so a field from another starts the list again rather than mixing two rooms. */
  test('starts again from a field of another instance', () => {
    const draft = draftFor('new:2x2', []) as PanelDef;
    const one = toggleField(draft, plugin, source, living, living.fields[0]);

    const result = toggleField(one, plugin, source, garage, garage.fields[1]);

    expect([result.from && result.from.instance.id, result.from && result.from.fields]).toEqual(['garage', ['humidity']]);
  });

  /** A panel saved without gauges took a new field's gauge onto its first field, so the wrong field drew the bar. */
  test('lines a new gauge up with its field on a panel saved without gauges', () => {
    const one = toggleField(draftFor('new:2x2', []) as PanelDef, plugin, source, living, living.fields[2]);
    const saved: PanelDef = { ...one, gauges: undefined };

    const result = toggleField(saved, plugin, source, living, living.fields[0]).gauges;

    expect(result).toEqual([{ mode: 'plugin' }, { mode: 'plugin' }]);
  });

  /** A weather place named past 32 bytes went onto the draft whole, so the editor showed an error box in place of its fields. */
  test('keeps a draft from a place with a long name within the checks', () => {
    const place = { ...living, id: 'f3a1c9e2-7b4d-4e8a-9c6f-1d2e3f4a5b6c', label: 'Llanfairpwllgwyngyll, Isle of Anglesey, Wales' };
    const draft = toggleField(draftFor('new:1x2', []) as PanelDef, plugin, source, place, place.fields[0]);

    const result = checkPanel(draft);

    expect(result).toEqual([]);
  });
});

describe('saveOf', () => {
  /** A panel reading every field it can, from the made up home plugin. */
  const reading = (id: string, fields: string[]): PanelDef => ({ id, name: id, size: '2x2', style: 'rows', header: 'name', ownText: '', colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' }, from: { plugin: { uuid: UUID, name: 'Home Hub' }, source: 'home/sensors', instance: { id: 'living', label: '' }, fields } });

  /** A full watch: four big panels of three readings, one of two, and two small ones, sixteen in all. */
  function fullDoc(): Doc {
    const panels = [
      { panel: reading('p0', ['a', 'b', 'c']), layout: 0, row: 0 },
      { panel: reading('p1', ['a', 'b', 'c']), layout: 0, row: 2 },
      { panel: reading('p2', ['a', 'b', 'c']), layout: 1, row: 0 },
      { panel: reading('p3', ['a', 'b', 'c']), layout: 1, row: 2 },
      { panel: reading('p4', ['a', 'b']), layout: 2, row: 0 },
      { panel: { ...reading('p5', ['a']), size: '1x2' as const, style: 'big' as const }, layout: 2, row: 2 },
      { panel: { ...reading('p6', ['a']), size: '1x2' as const, style: 'big' as const }, layout: 2, row: 3 },
    ];

    return panels.reduce((doc, each) => {
      const saved = applyChange(face, doc, { type: 'savePanel', panel: each.panel }).doc;

      return applyChange(face, saved, { type: 'place', layout: each.layout, tile: { kind: 'plugin', panel: each.panel.id as string }, row: each.row, col: 0 }).doc;
    }, emptyDoc());
  }

  /** A placed panel grown past the sixteen readings left every later change unsaved, so Done has to refuse it with a reason. */
  test('gives a reason for a placed panel grown past the readings the watch has', () => {
    const doc = fullDoc();

    const result = saveOf(face, doc, reading('p4', ['a', 'b', 'c']), []).reasons;

    expect(result).toEqual(['Remove a reading to add another.']);
  });

  /** A new draft took its id when the editor opened, so a panel made meanwhile with the same id was written over on Done. */
  test('takes a new panel its id at save time', () => {
    const draft = draftFor('new:1x2', []) as PanelDef;
    const doc = applyChange(face, emptyDoc(), { type: 'savePanel', panel: reading(saveOf(face, emptyDoc(), draft, []).panel.id as string, ['temperature']) }).doc;

    const result = saveOf(face, doc, draft, []).next.library.length;

    expect(result).toBe(2);
  });
});

describe('previewSize', () => {
  /** A Big Wide panel at twice its size is wider than a 360 px phone, and drawn that wide the page would scroll sideways. */
  test('shrinks a wide panel to the room it has', () => {
    const result = previewSize({ width: 192, height: 83 }, 330);

    expect(result).toEqual({ width: 330, height: 142 });
  });

  /** A small panel has room to spare, so it still draws at twice its size rather than stretching to fill the column. */
  test('stops at twice the watch size', () => {
    const result = previewSize({ width: 94, height: 40 }, 330);

    expect(result).toEqual({ width: 188, height: 80 });
  });
});

describe('draftFor', () => {
  /** Panels following one complication share one slot and one bar, so a new variation with its own gauge would fight the others. */
  test('starts a new variation following its complication with the slot gauge', () => {
    const sharing: PanelDef = { id: 'p1', name: 'Complication 3', size: '1x2', style: 'big', header: 'field', ownText: '', colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' }, complication: 3, gauges: [{ mode: 'goal', goal: 50 }] };

    const result = draftFor(newEditId('2x4', 3), [sharing]);

    expect(result && [result.id, result.complication, result.size, result.gauges]).toEqual([undefined, 3, '2x4', [{ mode: 'goal', goal: 50, word: undefined }]]);
  });
});

describe('draftFor stamps', () => {
  /** A variation made from the Plugins page has to remember its pick, as one made from the palette does. */
  test('stamps a new variation with the pick it is made for', () => {
    const catalogue: PanelCatalogue = { plugins: [], copy: {}, complications: [{ number: 3, label: 'Complication 3', value: 'Phone: Battery', pick: { category: 'phone', item: 'battery', index: 0, property: 'level' } }] };

    const result = draftFor(newEditId('1x2', 3), [], catalogue)?.madeFor;

    expect(result).toEqual({ category: 'phone', item: 'battery', index: 0, property: 'level', value: 'Phone: Battery' });
  });
});

describe('reasonsOf', () => {
  /** The editor offers plugin fields alone, so the shared check's mention of a complication would send the wearer looking for one. */
  test('asks for a reading without naming complications', () => {
    const draft = draftFor('new:1x2', []) as PanelDef;

    const result = reasonsOf(checkPanel(draft));

    expect(result).toContain(PICK_A_READING);
  });
});

describe('fieldRole', () => {
  /** On a Big panel in Big Value the first pick fills the panel, and nothing on the list said so. */
  test('tags the first pick of a Big panel as the big one', () => {
    const draft = toggleField(toggleField(draftFor('new:2x2', []) as PanelDef, plugin, source, living, living.fields[0]), plugin, source, living, living.fields[1]);

    const result = [fieldRole(draft, 0, 2), fieldRole(draft, 1, 2)];

    expect(result).toEqual([
      { tag: 'Big', says: 'shows big' },
      { tag: 'Small', says: 'shows small' },
    ]);
  });

  /** A pick past the watch's caption lines was tagged Small, promising a field the watch never drew. */
  test('tags a pick past the caption lines as not shown', () => {
    const draft = draftFor('new:2x2', []) as PanelDef;

    const result = fieldRole(draft, 2, 1);

    expect(result).toEqual({ tag: 'Not Shown', says: 'not shown' });
  });

  /** Rows draws each pick on its own line, so the tag has to give the line rather than a size. */
  test('tags each pick of a Rows panel with its line', () => {
    const two = toggleField(toggleField(draftFor('new:2x4', []) as PanelDef, plugin, source, living, living.fields[0]), plugin, source, living, living.fields[1]);

    const result = fieldRole({ ...two, style: 'rows' }, 1, 2);

    expect(result).toEqual({ tag: 'Line 2', says: 'line 2' });
  });

  /** A Wide panel draws its second pick only on its one caption line, and the list said 2 of 2 with no hint of that. */
  test('tags the picks of a Wide panel too', () => {
    const draft = draftFor('new:1x4', []) as PanelDef;

    const result = fieldRole(draft, 1, 0);

    expect(result).toEqual({ tag: 'Not Shown', says: 'not shown' });
  });

  /** A Small panel draws its one field the same way whatever was picked, so a tag there would claim an order that is not drawn. */
  test('gives no tag on a size that draws no order', () => {
    const draft = toggleField(draftFor('new:1x2', []) as PanelDef, plugin, source, living, living.fields[0]);

    const result = fieldRole(draft, 0, 0);

    expect(result).toBeNull();
  });
});

describe('orderHint', () => {
  /** A round Big panel at the top or bottom of the watch draws Rows as two lines, and the list promised a third. */
  test('says a round Big Rows panel shows two lines at the top or bottom', () => {
    const draft: PanelDef = { ...(draftFor('new:2x2', []) as PanelDef), style: 'rows' };

    const result = orderHint(draft, true);

    expect(result).toBe('Fields show in the order you pick them. At the top or bottom of the watch, a Big panel shows the first two.');
  });
});

describe('orderHint on a Wide panel', () => {
  /** At the top or bottom of the round watch a Wide panel draws its value alone, and the list offered a second field. */
  test('says a round Wide panel shows its first field alone at the top or bottom', () => {
    const draft = draftFor('new:1x4', []) as PanelDef;

    const result = orderHint(draft, true);

    expect(result).toBe('The first field you pick shows big. At the top or bottom of the watch, a Wide panel shows the first field only.');
  });
});

describe('rowsHelp', () => {
  /** Sidereel has no Big Wide size, so help naming one sent the wearer looking for a size the face does not have. */
  test('names only the sizes the face has', () => {
    const sizes: { key: SizeKey; label: string }[] = [
      { key: '1x2', label: 'Small' },
      { key: '2x2', label: 'Big' },
    ];

    const result = rowsHelp(sizes);

    expect(result).toBe('Rows lists each field on a line, for a Big panel with two or three fields.');
  });
});

describe('fieldToFront', () => {
  /** A field moved without its gauge draws the big value with another field's bar. */
  test('moves a field to the front with its gauge', () => {
    const picked = toggleField(toggleField(draftFor('new:2x2', []) as PanelDef, plugin, source, living, living.fields[0]), plugin, source, living, living.fields[2]);
    const draft: PanelDef = { ...picked, gauges: [{ mode: 'goal', goal: 25 }, { mode: 'off' }] };

    const result = { ...draft, ...fieldToFront(draft, 'door') };

    expect([result.from && result.from.fields, result.gauges]).toEqual([
      ['door', 'temperature'],
      [{ mode: 'off' }, { mode: 'goal', goal: 25 }],
    ]);
  });
});

describe('the goal box', () => {
  /** Clearing the box to type a new goal snapped it straight back to 0.1, so the wearer could never empty it. */
  test('makes no goal from an empty box', () => {
    const result = goalOf('');

    expect(result).toBeNull();
  });

  /** Typing 2.5 came out as 25, since the box was rewritten to 2 the moment the point went in. */
  test('reads a typed point as the number before it so the box keeps it', () => {
    const result = goalOf('2.');

    expect(result).toBe(2);
  });

  /** A box left empty or at 0 would save a goal the bar can never fill to. */
  test('settles on the last goal for an empty box and on 0.1 for zero', () => {
    const result = [settledGoal('', 25), settledGoal('0', 25)];

    expect(result).toEqual([25, 0.1]);
  });

  /** A goal of 1e9 was kept as 1000000000, past what a save takes, so the panel could not be saved. */
  test('settles a goal past the most a save takes on that most', () => {
    const result = settledGoal('1e9', 25);

    expect(result).toBe(GOAL_MAX);
  });
});

describe('startOpen', () => {
  /** With one plugin on the phone there is nothing to choose, so a closed list is only one more tap. */
  test('opens the only plugin for a new panel', () => {
    const draft = draftFor('new:1x2', []) as PanelDef;

    const result = startOpen(draft, [plugin], null);

    expect(result).toBe(UUID);
  });

  /** A wearer making a run of panels from one plugin would open it again for every one. */
  test('opens the plugin opened last when the phone has several', () => {
    const other = { ...plugin, uuid: 'other', name: 'Other' };

    const result = startOpen(draftFor('new:1x2', []) as PanelDef, [other, plugin], UUID);

    expect(result).toBe(UUID);
  });

  /** A saved panel has to open on the plugin it reads, or its picked fields sit hidden in a closed list. */
  test('opens the plugin a panel reads before the last one opened', () => {
    const other = { ...plugin, uuid: 'other', name: 'Other' };
    const draft = toggleField(draftFor('new:1x2', []) as PanelDef, plugin, source, living, living.fields[0]);

    const result = startOpen(draft, [other, plugin], 'other');

    expect(result).toBe(UUID);
  });
});

describe('namedAfterPick', () => {
  /** Every new panel was called Plugin Panel, so the wearer had to clear the name and type one for each. */
  test('names a new panel from its first picked instance', () => {
    const draft = draftFor('new:1x2', []) as PanelDef;

    const result = namedAfterPick(draft, toggleField(draft, plugin, source, living, living.fields[0]), [plugin], false).name;

    expect(result).toBe('Living Room');
  });

  /** An instance with no name of its own would leave the panel nameless, so its first field names it. */
  test('names a new panel from its first field when the instance has no label', () => {
    const plain = { ...living, label: '' };
    const list = [{ ...plugin, sources: [{ ...source, instances: [plain] }] }];
    const draft = draftFor('new:1x2', []) as PanelDef;

    const result = namedAfterPick(draft, toggleField(draft, list[0], list[0].sources[0], plain, plain.fields[0]), list, false).name;

    expect(result).toBe(plain.fields[0].label);
  });

  /** A name the wearer typed was written over by the next pick. */
  test('keeps a name the wearer typed', () => {
    const draft = { ...(draftFor('new:1x2', []) as PanelDef), name: 'Lounge' };

    const result = namedAfterPick(draft, toggleField(draft, plugin, source, living, living.fields[0]), [plugin], true).name;

    expect(result).toBe('Lounge');
  });
});

describe('namedForSave', () => {
  /** A name of only spaces was saved as it was, so the panel's card on Plugins showed a blank title. */
  test('saves a name of only spaces as the name its picks give it', () => {
    const draft = { ...toggleField(draftFor('new:1x2', []) as PanelDef, plugin, source, living, living.fields[0]), name: '   ' };

    const result = namedForSave(draft, [plugin]).name;

    expect(result).toBe('Living Room');
  });

  /** A space typed at either end would save with it and keep the card's title off centre. */
  test('trims the spaces at either end of a typed name', () => {
    const draft = { ...(draftFor('new:1x2', []) as PanelDef), name: '  Lounge ' };

    const result = namedForSave(draft, [plugin]).name;

    expect(result).toBe('Lounge');
  });
});

describe('namedAfterPick from a source behind a permission', () => {
  const NOTES_UUID = '4f7c2a9e-8d1b-4e6a-a5c3-2b9d0e7f1a6c';
  const notes = pickOptions({
    plugins: [{ uuid: NOTES_UUID, name: 'Alerts', sources: [{ category: 'notifications', items: ['notification'], properties: { body: ['shortText'] }, callerPermissions: [{ name: 'Notifications' }] }] }],
    copy: {},
    complications: [],
  }).plugins[0];

  /**
   * A new panel took the instance's label as its name, permission note and all, so it was saved cut mid-word as
   * Notification 1 (Needs Notificati and the palette wrapped that over three lines.
   */
  test('names a new panel without the permission note', () => {
    const draft = draftFor('new:2x2', []) as PanelDef;
    const instance = notes.sources[0].instances[0];

    const result = namedAfterPick(draft, toggleField(draft, notes, notes.sources[0], instance, instance.fields[0]), [notes], false).name;

    expect(result).toBe('Notification 1');
  });

  /** A name past the 32 bytes a panel keeps was cut wherever the bytes ran out, partway through a word. */
  test('cuts a long name at a whole word and ends it with three dots', () => {
    const long = { ...living, label: 'Llanfairpwllgwyngyll, Isle of Anglesey', name: 'Llanfairpwllgwyngyll, Isle of Anglesey' };
    const list = [{ ...plugin, sources: [{ ...source, instances: [long] }] }];
    const draft = draftFor('new:1x2', []) as PanelDef;

    const result = namedAfterPick(draft, toggleField(draft, list[0], list[0].sources[0], long, long.fields[0]), list, false).name;

    expect(result).toBe('Llanfairpwllgwyngyll, Isle of...');
  });
});

describe('namedAfterPick from an instance named for when', () => {
  const MOON_UUID = '3c956359-0bb6-4c37-a8be-c23ddbfa214d';
  const moon = pickOptions({
    plugins: [{ uuid: MOON_UUID, name: 'Moon Phase', sources: [{ category: 'moon', items: ['now'], properties: { age: ['numericValue'] } }] }],
    copy: { [MOON_UUID]: { name: 'Moon Phase', sources: { 'moon/now': [{ id: '#0', name: 'Now', values: {} }] } } },
    complications: [],
  }).plugins[0];

  /** A Moon Phase panel was named Now, and its copy Now copy, which says nothing on the Plugins page. */
  test('names a new panel after its plugin', () => {
    const draft = draftFor('new:1x2', []) as PanelDef;
    const instance = moon.sources[0].instances[0];

    const result = namedAfterPick(draft, toggleField(draft, moon, moon.sources[0], instance, instance.fields[0]), [moon], false).name;

    expect(result).toBe('Moon Phase');
  });
});

describe('fieldModes', () => {
  /** A text field offered the plugin's bar and a goal, which the watch never draws on text, so a choice there did nothing. */
  test('offers no gauge for a field the list holds as text', () => {
    const result = fieldModes({ property: 'body', label: 'Body', value: '', number: null });

    expect(result).toEqual([]);
  });
});

describe('namedAfterPick once the labels load', () => {
  /**
   * The first pick named the panel from the field's raw id while the plugin's labels were still loading. The
   * next pick compared that name against the loaded labels, saw no match, and left the raw id as the name.
   */
  test('keeps following the picks after the labels arrive', () => {
    const bare = { ...living, fields: living.fields.map((field) => ({ ...field, label: field.property })), label: '' };
    const loading = [{ ...plugin, sources: [{ ...source, instances: [bare] }] }];
    const loaded = [{ ...plugin, sources: [{ ...source, instances: [{ ...living, label: '' }] }] }];
    const draft = draftFor('new:1x2', []) as PanelDef;
    const first = namedAfterPick(draft, toggleField(draft, loading[0], loading[0].sources[0], bare, bare.fields[0]), loading, false);

    const result = namedAfterPick(first, toggleField(first, loaded[0], loaded[0].sources[0], loaded[0].sources[0].instances[0], loaded[0].sources[0].instances[0].fields[1]), loaded, false).name;

    expect(result).toBe(living.fields[1].label);
  });
});

/** A Doc whose first layout holds these blocks. */
function docWith(text: string): Doc {
  const doc = emptyDoc();

  doc.layouts[0] = { ...doc.layouts[0], blocks: placedFrom(face.parse(text)) };

  return doc;
}

describe('grownPick', () => {
  /** Wide holds two fields too, but a gauge bar on the first leaves a Wide panel no line for the second. */
  test('grows a Small panel to Big rather than Wide for a second field', () => {
    const one = toggleField(draftFor('new:1x2', []) as PanelDef, plugin, source, living, living.fields[0]);

    const result = grownPick(one, plugin, source, living, living.fields[1], ['1x2', '1x4', '2x2', '2x4']);

    expect(result && [result.size, result.from && result.from.fields]).toEqual(['2x2', ['temperature', 'humidity']]);
  });

  /** Big holds three fields in as many cells as Wide, but it is half as wide, so a grow there would shrink the panel. */
  test('grows a full Wide panel to Big Wide rather than the narrower Big', () => {
    const two = toggleField(toggleField(draftFor('new:1x4', []) as PanelDef, plugin, source, living, living.fields[0]), plugin, source, living, living.fields[1]);

    const result = grownPick(two, plugin, source, living, living.fields[2], ['1x2', '1x4', '2x2', '2x4']);

    expect(result && result.size).toBe('2x4');
  });
});

/**
 * The open editor's hook, mounted under the store for a new panel or the one given, with the store's dispatch
 * and its state. The editor is keyed as the app keys it, so a move between a complication's sizes keeps it
 * on the page and a move to another plugin panel opens it afresh.
 */
function mountEditor(doc: Doc, at: { row: number; col: number } | null, id = newEditId('1x2')) {
  const host = { readPlugin: () => Promise.resolve(CATALOGUE), saveSettings: () => Promise.resolve() } as unknown as Host;
  const hook: { editor: ReturnType<typeof usePluginEditor>; dispatch: ((action: Action) => void) | null; state: State | null } = { editor: null, dispatch: null, state: null };

  function Editor() {
    hook.editor = usePluginEditor();

    return null;
  }

  function Probe() {
    const store = useStore();

    hook.dispatch = store.dispatch;
    hook.state = store.state;

    return store.state.editing ? h(Editor, { key: editorKey(store.state.editing, store.doc.library) }) : null;
  }

  act(() => render(h(StoreProvider, { face, page: { sections: [], defaults: {}, unknown: [] }, host, platform: 'emery', doc, assignment: assignmentFrom([], []), catalogue: CATALOGUE, children: h(Probe, null) }), document.body));
  act(() => hook.dispatch && hook.dispatch({ type: 'edit', id, at: at || undefined }));

  return hook;
}

/** Taps the first two fields of the living room, as a wearer picking two readings does, and hands the hook back. */
function pickTwo(hook: ReturnType<typeof mountEditor>): ReturnType<typeof mountEditor> {
  act(() => hook.editor && hook.editor.toggle(plugin, source, living, living.fields[0]));
  act(() => hook.editor && hook.editor.toggle(plugin, source, living, living.fields[1]));

  return hook;
}

describe('the editor growing a panel', () => {
  afterEach(() => {
    render(null, document.body);
  });

  /** Undo has to put the panel back as it was before the tap, or the wearer is left with a Big panel they did not ask for. */
  test('puts the size and fields back on Undo', () => {
    const hook = pickTwo(mountEditor(emptyDoc(), null));

    act(() => hook.editor && hook.editor.grew && hook.editor.grew.undo());
    const result = hook.editor && [hook.editor.draft.size, hook.editor.draft.from && hook.editor.draft.from.fields, hook.editor.grew];

    expect(result).toEqual(['1x2', ['temperature'], null]);
  });

  /** A wearer who undid a grow to swap a Small panel's reading would only see it grow again on the next tap. */
  test('swaps rather than grows again after an Undo', () => {
    const hook = pickTwo(mountEditor(emptyDoc(), null));

    act(() => hook.editor && hook.editor.grew && hook.editor.grew.undo());
    act(() => hook.editor && hook.editor.toggle(plugin, source, living, living.fields[1]));
    const result = hook.editor && [hook.editor.draft.size, hook.editor.draft.from && hook.editor.draft.from.fields];

    expect(result).toEqual(['1x2', ['humidity']]);
  });

  /** A panel grown past the room on the layout is only saved by Save & Place, where the Small one would have gone on. */
  test('swaps rather than grows a panel from the Plugins page when only Small has room', () => {
    const doc = docWith('1,0,0,4,1;2,1,0,4,1;4,2,0,2,1;5,3,0,4,1;6,4,0,4,1');

    const hook = pickTwo(mountEditor(doc, null));
    const result = hook.editor && [hook.editor.draft.size, hook.editor.draft.from && hook.editor.draft.from.fields];

    expect(result).toEqual(['1x2', ['humidity']]);
  });

  /** A panel started from an open spot that holds only a Small one would grow past it and land in the free rows below. */
  test('swaps rather than grows a panel started from a spot only Small fits', () => {
    const doc = docWith('1,0,0,4,1;2,1,0,2,1;4,2,0,4,1');

    const hook = pickTwo(mountEditor(doc, { row: 1, col: 2 }));
    const result = hook.editor && [hook.editor.draft.size, hook.editor.draft.from && hook.editor.draft.from.fields];

    expect(result).toEqual(['1x2', ['humidity']]);
  });
});

/** A new Big panel with two fields picked, then made Small, as a wearer trying the sizes does. */
function shrunkToSmall(): ReturnType<typeof mountEditor> {
  const hook = pickTwo(mountEditor(emptyDoc(), null, newEditId('2x2')));

  act(() => hook.editor && hook.editor.setSize('1x2'));

  return hook;
}

describe('the editor shrinking a panel', () => {
  afterEach(() => {
    render(null, document.body);
  });

  /** A Big panel switched to Small lost its second field without a word, so switching back left it gone. */
  test('names the field a smaller size let go of', () => {
    const hook = pickTwo(mountEditor(emptyDoc(), null, newEditId('2x2')));

    act(() => hook.editor && hook.editor.setSize('1x2'));
    const result = hook.editor && hook.editor.shrank && hook.editor.shrank.text;

    expect(result).toBe('Dropped Humidity to fit Small.');
  });

  /** Undo has to bring the dropped field back with the size, or the note offers a way back that loses the field anyway. */
  test('puts the size and every field back on Undo', () => {
    const hook = shrunkToSmall();

    act(() => hook.editor && hook.editor.shrank && hook.editor.shrank.undo());
    const result = hook.editor && [hook.editor.draft.size, hook.editor.draft.from && hook.editor.draft.from.fields, hook.editor.shrank];

    expect(result).toEqual(['2x2', ['temperature', 'humidity'], null]);
  });

  /** Rows went back to Big Value at Small with nothing said, so a wearer who came back to Big found the style gone too. */
  test('says the panel switched to Big Value when the smaller size has no Rows', () => {
    const hook = pickTwo(mountEditor(emptyDoc(), null, newEditId('2x2')));

    act(() => hook.editor && hook.editor.set({ style: 'rows' }));

    act(() => hook.editor && hook.editor.setSize('1x2'));

    const result = hook.editor && hook.editor.shrank && hook.editor.shrank.text;

    expect(result).toBe('Dropped Humidity to fit Small, and switched to Big Value.');
  });

  /** A size that holds every field drops nothing, so a note there would cry wolf. */
  test('says nothing for a size that keeps every field', () => {
    const hook = pickTwo(mountEditor(emptyDoc(), null, newEditId('2x2')));

    act(() => hook.editor && hook.editor.setSize('2x4'));
    const result = hook.editor && hook.editor.shrank;

    expect(result).toBe(null);
  });
});

describe('the editor picking from another place', () => {
  afterEach(() => {
    render(null, document.body);
  });

  /** A pick from Garage dropped both Living Room fields and the Rows style with no word and no way back. */
  test('says it started over, with an Undo that brings the fields back', () => {
    const hook = pickTwo(mountEditor(emptyDoc(), null, newEditId('2x2')));

    act(() => hook.editor && hook.editor.set({ style: 'rows' }));
    act(() => hook.editor && hook.editor.toggle(plugin, source, garage, garage.fields[0]));
    const text = hook.editor && hook.editor.grew && hook.editor.grew.text;

    act(() => hook.editor && hook.editor.grew && hook.editor.grew.undo());

    const result = hook.editor && [text, hook.editor.draft.from && hook.editor.draft.from.fields, hook.editor.draft.style];

    expect(result).toEqual(['Started over with Garage ' + garage.fields[0].label + ' and switched to Big Value, since fields come from one place.', ['temperature', 'humidity'], 'rows']);
  });

  /** A fourth pick on a full new panel did nothing at all, since naming the draft after it counted as a change. */
  test('says a full panel cannot take another field', () => {
    const hook = pickTwo(mountEditor(emptyDoc(), null, newEditId('2x4')));

    act(() => hook.editor && hook.editor.toggle(plugin, source, living, living.fields[2]));

    act(() => hook.editor && hook.editor.toggle(plugin, source, living, { ...living.fields[2], property: 'pressure', label: 'Pressure' }));

    const result = hook.state && hook.state.toast && hook.state.toast.text;

    expect(result).toBe('A Big Wide panel shows up to 3 fields. Tap a picked one to let it go first.');
  });
});

describe('fieldsShown', () => {
  /** A goal on the first field takes both caption lines, so naming the other fields under the preview said they show. */
  test('counts only the first field when a goal takes the caption lines', () => {
    const three = toggleField(toggleField(toggleField(draftFor('new:2x2', []) as PanelDef, plugin, source, living, living.fields[0]), plugin, source, living, living.fields[1]), plugin, source, living, living.fields[2]);

    const result = [fieldsShown(three, 0), fieldsShown(three, 2), fieldsShown({ ...three, style: 'rows' }, 0)];

    expect(result).toEqual([1, 3, 3]);
  });

  /** The line only helps when the goal is what hid the fields, not a size that never had room for them. */
  test('blames the goal only when the fields had room without it', () => {
    const two = toggleField(toggleField(draftFor('new:2x2', []) as PanelDef, plugin, source, living, living.fields[0]), plugin, source, living, living.fields[1]);
    const goal = { ...two, gauges: [{ mode: 'goal' as const, goal: 30, word: 'goal' as const }, { mode: 'off' as const }] };

    const result = [goalHidesFields(goal, 0, 2), goalHidesFields(goal, 0, 0), goalHidesFields(two, 0, 2)];

    expect(result).toEqual([true, false, false]);
  });
});

describe('whichOneHelp', () => {
  /** The ticker example showed under Moon Phase and Calendar Enhanced too, where ETH-USD means nothing. */
  test('gives the ticker example only for Stocks + Crypto', () => {
    const result = [whichOneHelp('77E6EEB3-340A-46F8-BA39-5E2000B6FCE3').includes('ETH-USD'), whichOneHelp(UUID).includes('ETH-USD')];

    expect(result).toEqual([true, false]);
  });
});

describe('savePlaceOf', () => {
  /** A new panel saved from the editor, as Save & Place hands it over. */
  const panel = (size: SizeKey): PanelDef => ({ ...(draftFor('new:' + size, []) as PanelDef), id: 'p1', name: 'Living Room' });

  /** The point of starting from an open spot: the panel has to land in the spot the wearer tapped. */
  test('places at the spot the editor was started from', () => {
    const doc = docWith('');

    const result = savePlaceOf(face, doc, writeValues(face, doc), 0, panel('1x2'), { row: 2, col: 2 }).change;

    expect(result).toEqual({ type: 'savePlace', panel: panel('1x2'), layout: 0, row: 2, col: 2 });
  });

  /** One started on the Plugins page has no spot, so it goes where a palette tap would put it. */
  test('places at the first free spot when started from the Plugins page', () => {
    const doc = docWith('3,0,0,2,2');

    const result = savePlaceOf(face, doc, writeValues(face, doc), 0, panel('1x2'), null).change;

    expect(result && result.type === 'savePlace' && [result.row, result.col]).toEqual([0, 2]);
  });

  /** A spot filled since the editor opened, such as by an Undo, would otherwise leave the new panel off the watch. */
  test('falls back to the first free spot when the new size no longer fits the tapped one', () => {
    const doc = docWith('3,2,0,2,2');

    const result = savePlaceOf(face, doc, writeValues(face, doc), 0, panel('1x4'), { row: 2, col: 2 }).change;

    expect(result && result.type === 'savePlace' && [result.row, result.col]).toEqual([0, 0]);
  });

  /** With no room the change would be refused whole and the draft lost, so it says why and is only saved. */
  test('says why when the watch has no room', () => {
    const doc = docWith('1,0,0,4,1;2,1,0,4,1;4,2,0,4,1;5,3,0,4,1;6,4,0,4,1');

    const result = savePlaceOf(face, doc, writeValues(face, doc), 0, panel('1x2'), null).reason;

    expect(result).toBe(noRoomText(face, '1x2'));
  });
});

describe('Save & Place with no room', () => {
  afterEach(() => {
    render(null, document.body);
  });

  /** An editor opened from Build let the tint go as it closed, so the wearer landed on Plugins with no card marked. */
  test('lands on Plugins with the saved card tinted, from an editor opened on Build', () => {
    const hook = mountEditor(docWith('1,0,0,4,1;2,1,0,4,1;4,2,0,4,1;5,3,0,4,1;6,4,0,4,1'), null);

    pickTwo(hook);
    act(() => hook.editor && hook.editor.done());
    const state = hook.state;

    const result = state && [state.editFrom, state.page, state.areaTab, state.focusPanel === state.history.now.library[0].id];

    expect(result).toEqual(['builder', 'plugins', 'plugins', true]);
  });
});

describe('Save & Place', () => {
  /** Undo after Save & Place took back the place and left an unplaced panel behind, so a second Undo was needed. */
  test('saves and places as one undo step', () => {
    const reduce = makeReducer(face);
    const panel: PanelDef = { ...(draftFor('new:1x2', []) as PanelDef), id: 'p1', name: 'Living Room' };
    const placed = reduce(startState(emptyDoc()), { type: 'change', change: { type: 'savePlace', panel, layout: 0, row: 2, col: 2 } });

    const result = reduce(placed, { type: 'undo' }).history.now;

    expect([placed.history.now.layouts[0].blocks.length, result.library.length, result.layouts[0].blocks.length]).toEqual([1, 0, 0]);
  });

  /** The wearer lands back on Build, so the toast is the only word that it went on and the only way back. */
  test('names the panel and the layout on a toast with Undo', () => {
    const reduce = makeReducer(face);
    const panel: PanelDef = { ...(draftFor('new:1x2', []) as PanelDef), id: 'p1', name: 'Living Room' };

    const result = reduce(startState(emptyDoc()), { type: 'change', change: { type: 'savePlace', panel, layout: 0, row: 2, col: 2 } }).toast;

    expect(result).toEqual({ text: 'Placed Living Room on Layout 1', undo: true });
  });
});

/** A Doc whose day layout shows Complication 1 at Small, as a tap on its tile puts it on. */
function withComplication(): Doc {
  return applyChange(face, emptyDoc(), { type: 'add', layout: 0, tile: { kind: 'complication', complication: 1, size: '1x2' } }).doc;
}

describe("a complication's edit view", () => {
  afterEach(() => {
    render(null, document.body);
  });

  /** A size tab that dropped the size in view would lose its edits, and one saved with the next would make Cancel take back both. */
  test('keeps the size in view as its own step when a tab moves to another size', () => {
    const doc = withComplication();
    const hook = mountEditor(doc, null, doc.library[0].id);

    act(() => hook.editor && hook.editor.set({ border: false }));
    act(() => {
      hook.editor?.switchSize('2x2');
    });
    const result = hook.state && [hook.state.editing, hook.state.history.now.library.map((panel) => [panel.size, panel.border]), hook.state.history.past.length];

    expect(result).toEqual([newEditId('2x2', 1), [['1x2', false]], 1]);
  });

  /** Looking at a size and moving on would otherwise leave an empty variation behind for every tab tapped. */
  test('keeps nothing for a size only looked at', () => {
    const doc = withComplication();
    const hook = mountEditor(doc, null, newEditId('2x2', 1));

    act(() => {
      hook.editor?.switchSize('1x2');
    });
    const result = hook.state && [hook.state.editing, hook.state.history.now.library.length, hook.state.history.past.length];

    expect(result).toEqual([doc.library[0].id, 1, 0]);
  });

  /** Delete closed the view, so the wearer lost their place among the sizes, and back from one opened on Build went to Plugins. */
  test('stays open on the size after Delete, going back where it was opened from', () => {
    const doc = withComplication();
    const hook = mountEditor(doc, null, doc.library[0].id);

    act(() => {
      hook.editor?.remove();
    });
    const result = hook.state && [hook.state.editing, hook.state.editFrom, hook.state.history.now.library.length, hook.state.history.now.layouts[0].blocks.length];

    expect(result).toEqual([newEditId('1x2', 1), 'builder', 0, 0]);
  });

  /** A Place that saved the look and the placing as two steps would take one Undo to leave an unplaced variation behind. */
  test('places the size in view with its changes as one undo step, and follows the saved variation', () => {
    const hook = mountEditor(emptyDoc(), null, newEditId('1x2', 1));

    act(() => hook.editor && hook.editor.set({ border: false }));
    act(() => {
      hook.editor?.place();
    });
    const placed = hook.state && [hook.state.editing === hook.state.history.now.library[0].id, hook.state.history.now.library.map((panel) => panel.border), hook.state.history.now.layouts[0].blocks.length];

    act(() => hook.dispatch && hook.dispatch({ type: 'edit', id: null }));
    act(() => hook.dispatch && hook.dispatch({ type: 'undo' }));
    const result = [placed, hook.state && [hook.state.history.now.library.length, hook.state.history.now.layouts[0].blocks.length]];

    expect(result).toEqual([
      [true, [false], 1],
      [0, 0],
    ]);
  });
});

describe("a complication's edit view keeping and following", () => {
  afterEach(() => {
    render(null, document.body);
  });

  /** Done on a size only looked at saved an empty variation, which took a library slot and marked the tab Styled. */
  test('keeps nothing when Done closes a size only looked at', () => {
    const hook = mountEditor(emptyDoc(), null, newEditId('2x2', 1));

    act(() => hook.editor && hook.editor.done());
    const result = hook.state && [hook.state.editing, hook.state.history.now.library.length, hook.state.history.past.length];

    expect(result).toEqual([null, 0, 0]);
  });

  /** Back after a Place saved the same panel again, which cleared the Place toast and left an undo step that changed nothing. */
  test('saves nothing more on back after placing a saved variation', () => {
    const start = emptyDoc();
    const doc = saveOf(face, start, draftFor(newEditId('2x2', 1), start.library, CATALOGUE) as PanelDef, []).next;
    const hook = mountEditor(doc, null, doc.library[0].id);

    act(() => hook.editor && hook.editor.set({ border: false }));
    act(() => {
      hook.editor?.place();
    });
    const steps = hook.state ? hook.state.history.past.length : -1;
    let left = false;

    act(() => {
      left = Boolean(hook.editor && hook.editor.leave());
    });
    const result = [left, hook.state && hook.state.history.past.length, steps];

    expect(result).toEqual([true, 1, 1]);
  });

  /** Deleting a second variation at a size, as an import can bring in, left the view on a stand-in under a tab that still held one. */
  test('stays on the variation still at the size after deleting its twin', () => {
    const start = withComplication();
    const twin = { ...start.library[0], id: 'p9' };
    const doc = applyChange(face, start, { type: 'library', library: [...start.library, twin], note: '' }).doc;
    const hook = mountEditor(doc, null, 'p9');

    act(() => {
      hook.editor?.remove();
    });
    const result = hook.state && [hook.state.editing, hook.state.history.now.library.map((panel) => panel.id)];

    expect(result).toEqual([start.library[0].id, [start.library[0].id]]);
  });

  /** A variation of a complication left unassigned has no sizes to tab between, and the view failed to draw at all. */
  test('draws a variation of an unassigned complication with its size and no tabs', () => {
    const doc = applyChange(face, emptyDoc(), { type: 'add', layout: 0, tile: { kind: 'complication', complication: 2, size: '1x4' } }).doc;
    const host = { readPlugin: () => Promise.resolve(CATALOGUE), saveSettings: () => Promise.resolve() } as unknown as Host;
    const state = { dispatch: null as ((action: Action) => void) | null };

    function Probe() {
      const store = useStore();

      state.dispatch = store.dispatch;

      return store.state.editing ? h(PluginEditor, { key: editorKey(store.state.editing, store.doc.library), leave: { current: null } }) : null;
    }

    act(() => render(h(StoreProvider, { face, page: { sections: [], defaults: {}, unknown: [] }, host, platform: 'emery', doc, assignment: assignmentFrom([], []), catalogue: CATALOGUE, children: h(Probe, null) }), document.body));
    act(() => state.dispatch && state.dispatch({ type: 'edit', id: doc.library[0].id as string }));
    const part = document.querySelector('[aria-labelledby="section-title-editor-size"]');
    const result = part && [part.querySelectorAll('[role="tab"]').length, part.querySelector('.plugin-editor-line')?.textContent];

    expect(result).toEqual([0, 'Wide 1×4']);
  });
});

/**
 * The editor's view for the panel given, mounted under the store as the app mounts it, with the store's state.
 */
function mountView(doc: Doc, id: string) {
  const host = { readPlugin: () => Promise.resolve(CATALOGUE), saveSettings: () => Promise.resolve() } as unknown as Host;
  const view: { dispatch: ((action: Action) => void) | null; state: State | null } = { dispatch: null, state: null };

  function Probe() {
    const store = useStore();

    view.dispatch = store.dispatch;
    view.state = store.state;

    return store.state.editing ? h(PluginEditor, { key: editorKey(store.state.editing, store.doc.library), leave: { current: null } }) : null;
  }

  act(() => render(h(StoreProvider, { face, page: { sections: [], defaults: {}, unknown: [] }, host, platform: 'emery', doc, assignment: assignmentFrom([], []), catalogue: CATALOGUE, children: h(Probe, null) }), document.body));
  act(() => view.dispatch && view.dispatch({ type: 'edit', id }));

  return view;
}

/** Taps a button the view draws. */
function tap(selector: string): void {
  act(() => document.querySelector<HTMLElement>(selector)?.click());
}

describe("a complication's edit view drawing", () => {
  afterEach(() => {
    render(null, document.body);
  });

  /** Its reading is picked in the Pebble app, so Rows never unlocked, and Name only printed Complication 1 in the header. */
  test('offers no Style and no Name header', () => {
    mountView(withComplication(), newEditId('2x2', 1));

    const result = [document.querySelector('[aria-labelledby="section-title-editor-style"]'), [...document.querySelectorAll('[aria-label="Header text"] button')].map((chip) => chip.textContent)];

    expect(result).toEqual([null, ['Reading', 'Custom']]);
  });

  /** A variation saved with Name showed no header picked while the watch still printed Complication 1. */
  test('keeps Name for a variation saved with it', () => {
    const start = withComplication();
    const doc = applyChange(face, start, { type: 'savePanel', panel: { ...start.library[0], header: 'name' } }).doc;

    mountView(doc, doc.library[0].id as string);

    const result = [...document.querySelectorAll('[aria-label="Header text"] button[aria-pressed="true"]')].map((chip) => chip.textContent);

    expect(result).toEqual(['Source Name']);
  });

  /** Off was a header chip of its own, so turning the header back on meant picking its saved text again from scratch. */
  test('brings back the same header text when the Header switch goes off and on', () => {
    const start = withComplication();
    const doc = applyChange(face, start, { type: 'savePanel', panel: { ...start.library[0], header: 'own', ownText: 'RUN' } }).doc;
    const header = '.plugin-editor-flags .look-card-flag:first-child';

    mountView(doc, doc.library[0].id as string);
    tap(header);
    const off = document.querySelector('[aria-label="Header text"]');

    tap(header);

    const result = [off, document.querySelector<HTMLButtonElement>(header)?.getAttribute('aria-pressed'), [...document.querySelectorAll('[aria-label="Header text"] button[aria-pressed="true"]')].map((chip) => chip.textContent)];

    expect(result).toEqual([null, 'true', ['Custom']]);
  });

  /** Escape left the editor open on a computer, though the browser's back closed it. */
  test('goes back on Escape, as the browser back does', () => {
    const back = vi.spyOn(history, 'back').mockImplementation(() => {});

    mountView(emptyDoc(), newEditId('2x2'));

    act(() => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });

    const result = back.mock.calls.length;

    back.mockRestore();
    expect(result).toBe(1);
  });

  /** One Escape over the editor's colour picker would close the picker and the editor under it. */
  test('stays open on an Escape a sheet over it takes', () => {
    const back = vi.spyOn(history, 'back').mockImplementation(() => {});

    mountView(emptyDoc(), newEditId('2x2'));
    const leave = joinSheets(() => {});

    act(() => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });

    const result = back.mock.calls.length;

    leave();
    back.mockRestore();
    expect(result).toBe(0);
  });

  /** A goal of -5 turned into 0.1 as the box let go, with nothing on the page saying why. */
  test('says why a goal under zero is lifted to 0.1', () => {
    const picked = toggleField(draftFor('new:1x2', []) as PanelDef, plugin, source, living, living.fields[0]);
    const panel: PanelDef = { ...picked, id: 'p1', gauges: [{ mode: 'goal', goal: 10, word: 'goal' }] };
    const doc = applyChange(face, emptyDoc(), { type: 'savePanel', panel }).doc;

    mountView(doc, 'p1');
    const box = document.querySelector<HTMLInputElement>('.plugin-editor-goal input') as HTMLInputElement;

    act(() => {
      box.value = '-5';
      box.dispatchEvent(new Event('input', { bubbles: true }));
    });

    act(() => {
      box.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    });

    const result = [document.querySelector<HTMLInputElement>('.plugin-editor-goal input')?.value, document.querySelector('.plugin-editor-gauge [role="status"]')?.textContent];

    expect(result).toEqual(['0.1', 'A goal has to be above zero. The lowest is 0.1.']);
  });

  /** A new panel had no saved header to give back, so Custom typed as Lounge came back on as Source Name. */
  test('brings back a header text picked in this visit but not saved yet', () => {
    const header = '.plugin-editor-flags .look-card-flag:first-child';
    const custom = () => [...document.querySelectorAll<HTMLButtonElement>('[aria-label="Header text"] button')].find((chip) => chip.textContent === 'Custom');

    mountView(emptyDoc(), newEditId('2x2'));
    act(() => custom()?.click());
    tap(header);

    tap(header);

    const result = [...document.querySelectorAll('[aria-label="Header text"] button[aria-pressed="true"]')].map((chip) => chip.textContent);

    expect(result).toEqual(['Custom']);
  });

  /** The tabs and Place keep each size as they go, so a Cancel offered with nothing in view to drop read as taking back what they kept. */
  test('greys Discard Changes until the size in view has an edit, and again once Place keeps it', () => {
    const discard = '.plugin-editor-foot .plugin-editor-button:not(.is-primary)';
    const disabled = () => document.querySelector<HTMLButtonElement>(discard)?.disabled;

    mountView(emptyDoc(), newEditId('1x2', 1));
    const opened = disabled();

    tap('.plugin-editor-flags .look-card-flag:last-child');
    const edited = disabled();

    tap('.plugin-area-place');

    const result = [document.querySelector(discard)?.textContent, opened, edited, disabled()];

    expect(result).toEqual(['Discard Changes', true, false, true]);
  });

  /** Once placed the size had no way off the open layout but Delete, which threw its look away on every layout. */
  test('takes the size in view off the open layout with Remove, keeping its look and the edits not kept yet', () => {
    const doc = withComplication();
    const view = mountView(doc, doc.library[0].id as string);

    tap('.plugin-editor-flags .look-card-flag:last-child');
    tap('.plugin-area-remove');
    const state = view.state;

    const result = state && [state.editing, state.history.now.layouts[0].blocks.length, state.history.now.library.map((panel) => panel.border), document.querySelector<HTMLButtonElement>('.plugin-editor-foot .plugin-editor-button:not(.is-primary)')?.disabled];

    expect(result).toEqual([doc.library[0].id, 0, [true], false]);
  });
});

describe("a complication's Remove on a second variation", () => {
  afterEach(() => {
    render(null, document.body);
  });

  /** A second variation at the size, as an import brings in, showed Remove for the twin on the layout, and the tap did nothing. */
  test('offers no Remove on a variation the open layout does not show', () => {
    const start = withComplication();
    const doc = applyChange(face, start, { type: 'library', library: [...start.library, { ...start.library[0], id: 'p9' }], note: '' }).doc;

    mountView(doc, 'p9');

    const result = [document.querySelectorAll('.plugin-area-on').length, document.querySelectorAll('.plugin-area-remove').length];

    expect(result).toEqual([1, 0]);
  });
});

describe('editorTitle', () => {
  /** The editor read Plugin Panel over a complication, so the wearer could not tell which one they had opened. */
  test('names the complication a size with no variation yet follows', () => {
    const result = editorTitle(newEditId('2x2', 3), []);

    expect(result).toBe('Complication 3');
  });

  /** A plugin panel's page has to say which panel it is, and a new one has no name to give. */
  test('names a plugin panel by its saved name, and a new one Plugin Panel', () => {
    const home = { ...(draftFor(newEditId('1x2'), []) as PanelDef), id: 'p1', name: 'Home' };

    const result = [editorTitle('p1', [home]), editorTitle(newEditId('1x2'), [home])];

    expect(result).toEqual(['Home', 'Plugin Panel']);
  });
});

describe('keptPick', () => {
  /** The from a panel saved, at a position or an id, on the source the spec's catalogue reads. */
  const fromAt = (id: string, label: string) => ({ plugin: { uuid: UUID, name: 'Home Hub' }, source: 'home/sensors', instance: { id, label }, fields: ['temperature'] });

  /**
   * A panel made on the settings site saves #0. Once the phone reads the source its instances carry their own
   * ids, and the list showed no row picked, so the panel looked like it read nothing.
   */
  test('keeps a panel saved as #0 picked against a read with real ids', () => {
    const result = keptPick([plugin], fromAt('#0', 'First Sensors'))[0].sources[0].instances.find((each) => each.id === '#0');

    expect([result?.label, result?.fields.find((field) => field.property === 'temperature')?.value]).toEqual(['First Sensors', '20 C']);
  });

  /** A panel whose plugin is not on the phone, such as one an import brought, still lists under its own name. */
  test('lists a plugin the phone does not have with the fields the panel saved', () => {
    const missing = { plugin: { uuid: '77e6eeb3-340a-46f8-ba39-5e2000b6fce3', name: 'Stocks + Crypto' }, source: 'finance/stock', instance: { id: 'AAPL', label: 'AAPL' }, fields: ['price'] };

    const result = keptPick([plugin], missing)[0];

    expect([result.name, result.sources[0].label, result.sources[0].instances[0].fields.map((field) => field.property)]).toEqual(['Stocks + Crypto', 'Finance: Stock', ['price']]);
  });

  /** A pick the read already holds adds nothing, so the list never shows one instance twice. */
  test('leaves the list alone when the read holds the pick', () => {
    const list = [plugin];

    const result = keptPick(list, fromAt('garage', 'Garage'));

    expect(result).toBe(list);
  });
});

describe('listingOf', () => {
  /** On the phone a missing plugin links to its listing when the framework knows it, so the wearer can install it. */
  test('links a plugin the framework knows to its store listing', () => {
    const result = listingOf('77e6eeb3-340a-46f8-ba39-5e2000b6fce3', undefined);

    expect(result).toBe('https://apps.repebble.com/stocks-crypto_aabbca2fe4f441deb2b5ace7');
  });
});

describe('Which One', () => {
  const site: PanelCatalogue = {
    plugins: [{ uuid: UUID, name: 'Home Hub', sources: [{ category: 'home', items: ['sensor'], properties: { temperature: ['numericValue'], door: ['shortText'] }, supportsMultiple: true }] }],
    copy: { [UUID]: { name: 'Home Hub', sources: { 'home/sensor': [{ id: '#0', name: 'First Sensor', values: {} }] } } },
    complications: [],
  };
  const hub = pickOptions(site).plugins[0];
  const sensor = hub.sources[0];

  /** The watch finds #n by position, so Third has to save as #2. */
  test('saves a position as #n', () => {
    const result = whichInstance(sensor, { at: 2 });

    expect([result?.id, result?.label]).toEqual(['#2', 'Third Sensor']);
  });

  /** An id the wearer knows saves as typed, so the watch matches it exactly. */
  test('saves a typed id as typed', () => {
    const result = whichInstance(sensor, { id: ' sensor.kitchen ' });

    expect([result?.id, result?.label]).toEqual(['sensor.kitchen', 'sensor.kitchen']);
  });

  /** An empty id would save a panel that matches nothing, so By Id refuses it. */
  test('refuses an empty id', () => {
    const result = whichInstance(sensor, { id: '  ' });

    expect(result).toBeNull();
  });

  /** Switching from a position to an id moves the picked fields over rather than dropping them. */
  test('keeps the picked fields when the choice moves', () => {
    const draft = toggleField(draftFor('new:2x2', []) as PanelDef, hub, sensor, whichInstance(sensor, { at: 0 }) as PickInstance, sensor.instances[0].fields[1]);

    const result = movedTo(draft, hub, sensor, whichInstance(sensor, { id: 'sensor.door' }) as PickInstance).from;

    expect([result?.instance.id, result?.fields]).toEqual(['sensor.door', ['door']]);
  });
});

describe('idMissing', () => {
  /**
   * With fields picked from a source, a tap on By Id or an id typed and cleared leaves the draft on its old
   * instance while the list shows nothing picked, so a save would keep a pick the wearer cannot see.
   */
  test('holds a save back while By Id is empty over the source the panel reads', () => {
    const draft: PanelDef = { ...(draftFor('new:1x2', []) as PanelDef), from: { plugin: { uuid: UUID, name: 'Home Hub' }, source: 'home/sensor', instance: { id: '#0', label: 'First Sensor' }, fields: ['door'] } };

    const result = [idMissing(draft, { [UUID + ' home/sensor']: { id: ' ' } }), idMissing(draft, { [UUID + ' home/other']: { id: '' } })];

    expect(result).toEqual([true, false]);
  });
});

describe('searchPlugins', () => {
  const named = (name: string, uuid: string) => ({ uuid, name, sources: [] });
  const list = [named('Air & Pollen', 'a'), named('Home Assistant WS', 'h'), named('Weather Enhanced', 'w')];

  /** With about 120 plugins the panel's own would open far down the list, so it comes first whatever is typed. */
  test("puts the panel's plugin first and never filters it out", () => {
    const result = searchPlugins(list, 'weather', 'h').map((each) => each.name);

    expect(result).toEqual(['Home Assistant WS', 'Weather Enhanced']);
  });
});
