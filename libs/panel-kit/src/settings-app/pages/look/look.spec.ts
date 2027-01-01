/**
 * Specs for the Look page's colour plumbing.
 *
 * The picker works in css and the appearance string keeps Pebble argb bytes, so a panel's colours go out
 * to the picker and come back on every apply. A channel left mono has to come back as mono rather than a
 * colour, or a wearer who only changed the accent finds the rest of the panel painted too.
 *
 * The pictures all draw at one scale, so a 1x2 stays half as wide as a 1x4 and none is squeezed into
 * another size's box. The stylesheet decides from the same two widths when a size's switches fit beside
 * its picture. A card says which size the open layout shows its panel at, so the block it picks matters. The
 * open layout's cards come in watch order with a part drawn inside a panel right after it, so the wearer finds
 * the UV index under the Weather Now that draws it, and a card says whose colours those parts take.
 *
 * A card shows one size at a time under its size tabs. It has to open on the size the open layout shows, or the
 * wearer recolours a picture that is not the one on their watch.
 *
 * A built-in panel's colour picker paints the panel in the staged colours, so what it shows has to be what Apply
 * saves, and a picture that cannot repaint has to give way to the stand-in.
 */

import { describe, expect, test } from 'vitest';
import { face } from '../../../../../../watchfaces/gridlock/src/settings-app/face';
import { lookPanels } from './look-cards';
import { LOOK_SCALE, cardBlocks, colourRecordOf, insideLine, orderedModules, pickerExample, pickerValuesOf, placedRows, sizeBox } from './look.ts';
import { THEME_MONO } from '../../models/panel-colours';
import { placedFrom } from '../../services/store/doc';
import { UNSET } from '../../../../paf/plugins/settings/app/colour/colour-picker/colour-picker.ts';

// red and white in the Pebble 64, as the argb bytes the appearance string keeps
const RED = 0xf0;
const WHITE = 0xff;

describe('pickerValuesOf and colourRecordOf', () => {
  /** An apply with nothing changed has to write back the same bytes, or opening the picker repaints the panel. */
  test('gives back the same record after a trip through the picker', () => {
    const colors = { 7: { accent: RED, value: WHITE, icon: null, subtitle: null } };

    const result = colourRecordOf(pickerValuesOf(colors, 7));

    expect(result).toEqual({ accent: RED, value: WHITE, icon: null, subtitle: null, background: null });
  });

  /** A panel with no record yet shows every channel as mono in the picker, not as black. */
  test('shows a panel with no colours as mono on every channel', () => {
    const result = pickerValuesOf({}, 7);

    expect(result).toEqual({ accent: UNSET, value: UNSET, icon: UNSET, subtitle: UNSET, background: UNSET });
  });

  /** A colour outside the Pebble 64 cannot reach the watch, so it saves as mono rather than as a wrong byte. */
  test('saves a colour outside the Pebble 64 as mono', () => {
    const result = colourRecordOf({ accent: '#123456', value: UNSET, icon: UNSET, subtitle: UNSET, background: UNSET });

    expect(result.accent).toBeNull();
  });
});

describe('sizeBox', () => {
  /** Each size keeps the watch's own proportions, so a 2x4 never shows squeezed into a 1x4's strip. */
  test('draws every size at the same scale', () => {
    const result = ['1x2', '1x4', '2x2', '2x4'].map((size) => sizeBox(size));

    expect([LOOK_SCALE, result]).toEqual([
      1.25,
      [
        { width: 118, height: 50 },
        { width: 240, height: 50 },
        { width: 118, height: 104 },
        { width: 240, height: 104 },
      ],
    ]);
  });
});

describe('cardBlocks', () => {
  const clock = { value: 7, label: 'Digital Clock', sizes: ['1x4', '2x2'] };

  /** A Plugin panel block carries a module number of its own, so it never stands in for a built-in panel on the card's line. */
  test('skips a Plugin panel block', () => {
    const blocks = [{ id: 'p', module: 7, row: 0, col: 0, w: 2, h: 1, plugin: 'lib1' }];

    const result = cardBlocks(clock, blocks);

    expect(result).toEqual([]);
  });
});

describe('orderedModules', () => {
  const modules = lookPanels(face.data.modules);

  /** The UV index drawn inside Weather Now has to sit under it, or the wearer looks for its colours at the far end of the list. */
  test('lists the layout\'s panels in watch order with a part inside right after its panel', () => {
    const blocks = placedFrom(face.parse('2,2,0,2,1;27,0,0,4,2'));

    const result = orderedModules(face, modules, blocks).onLayout.map((module) => module.label);

    expect(result).toEqual(['Weather Now', 'UV', 'Battery']);
  });
});

describe('insideLine', () => {
  /** A card that hides whose colours its inside parts take sends the wearer to the wrong card to recolour them. */
  test.each([
    ['Watch & Phone Battery', 'The part inside takes Phone Battery’s colours.'],
    ['Daily Goals', 'The parts inside take the colours of Steps, Calories, and Activity.'],
    ['Battery', null],
  ])('says whose colours the parts inside %s take', (label, expected) => {
    const module = face.data.modules.find((each) => each.label === label);

    const result = module ? insideLine(face.data.modules, module) : 'no card';

    expect(result).toBe(expected);
  });
});

describe('size tabs', () => {
  const clock = { value: 1, label: 'Digital Clock', sizes: ['1x4', '2x2'] };

  /** A card that opens on its first size while the watch shows another has the wearer switching the wrong picture. */
  test('finds the size the open layout shows', () => {
    const blocks = [{ id: 'b', module: 1, row: 0, col: 0, w: 2, h: 2 }];

    const result = placedRows(clock, blocks);

    expect(result).toEqual([1]);
  });

  /** A panel that is not on the layout shows no size as placed, so its card opens on its first one. */
  test('finds no size when the layout does not show the panel', () => {
    const blocks = [{ id: 'a', module: 3, row: 0, col: 0, w: 2, h: 1 }];

    const result = placedRows(clock, blocks);

    expect(result).toEqual([]);
  });
});

describe('pickerExample', () => {
  // a panel off Gridlock's list, by its id
  const panel = (value: number) => {
    const found = face.data.modules.find((each) => each.value === value);

    if (!found) {
      throw new Error('Gridlock has no panel ' + value);
    }

    return found;
  };
  const BATTERY = 2;
  const STACKED_CLOCK = 78;
  // Battery saved with a red accent, under Mono Dark, where every channel is white and the sub light grey
  const saved = { colors: { [BATTERY]: { accent: RED, value: null, icon: null, subtitle: null } }, headerless: {}, borderless: {} };

  /** The picker shows what Apply will save, so a staged accent has to paint over the one already saved. */
  test('paints a staged accent in place of the saved one', () => {
    const staged = { accent: '#0000FF', value: UNSET, icon: UNSET, subtitle: UNSET, background: UNSET };

    const result = pickerExample(face.data, saved, THEME_MONO, panel(BATTERY), '1x2', staged);

    expect([result.picture?.kind, result.paint.slots[0]]).toEqual(['mask', { accent: '#0000FF', value: '#FFFFFF', icon: '#FFFFFF', subtitle: '#0000FF', background: '#000000' }]);
  });

  /** Reset to Theme in the picker has to show the theme's colour, or the wearer sees the old colour they just cleared. */
  test("paints a channel reset to Theme in the theme's colour, not the saved one", () => {
    const staged = { accent: UNSET, value: UNSET, icon: UNSET, subtitle: UNSET, background: UNSET };

    const result = pickerExample(face.data, saved, THEME_MONO, panel(BATTERY), '1x2', staged);

    expect(result.paint.slots[0]).toEqual({ accent: '#FFFFFF', value: '#FFFFFF', icon: '#FFFFFF', subtitle: '#AAAAAA', background: '#000000' });
  });

  /** A shot never repaints, so the picker keeps the stand-in rather than a picture that ignores every pick. */
  test('keeps the stand-in for a panel with no mask', () => {
    const staged = { accent: '#0000FF', value: UNSET, icon: UNSET, subtitle: UNSET, background: UNSET };

    const result = pickerExample(face.data, saved, THEME_MONO, panel(STACKED_CLOCK), '2x2', staged);

    expect(result.picture).toBeNull();
  });
});
