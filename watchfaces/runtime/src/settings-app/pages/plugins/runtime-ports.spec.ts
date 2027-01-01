/**
 * Specs for Runtime's answers to the plugin pages.
 *
 * The plugin pages never read the setups themselves, so a wrong answer here shows on the Plugins tab as a panel
 * placed on the wrong setup, a Place button that puts a readout over one the wearer picked, or an editor
 * picture the wrong size. What is worth pinning is where a panel from the Plugins tab lands, what each setup
 * places, and that taking a panel off a setup it is not on asks for nothing.
 */

import { describe, expect, test } from 'vitest';
import { READOUT_NOTHING } from '../../models/readouts';
import { loadOpening, openFace } from '../../testing/fixtures';
import { PICK_1, PICK_2, plugin, withSlots } from '../../testing/plugin-fixtures';
import { runtimePorts } from './runtime-ports';

/** No picture, since a spec draws nothing. */
const STUB = () => null;

/** The app's own save with all five setups full, Day on Setup 1, with two plugin readouts on Setup 1 and one on Setup 3. */
function placed() {
  const library = [plugin('p1', 'Garage', 1), plugin('p2', 'Kettle', 2), plugin('p3', 'Unplaced')];
  const one = withSlots(openFace(loadOpening('app-five-full')), library, 0, [PICK_1, 3, PICK_2, READOUT_NOTHING]);

  return withSlots(one, library, 2, [0, PICK_2, 0, 0]);
}

describe('layouts', () => {
  /** The readings budget counts these lists, so a setup missing a panel would let a save past what the watch holds. */
  test('lists the plugin readouts of each setup in slot order', () => {
    const result = runtimePorts(STUB).layouts(placed());

    expect(result).toEqual([['p1', 'p2'], [], ['p2'], [], []]);
  });
});

describe('firstSpot', () => {
  /** A Place from the Plugins tab goes in a slot on Nothing, so it never covers a readout the wearer picked. */
  test('is the first slot on Nothing', () => {
    const result = runtimePorts(STUB).firstSpot(placed(), 0, '1x2');

    expect(result).toBe(3);
  });

  /** With every slot showing something, Place has to say there is no room rather than pick a slot to cover. */
  test('is none when no slot is on Nothing', () => {
    const result = runtimePorts(STUB).firstSpot(placed(), 2, '1x2');

    expect(result).toBeNull();
  });
});

describe('takeOff', () => {
  /** A Remove for a setup that does not show the panel would take an undo step that changes nothing. */
  test('asks for nothing on a setup the panel is not on', () => {
    const result = runtimePorts(STUB).takeOff(placed(), 2, 'p1');

    expect(result).toBeNull();
  });
});

describe('panelPx', () => {
  /**
   * The editor's picture is cut from the setup's desktop, so its box has to follow that desktop's widest slot:
   * Desktop 2000's on Setup 1 and Norton Commander's on Setup 2.
   */
  test('follows the desktop of the setup it is asked for', () => {
    const face = placed();
    const ports = runtimePorts(STUB);

    const result = [ports.panelPx('1x2', face, 0), ports.panelPx('1x2', face, 1)];

    expect(result).toEqual([
      { width: 84, height: 35 },
      { width: 124, height: 24 },
    ]);
  });
});
