/**
 * Specs for the pick a complication panel was made for.
 *
 * A complication panel follows its slot, so when the wearer changes the pick in the Pebble app its look and
 * goal stay set for the old reading. The stamp is how the Plugins page notices. What is worth pinning is when
 * it speaks: a warning that never shows leaves a goal of 10000 on a battery level, and one that shows with
 * nothing changed teaches the wearer to ignore it.
 *
 * A panel's view also carries the caption the phone sends under each gauge. It follows the phone's own rule,
 * since the editor's tags count the watch's caption lines from it and a caption the phone never sends would
 * hide a field the watch draws.
 */

import { describe, expect, test } from 'vitest';
import type { PanelCatalogue } from '../../../paf/ts/readings/plugin-panels';
import type { LibraryPanel } from '../store/doc';
import { panelView, stampChange, pickStamp, restamped, withoutStamps } from './plugin-view';
import type { FieldGauge, PanelDef } from '../../../paf/ts/readings/plugin-panels';
import type { NumberKind } from '../../../paf/ts/plugin-sources/plugin-copy';

const BATTERY = { category: 'phone', item: 'battery', index: 0, property: 'level' };
const STEPS = { category: 'health', item: 'today', index: 0, property: 'steps' };

/** A catalogue with Complication 2 picked as the given pick, under the given name. */
function picking(pick: typeof BATTERY | null, value: string): PanelCatalogue {
  const entry = pick ? { number: 2, label: 'Complication 2', value, pick } : { number: 2, label: 'Complication 2', value: '' };

  return { plugins: [], copy: {}, complications: [entry] };
}

/** A panel following Complication 2, stamped as made for the battery unless told otherwise. */
function following(madeFor: LibraryPanel['madeFor'] | null = { ...BATTERY, value: 'Phone: Battery' }): LibraryPanel {
  const panel: LibraryPanel = { id: 'p1', name: 'Complication 2', size: '1x2', style: 'big', header: 'field', ownText: '', colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' }, complication: 2 };

  if (madeFor) {
    panel.madeFor = madeFor;
  }

  return panel;
}

describe('pickStamp', () => {
  /** A panel made now has to remember what it was made for, or a later change of pick goes unnoticed. */
  test('stamps the pick a complication shows now', () => {
    const result = pickStamp(picking(BATTERY, 'Phone: Battery'), 2);

    expect(result).toEqual({ ...BATTERY, value: 'Phone: Battery' });
  });
});

describe('stampChange', () => {
  /** The case the stamp exists for: the wearer changed the pick in the Pebble app and the variation still looks set for the battery. */
  test('names both picks when the pick changed', () => {
    const result = stampChange(following(), picking(STEPS, 'Health: Steps'));

    expect(result).toEqual({ was: 'Phone: Battery', now: 'Health: Steps' });
  });

  /** Changing the pick back makes the variation right again, so the warning has to go with it. */
  test('says nothing once the pick is changed back', () => {
    const result = stampChange(following(), picking(BATTERY, 'Phone: Battery'));

    expect(result).toBeNull();
  });

  /** The Pebble app can rename a pick, and the same pick under a new name is no change for the wearer. */
  test('goes by the pick rather than its name', () => {
    const result = stampChange(following(), picking(BATTERY, 'Phone: Battery Level'));

    expect(result).toBeNull();
  });

  /** A panel brought in by an import has no stamp and takes the pick it has, or every imported panel would warn at once. */
  test('says nothing for a panel with no stamp', () => {
    const result = stampChange(following(null), picking(STEPS, 'Health: Steps'));

    expect(result).toBeNull();
  });

  /** A complication left unassigned in the Pebble app shows nothing at all, which its card already says. */
  test('says nothing for an unassigned complication', () => {
    const result = stampChange(following(), picking(null, ''));

    expect(result).toBeNull();
  });
});

describe('restamped', () => {
  /** Saving the variation's editor is the wearer saying it suits the new pick, so the warning must clear. */
  test('stamps a saved panel with the pick it shows now', () => {
    const catalogue = picking(STEPS, 'Health: Steps');

    const result = stampChange(restamped(following(), catalogue), catalogue);

    expect(result).toBeNull();
  });

  /** A panel saved while its complication is unassigned keeps its stamp, so the old pick is still known. */
  test('keeps the stamp when there is nothing sure to stamp', () => {
    const result = restamped(following(), picking(null, '')).madeFor;

    expect(result).toEqual({ ...BATTERY, value: 'Phone: Battery' });
  });
});

describe('withoutStamps', () => {
  /** A stamp names a pick on this phone, so an export carrying it would warn on another phone for nothing. */
  test('leaves the stamp out of an export', () => {
    const result = withoutStamps([following()]).map((panel) => 'madeFor' in panel);

    expect(result).toEqual([false]);
  });
});

describe('panelView notes', () => {
  const UUID = '8a3f4c2e-1d5b-4e7a-9c0f-2b6d8e4a1c3f';

  /** A Big panel reading one value of the given kind under the given gauge, from an instance with the given name. */
  function viewOf(value: string, kind: NumberKind | null, gauge: FieldGauge, ahead = false, header: PanelDef['header'] = 'name', name = 'Living Room') {
    const panel: PanelDef = {
      name: 'Panel',
      size: '2x2',
      style: 'big',
      header,
      ownText: '',
      colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' },
      from: { plugin: { uuid: UUID, name: 'Hub' }, source: 'home/sensors', instance: { id: 'living', label: 'Living Room' }, fields: ['level'] },
      gauges: [gauge],
    };
    const catalogue: PanelCatalogue = {
      plugins: [],
      copy: { [UUID]: { name: 'Hub', sources: { 'home/sensors': [{ id: 'living', name, values: value === '--' ? {} : { level: value }, kinds: kind ? { level: kind } : {} }] } } },
      complications: [],
    };

    return panelView(panel, catalogue, ahead);
  }

  /** The first field's caption, as the picture draws it, or ahead of the first reading as the editor's tags count it. */
  const noteOf = (value: string, kind: NumberKind | null, gauge: FieldGauge, ahead = false) => viewOf(value, kind, gauge, ahead).fields[0].note;

  /** The watch draws a number's unit small beside it, and the copy keeps the two joined, so a big F showed beside 32.5. */
  test('takes the unit off a number for the watch to draw small', () => {
    const result = viewOf('32.5 F', 'number', { mode: 'plugin' }).fields[0].unit;

    expect(result).toBe('F');
  });

  /** A text reading's spaces are part of its words, so splitting one would draw half of it small. */
  test('keeps a text reading whole', () => {
    const result = viewOf('3 doors open', null, { mode: 'off' }).fields[0].unit;

    expect(result).toBe('');
  });

  /** The phone sends no caption for a goal with no word, so counting one hid the third pick the watch draws. */
  test('gives a goal with no word no caption', () => {
    const result = noteOf('7', 'number', { mode: 'goal', goal: 10 });

    expect(result).toEqual([]);
  });

  /** The phone sends OF 100% and the word for a percentage under the plugin's bar, which fills both lines on the square watch. */
  test('gives a percentage under the plugin bar with a word its caption', () => {
    const result = noteOf('80%', 'percent', { mode: 'plugin', word: 'left' });

    expect(result).toEqual(['OF 100%', 'LEFT']);
  });

  /** A plain number has no range to count from, so the phone sends no caption even when its text holds a slash. */
  test('gives a plain number no caption under the plugin bar', () => {
    const result = noteOf('7.2/12 kWh', 'number', { mode: 'plugin', word: 'limit' });

    expect(result).toEqual([]);
  });

  /** The copy has no range for a range reading, so it counts as starting at 0 and keeps its caption's place with dashes. */
  test('keeps a range caption with dashes for its top', () => {
    const result = noteOf('7.2 kWh', 'range', { mode: 'plugin', word: 'limit' });

    expect(result).toEqual(['OF --', 'LIMIT']);
  });

  /** The phone sends no caption for a reading with no number, so a picture drawing one showed a line the watch leaves for the next field. */
  test('draws no caption for a reading with no number', () => {
    const result = noteOf('--', null, { mode: 'goal', goal: 10, word: 'goal' });

    expect(result).toEqual([]);
  });

  /** The phone sends no caption for a property it found not to be a number, so a goal drew a bar on Gate 12 the watch never shows. */
  test('draws no goal caption on a reading that is not a number', () => {
    const result = noteOf('Gate 12', null, { mode: 'goal', goal: 10, word: 'goal' }, true);

    expect(result).toEqual([]);
  });

  /** The editor counts a goal's caption before the first reading, since the watch draws it once the reading lands. */
  test('counts a goal caption ahead of the first reading for the tags', () => {
    const result = noteOf('--', null, { mode: 'goal', goal: 10, word: 'goal' }, true);

    expect(result).toEqual(['OF 10', 'GOAL']);
  });

  /** The phone cuts a name to the 16 bytes a slot keeps, so a whole long name shrank every word in the picture. */
  test('cuts the name a hidden header leaves the way the phone does', () => {
    const result = viewOf('7', 'number', { mode: 'off' }, false, 'off', 'Llanfairpwllgwyngyll, Isle of Anglesey').named;

    expect(result).toBe('LLANFAIRPWLLGWYN');
  });

  /** The watch writes the field's label when the cut name comes out empty, so the picture drew a blank line it never shows. */
  test('falls back to the label for a name the header fonts cannot write', () => {
    const result = viewOf('7', 'number', { mode: 'off' }, false, 'off', '東京').named;

    expect(result).toBe('LEVEL');
  });
});

describe('panelView headers', () => {
  const UUID = '8a3f4c2e-1d5b-4e7a-9c0f-2b6d8e4a1c3f';
  const NOTES_UUID = '4f7c2a9e-8d1b-4e6a-a5c3-2b9d0e7f1a6c';
  const colours = { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' } as const;

  /** A panel saved from a source behind a permission the phone had not read, as a wearer exported it. */
  const notification: PanelDef = {
    name: 'Notification 1 (Needs Notificati',
    size: '2x2',
    style: 'rows',
    header: 'name',
    ownText: '',
    colours,
    from: { plugin: { uuid: NOTES_UUID, name: 'Notifications' }, source: 'notifications/notification', instance: { id: '#0', label: 'Notification 1 (Needs Notificati' }, fields: ['body', 'name', 'app'] },
  };

  /** A panel reading the living room's state under a Name header. */
  const living: PanelDef = {
    name: 'Front of the House',
    size: '2x2',
    style: 'big',
    header: 'name',
    ownText: '',
    colours,
    from: { plugin: { uuid: UUID, name: 'Hub' }, source: 'home/sensors', instance: { id: 'living', label: 'Living Room' }, fields: ['state'] },
  };

  const catalogue: PanelCatalogue = {
    plugins: [],
    copy: { [UUID]: { name: 'Hub', sources: { 'home/sensors': [{ id: 'living', name: 'Living Room', values: { state: 'OpenMet' } }] } } },
    complications: [],
  };

  /**
   * The picture headed the panel with its own name, squeezed small enough to clip, where the watch draws the field's
   * name, since the panel's name never reaches the watch and an unread source has no instance name yet.
   */
  test('heads a Name header with the first field before the source is read', () => {
    const result = panelView(notification, catalogue).header;

    expect(result).toBe('BODY');
  });

  /** The phone writes the instance's name into the header, not the panel's own name, so the two disagreed. */
  test('heads a Name header with the instance\'s name rather than the panel\'s', () => {
    const result = panelView(living, catalogue).header;

    expect(result).toBe('LIVING ROOM');
  });

  /** A complication panel set to its instance's name draws the weather place on the watch, and the picture drew the field's name. */
  test('heads a complication\'s Name header with its instance\'s name', () => {
    const panel: PanelDef = { name: 'Complication 1', size: '2x2', style: 'big', header: 'name', ownText: '', colours, complication: 1 };
    const weather: PanelCatalogue = { ...catalogue, complications: [{ number: 1, label: 'Complication 1', value: 'Weather: Pressure', reading: '1013 hPa', name: 'BUCKEYE', pick: { category: 'weather', item: 'current', index: 0, property: 'pressure' } }] };

    const result = panelView(panel, weather).header;

    expect(result).toBe('BUCKEYE');
  });

  /** The phone sends a value in capitals, so the picture showed OpenMet where the watch shows OPENMET. */
  test('writes a value in capitals as the phone sends it', () => {
    const result = panelView(living, catalogue).fields[0].value;

    expect(result).toBe('OPENMET');
  });
});

describe('panelView positions', () => {
  const UUID = '8a3f4c2e-1d5b-4e7a-9c0f-2b6d8e4a1c3f';
  const catalogue: PanelCatalogue = {
    plugins: [],
    copy: {
      [UUID]: {
        name: 'Hub',
        sources: {
          'home/sensors': [
            { id: 'living', name: 'Living Room', values: { temperature: '20 C' } },
            { id: 'garage', name: 'Garage', values: { temperature: '12 C' } },
          ],
        },
      },
    },
    complications: [],
  };

  /** A Small panel reading the temperature of the instance saved under the given id. */
  function panelAt(id: string): PanelDef {
    return {
      name: 'Sensor',
      size: '1x2',
      style: 'big',
      header: 'name',
      ownText: '',
      colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' },
      from: { plugin: { uuid: UUID, name: 'Hub' }, source: 'home/sensors', instance: { id, label: 'Second Sensors' }, fields: ['temperature'] },
    };
  }

  /**
   * A panel made on the settings site saves a position. Once the phone has read the source its instances carry
   * their own ids, and matching by id alone left the panel reading dashes on the page while the watch showed 12 C.
   */
  test('reads a panel saved as #1 from the second instance the phone read', () => {
    const result = panelView(panelAt('#1'), catalogue);

    expect(result.fields[0].value).toBe('12 C');
  });

  /** A panel saved with an instance's own id still finds that instance wherever it sits. */
  test('reads a panel saved with an id from the instance with that id', () => {
    const result = panelView(panelAt('garage'), catalogue);

    expect(result.fields[0].value).toBe('12 C');
  });

  /** A position past what the source answered draws dashes, as the watch does, rather than another instance's value. */
  test('reads dashes for a position the source does not reach', () => {
    const result = panelView(panelAt('#4'), catalogue);

    expect(result.fields[0].value).toBe('--');
  });
});
