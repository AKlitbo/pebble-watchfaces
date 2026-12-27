/**
 * Specs for the layout builder's Plugin panel logic.
 *
 * The panel a tile drags in and when a tile greys out decide whether a wearer's placements keep reading
 * the right panel. A slip here shows another panel's reading, or lets a save past what the watch holds.
 */

import { describe, test, expect } from 'vitest';
import type { PanelDef } from '../../../paf/ts/readings/plugin-panels';
import {
  complicationPanel,
  copyName,
  newComplicationPanel,
  resized,
  sizesByNumber,
  tileReason,
  NUMBERS_FULL,
  READINGS_FULL,
} from './model';
import type { Budget } from './model';

const FIRST = 80;

/** A plugin field panel, with two fields unless told otherwise. */
function panel(id: string, size: PanelDef['size'] = '2x2', fields = ['state', 'changed']): PanelDef {
  return {
    id: id,
    name: id,
    size: size,
    style: 'big',
    header: 'name',
    ownText: '',
    colours: { accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' },
    from: { plugin: { uuid: '0f2a3b4c-5d6e-4f70-8192-a3b4c5d6e7f8', name: 'Home' }, source: 'home/entities', instance: { id: 'garage', label: 'Garage Door' }, fields: fields },
  };
}

/** Where the readings stand, with the given readings used and panels placed. */
function budget(used: number, placed: string[], complications: number[] = []): Budget {
  return { used: used, placed: new Set(placed), placedComplications: new Set(complications) };
}

/** Sixteen panels placed, as by a face full of panels, which takes every watch number. */
function fullPlaced(): string[] {
  const placed: string[] = [];

  for (let number = 1; number <= 16; number++) {
    placed.push('p' + number);
  }

  return placed;
}

describe('greying a tile', () => {
  /** Moving a placed panel to another layout adds nothing, so its tile must stay live even at 16 readings. */
  test('keeps a placed panel\'s tile live when the readings are full', () => {
    const result = tileReason(panel('p1'), budget(16, fullPlaced()));

    expect(result).toBeUndefined();
  });

  /** A save past 16 readings is refused, so a tile that would push past it has to grey out first. */
  test('greys a panel whose fields would pass the readings', () => {
    const result = tileReason(panel('new'), budget(15, ['other']));

    expect(result).toBe(READINGS_FULL);
  });

  /** A layout can only name a panel by number, so with all sixteen taken a new panel cannot be placed. */
  test('greys a new panel when every number is taken', () => {
    const result = tileReason(panel('new', '1x2', ['state']), budget(10, fullPlaced()));

    expect(result).toBe(NUMBERS_FULL);
  });

  /** Panels following one complication share its slot, so a second one adds no reading. */
  test('lets a second panel follow a placed complication at 16 readings', () => {
    const second = newComplicationPanel([], 2, '1x4', 'c2');

    const result = tileReason(second, budget(16, ['c1'], [2]));

    expect(result).toBeUndefined();
  });
});

describe('complication tiles', () => {
  /** Dragging Complication 3 onto Day then Night must reuse one panel, or it takes two numbers and fills the library with copies. */
  test('reuses a panel already following the complication at that size', () => {
    const held = newComplicationPanel([], 3, '1x2', 'c3');

    const result = complicationPanel([panel('a'), held], 3, '1x2');

    expect(result).toBe(held);
  });

  /** A weather complication's instance is a place, so a new panel naming the instance read BUCKEYE over a pressure. */
  test('names a new complication panel by its field', () => {
    const result = newComplicationPanel([], 1, '1x2', 'c1').header;

    expect(result).toBe('field');
  });

  /** Panels following one complication draw one bar, so a new one has to take the gauge already chosen. */
  test('starts a new size on the gauge another panel following it has', () => {
    const sharing = { ...newComplicationPanel([], 1, '1x2', 'c1'), gauges: [{ mode: 'goal' as const, goal: 10000, word: 'goal' as const }] };

    const result = newComplicationPanel([sharing], 1, '2x2', 'c1b');

    expect(result.gauges).toEqual([{ mode: 'goal', goal: 10000, word: 'goal' }]);
  });
});

describe('naming a copy', () => {
  /** The checks count a name's bytes, so a copy cut by characters would be refused when shared and imported again. */
  test('cuts a long accented name so the copy fits the bytes a name holds', () => {
    const result = copyName('Température extérieure du jardin', []);

    expect(new TextEncoder().encode(result).length).toBeLessThanOrEqual(32);
    expect(result.endsWith(' copy')).toBe(true);
  });

  /** Two copies with one name could not be told apart in the palette or the section. */
  test('numbers a copy whose name the library already holds', () => {
    const result = copyName('Garage', [panel('a'), { ...panel('b'), name: 'Garage copy' }]);

    expect(result).toBe('Garage copy 2');
  });
});

describe('a panel at another size', () => {
  /** A smaller size draws fewer fields, so fields and gauges past what it holds would point at nothing on the watch. */
  test('cuts the fields and gauges to the new size and draws a one row size Big', () => {
    const rows: PanelDef = { ...panel('p1'), style: 'rows', gauges: [{ mode: 'plugin' }, { mode: 'off' }] };

    const result = resized(rows, '1x2');

    expect([result.size, result.style, result.from && result.from.fields, result.gauges]).toEqual(['1x2', 'big', ['state'], [{ mode: 'plugin' }]]);
  });
});

describe('reading the page', () => {
  /** After a reinstall the library is rebuilt from the kept text, and each panel's size can only come from a layout placing it. */
  test('takes each number\'s size from the first layout that places it', () => {
    const result = sizesByNumber([[{ module: 80, row: 0, col: 0, w: 4, h: 1 }], [{ module: 80, row: 0, col: 0, w: 2, h: 2 }, { module: 82, row: 2, col: 0, w: 2, h: 2 }]], FIRST);

    expect(result).toEqual({ 1: '1x4', 3: '2x2' });
  });
});
