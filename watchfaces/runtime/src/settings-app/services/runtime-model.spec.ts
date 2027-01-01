/**
 * Specs for the plugin readout stores Runtime's model reads and writes: what a save writes beside the setups, and
 * what the page reads back.
 *
 * A slot names its panel by watch number, so the stores and the setup codes have to agree after every save, and a
 * reinstall that lost the phone's library has to get the placed readouts back from what the watch kept. Either
 * going wrong shows on the wrist as a slot drawing the wrong reading, or a readout quietly gone after the page
 * opens.
 */

import { describe, expect, test } from 'vitest';
import { KEPT_KEY, LIBRARY_KEY, PANELS_KEY } from '../../../paf/plugins/settings/app/plugins/numbered-panels';
import { runtimeModel } from './runtime-model';
import type { RuntimeFace } from '../models/doc.models';
import { loadOpening, openFace } from '../testing/fixtures';
import type { Opening } from '../testing/fixtures';
import { CATALOGUE, PICK_1, plugin, withSlots } from '../testing/plugin-fixtures';

const MODEL = runtimeModel();

/** The page reads nothing off the folded page, so the specs hand it an empty one. */
const NO_PAGE = { sections: [], defaults: {}, unknown: [] };

/**
 * The five-setup save with Garage on number 3 in the Night setup's slot 2, and Kettle on number 5 on Setup 4,
 * which has no job. The numbers are past the first on purpose, so a save that renumbers shows it.
 */
function placed(): RuntimeFace {
  const library = [plugin('p1', 'Garage', 3), plugin('p2', 'Kettle', 5)];
  const night = withSlots(openFace(loadOpening('app-five-full')), library, 1, [21, PICK_1 + 2, 15, 0]);

  return withSlots(night, library, 3, [1, 2, 3, PICK_1 + 4]);
}

/** What the phone keeps after one save of the part, laid over the opening. */
function saved(face: RuntimeFace): Opening {
  return { ...loadOpening('app-five-full'), ...MODEL.write(face, {}, null).values };
}

/** The part the page opens on from what the phone keeps. */
function reopen(values: Opening): RuntimeFace {
  return MODEL.read(values, NO_PAGE, 'emery', CATALOGUE).face;
}

/** Each slot of a setup as a reader names it: the library panel's name for a plugin readout, the pick otherwise. */
function named(face: RuntimeFace, setup: number): (string | number | undefined)[] {
  return (face.setups[setup]?.look.slots || []).map((pick) => (pick >= PICK_1 ? face.library.find((panel) => panel.number === pick - PICK_1 + 1)?.name : pick));
}

describe('a save', () => {
  /** The codes and the library go out from one handout, so a reopen has to find Garage in the Night setup's slot. */
  test('writes each slot under the number its panel holds in the library', () => {
    const result = named(reopen(saved(placed())), 1);

    expect(result).toEqual([21, 'Garage', 15, 0]);
  });

  /** A setup with no job names its panel by number too, so its readout has to survive the save and the next open. */
  test('keeps a plugin readout on a setup with no job through a reopen', () => {
    const result = named(reopen(saved(placed())), 3);

    expect(result).toEqual([1, 2, 3, 'Kettle']);
  });

  /** The watch draws the Night setup from READINGS_PANELS, so a save that left it empty would show a dash there. */
  test('places the Night setup panel in READINGS_PANELS', () => {
    const result = (saved(placed())[PANELS_KEY] as string).replace(/-/g, '').length > 0;

    expect(result).toBe(true);
  });
});

describe('a reopen', () => {
  /**
   * A reinstalled Pebble app has no library, but the watch hands back the panels it shows. Without the rebuild
   * the Night setup's Garage would read as Default and the first save would take it off the wrist.
   */
  test('rebuilds the library from what the watch kept', () => {
    const values = saved(placed());
    const reinstalled = { ...values, [LIBRARY_KEY]: '' };

    const face = reopen(reinstalled);

    const result = named(face, 1)[1] !== undefined;

    expect(result).toBe(true);
  });

  /** With the library and the kept panels both gone there is nothing to draw, so the slot goes back to Default. */
  test('puts a slot whose panel nothing names back to Default', () => {
    const values = { ...saved(placed()), [LIBRARY_KEY]: '', [KEPT_KEY]: '' };

    const result = reopen(values).setups[1]?.look.slots;

    expect(result).toEqual([21, 0, 15, 0]);
  });
});
