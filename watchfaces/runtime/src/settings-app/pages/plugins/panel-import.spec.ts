/**
 * Specs for bringing pasted plugin panels into Runtime's library.
 *
 * Runtime has one size, so a panel exported from a face with bigger ones has to come in as a Slot rather than be
 * refused, and the wearer has to be told it lost its other readings.
 */

import { describe, expect, test } from 'vitest';
import { exportPanels } from '../../../../paf/ts/readings/plugin-panels';
import { RUNTIME_CONTROLS } from '../../services/plugins';
import { plugin } from '../../testing/plugin-fixtures';
import { RUNTIME_SIZES } from './runtime-ports';
import { readImport } from './panel-import';

/** What the import reads of the face's ports. */
const PORTS = { sizes: RUNTIME_SIZES, controls: RUNTIME_CONTROLS };

describe('readImport', () => {
  /** A Gridlock panel of three readings would otherwise be refused, and Runtime could take nothing from those faces. */
  test('brings a bigger panel in as a Slot keeping its first reading', () => {
    const big = plugin('x', 'Weather Station', undefined, { size: '2x4', style: 'rows', from: { plugin: { uuid: '11111111-2222-3333-4444-555555555555', name: 'Home Hub' }, source: 'home/sensor', instance: { id: 'roof', label: 'Roof' }, fields: ['temp', 'wind', 'rain'] } });

    const result = readImport(PORTS, [], exportPanels([big]));

    expect([result.library?.map((panel) => [panel.size, panel.style, panel.from?.fields]), result.words]).toEqual([[['1x2', 'big', ['temp']]], 'Took 1 panel. 1 came in as a Slot with its first reading.']);
  });

  /**
   * Runtime offers none of the look controls, so a panel comes in as the editor would leave it. Kept as another face
   * saved it, the panel would change under the wearer the first time they opened it and pressed Done.
   */
  test('puts the look another face saved back to the defaults', () => {
    const coloured = plugin('x', 'Garage', undefined, { border: false, colours: { accent: '#FF0000', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' } });

    const result = readImport(PORTS, [], exportPanels([coloured])).library?.[0];

    expect([result?.border, result?.colours.accent]).toEqual([true, 'theme']);
  });
});
