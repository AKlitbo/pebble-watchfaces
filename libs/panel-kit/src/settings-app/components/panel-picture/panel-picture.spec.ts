/**
 * Specs for the panel pictures.
 *
 * A round watch panel looks different in every spot, so its picture is painted from its strip's mask at the
 * spot it sits in. A wrong corner shows the panel as it looks somewhere else on the watch. A strip whose mask
 * failed keeps its shot, served under its own name.
 *
 * On the square watch a built-in panel's mask is painted in its colours, from the mask shot with the header off
 * when the panel draws without one, and a panel whose mask failed keeps its shot. Under a Mono theme a shot is the face's own shot in that theme, and only a panel with no such shot
 * shows the Vibrant one toned grey. The wrong folder shows white on black panels on a black on white layout.
 *
 * A Plugin panel's picked colours show in every theme, as the watch draws them. Its caption lines fill in the
 * watch's order, so a field the watch pushes off its lines is never drawn in the picture or tagged as shown.
 */

import { describe, expect, test } from 'vitest';
import { face as gridlock } from '../../../../../../watchfaces/gridlock/src/settings-app/face';
import { roundGrid } from '../../models/round-grid';
import { THEME_MONO_INVERSE, THEME_MONO, THEME_VIBRANT } from '../../models/panel-colours';
import type { PanelMasks, SettingsData } from '../../models/settings-data.models';
import { barPlace, boxCaption, boxColours, boxFontSize, defaultPaint, headerFit, maskFile, ringLabel, roundInset, roundPicture, rowCount, squarePicture, themedShot } from './panel-picture.ts';

const GRID = roundGrid(gridlock.round.ring);

/** A copy of masks with one panel's files left out, as masks.json leaves out a panel whose mask failed its check. */
function withoutMask(masks: PanelMasks, file: string): PanelMasks {
  return { ...masks, files: Object.fromEntries(Object.entries(masks.files).filter(([name]) => !name.endsWith('/' + file))) };
}

/** Gridlock's data with a panel's square and round masks left out and its Mono Dark shots kept, as for a plain panel. */
function plainData(file: string): SettingsData {
  const data = gridlock.data;

  return {
    ...data,
    masks: withoutMask(data.masks, file),
    mono: { ...data.mono, 'mono-white': [...data.mono['mono-white'], file] },
    round: { ...data.round, masks: withoutMask(data.round.masks, file), mono: { ...data.round.mono, 'mono-white': [...data.round.mono['mono-white'], file] } },
  };
}

describe('roundPicture', () => {
  const WHITE = { accent: '#FFFFFF', value: '#FFFFFF', icon: '#FFFFFF', subtitle: '#AAAAAA', background: '#000000' };

  /** The right column sits beside the left in each strip, so a panel moved right has to show the strip's right half. */
  test('paints a panel in the right column from the right half of its strip', () => {
    const block = { id: 'b1', module: 2, row: 1, col: 2, w: 2, h: 1 };

    const result = roundPicture(gridlock.data, GRID, block, { theme: THEME_VIBRANT, slots: [WHITE], border: true, header: true });

    expect(result).toMatchObject({ kind: 'mask', src: 'round-mask/battery-1x2.png', area: { x: 132, y: 56, width: 128, height: 42 } });
  });

  /** A strip whose mask failed its check has no mask to paint, so asking for one would show its name in place of the picture. */
  test('keeps the shot of a strip listed as plain, served under its own name', () => {
    const block = { id: 'b1', module: 16, row: 1, col: 2, w: 2, h: 1 };

    const result = roundPicture(plainData('beats-1x2.png'), GRID, block, { theme: THEME_MONO, slots: [WHITE], border: true, header: true });

    expect(result).toEqual({ kind: 'strip', src: 'round-mono-white-beats-1x2.png', x: 132, y: 56, width: 128, filter: 'none' });
  });

  /** A heart rate panel saved on the square watch has no round picture, so it shows its name rather than a broken image. */
  test('names a panel the round watch has no picture of', () => {
    const block = { id: 'b1', module: 5, row: 0, col: 0, w: 2, h: 1 };

    const result = roundPicture(gridlock.data, GRID, block, { theme: THEME_VIBRANT, slots: [WHITE], border: true, header: true });

    expect(result).toEqual({ kind: 'blank', label: 'Heart Rate' });
  });
});

describe('squarePicture', () => {
  const WHITE = { accent: '#FFFFFF', value: '#FFFFFF', icon: '#FFFFFF', subtitle: '#AAAAAA', background: '#000000' };

  /** A panel whose mask failed its check has no mask to paint, so asking for one would show its name in place of the picture. */
  test('keeps the shot of a panel listed as plain, served under its own name', () => {
    const result = squarePicture(plainData('alarm-1x2.png'), 'alarm-1x2.png', 'Alarm', { theme: THEME_MONO, slots: [WHITE], border: true, header: true });

    expect(result).toEqual({ kind: 'shot', src: 'thumbs-mono-white-alarm-1x2.png', filter: 'none' });
  });
});

describe('maskFile', () => {
  /** With the header off the body takes the whole tile and picks other fonts and rows, so the headed mask shows a panel the watch never draws. */
  test('picks the bare mask for a panel with its header off', () => {
    const result = maskFile(gridlock.data, 'battery-1x2.png', false);

    expect(result).toBe('mask-bare/battery-1x2.png');
  });

  /** The watch never heads the Digital Clock's bar, so it has no bare mask, and asking for one would show its name in place of the picture. */
  test('keeps the headed mask for a size with no bare one', () => {
    const result = maskFile(gridlock.data, 'clock-1x4.png', false);

    expect(result).toBe('mask/clock-1x4.png');
  });
});

describe('defaultPaint', () => {
  /**
   * The round watch drops a panel's header when its switch is off, as the square one does. A square picture
   * on the round watch's Look page that kept the header showed a switch that seemed to do nothing.
   */
  test('leaves the header off a panel whose switch is off at that size', () => {
    const doc = { colors: {}, headerless: { 2: { '2x2': true } }, borderless: {} };

    const result = [defaultPaint(gridlock.data, doc, THEME_MONO, 2, '2x2').header, defaultPaint(gridlock.data, doc, THEME_MONO, 2, '1x2').header];

    expect(result).toEqual([false, true]);
  });
});

describe('themedShot', () => {
  const MONO = { 'mono-white': ['steps-1x2.png'], 'mono-black': ['steps-1x2.png', 'sleep-1x2.png'] };

  /** A grey toned Vibrant shot loses the panel's real Mono look, such as which parts the watch fills in white. */
  test('shows the white on black shot under Mono Dark', () => {
    const result = themedShot('thumbs', 'steps-1x2.png', THEME_MONO, MONO);

    expect(result).toEqual({ src: 'thumbs-mono-white-steps-1x2.png', filter: 'none' });
  });

  /** The black on white shot is its own picture, so filtering it again would turn it back over to white on black. */
  test('shows the black on white shot under Mono Light with no filter', () => {
    const result = themedShot('round', 'sleep-1x2.png', THEME_MONO_INVERSE, MONO);

    expect(result).toEqual({ src: 'round-mono-black-sleep-1x2.png', filter: 'none' });
  });

  /** A panel shot in Vibrant only would show a broken image if the page asked for a Mono file that is not there. */
  test('tones the Vibrant shot when the theme has no shot of the panel', () => {
    const result = themedShot('thumbs', 'sleep-1x2.png', THEME_MONO, MONO);

    expect(result).toEqual({ src: 'thumbs-sleep-1x2.png', filter: 'grayscale(1) brightness(1.2)' });
  });

  /** A Vibrant layout showing a Mono shot would lose every panel's colours. */
  test('keeps the Vibrant shot under Vibrant', () => {
    const result = themedShot('thumbs', 'steps-1x2.png', THEME_VIBRANT, MONO);

    expect(result).toEqual({ src: 'thumbs-steps-1x2.png', filter: 'none' });
  });
});

describe('rowCount', () => {
  /** A Big Rows panel in a top corner previewed three rows while the watch stacks only two there. */
  test('lists two rows for a Big panel at the top of the round watch', () => {
    const inset = roundInset(GRID, { row: 0, col: 0, w: 2, h: 2 }, true, -1);

    const result = rowCount({ size: '2x2', inset }, 3);

    expect(result).toBe(2);
  });

  /** The middle rows and the square watch list every field, so a cap there would hide a reading the watch shows. */
  test('lists every row for a Big panel in the middle of the round watch', () => {
    const inset = roundInset(GRID, { row: 1, col: 0, w: 2, h: 2 }, true, -1);

    const result = [rowCount({ size: '2x2', inset }, 3), rowCount({ size: '2x2', inset: undefined }, 3)];

    expect(result).toEqual([3, 3]);
  });
});

describe('roundInset', () => {
  /** Below the watch's middle a box's lowest lines are its narrowest, so a body cut on its header's lines drew its line under the glass. */
  test('cuts a row 3 body on its own lines and its header on the header lines', () => {
    const result = roundInset(GRID, { row: 3, col: 0, w: 2, h: 1 }, true, -1);

    expect(result).toEqual({ left: 24, right: 0, top: 0, bottom: 0, width: 128, height: 42, header: { left: 11, right: 0, below: false, labelRight: false }, ring: null, narrow: false, flatBelow: false, rimBar: null, middle: { x: 130, y: -25, radius: 127 } });
  });

  /** Above the middle the watch wears the header along the bottom, so a header drawn on top shows a different panel. */
  test('puts a row 1 header along the bottom and cuts the body above it', () => {
    const result = roundInset(GRID, { row: 1, col: 0, w: 2, h: 1 }, true, -1);

    expect(result).toEqual({ left: 24, right: 0, top: 0, bottom: 0, width: 128, height: 42, header: { left: 11, right: 0, below: true, labelRight: false }, ring: null, narrow: false, flatBelow: true, rimBar: null, middle: { x: 130, y: 67, radius: 127 } });
  });

  /** A top row box wears its header along the ring, so its words go in the strip by its wide edge, inside the header. */
  test('puts the words of a top row box by its wide edge inside the header on the ring', () => {
    const result = roundInset(GRID, { row: 0, col: 0, w: 2, h: 1 }, true, -1);

    expect(result).toMatchObject({ left: 71, right: 0, top: 30, bottom: 4, width: 128, height: 56 });
  });

  /** A bottom row box's wide edge is its top, so measuring at its bottom would squeeze its words to nothing. */
  test('puts the words of a bottom row box by its top edge inside the header on the ring', () => {
    const result = roundInset(GRID, { row: 4, col: 2, w: 2, h: 1 }, true, -1);

    expect(result).toMatchObject({ left: 0, right: 71, top: 4, bottom: 30, width: 128, height: 56 });
  });

  /** The page draws the header along the ring from these, so a wrong side or angle puts the label off the band. */
  test('gives a top row box the ring its header follows', () => {
    const result = roundInset(GRID, { row: 0, col: 0, w: 2, h: 1 }, true, -1).ring;

    expect(result).toMatchObject({ x: 130, y: 127, outer: 127, below: false, spine: 'right', lead: 5 });
  });
});

describe('ringLabel', () => {
  const ring = { x: 130, y: 127, outer: 127, below: false, spine: 'right' as const, arc: 0.6, lead: 5 };

  /** A label longer than its piece of the ring would run past the box's wide edge, so it shrinks to fit. */
  test('shrinks a label too long for its piece of the ring', () => {
    const result = ringLabel(ring, 'TEMPERATURE');

    expect(result.size).toBe(9);
  });

  /** A half width box's label leads out from the middle of the watch, so the left box's runs to the left. */
  test('runs the label of a left box out to the left of straight up', () => {
    const result = ringLabel(ring, 'BATTERY');

    expect(result.centre).toBeCloseTo(-0.277, 3);
  });
});

describe('boxFontSize', () => {
  const colours = { accent: '#fff', value: '#fff', icon: '#fff', sub: '#fff', background: '#000' };
  const box = (header: string | null, value: string) => ({ kind: 'box' as const, view: { header, fields: [{ label: 'Now', value, bar: null, note: [] }], named: 'NOW' }, colours, ground: '#000000', border: true, size: '1x4' as const, tall: false, style: 'big' as const, round: false });

  /** A wide box with short words keeps the size its height gives, so the pictures stay as big as they can. */
  test('takes the size from the height when every line fits across', () => {
    const result = boxFontSize(box('TIME', '2:59'), 128, 42);

    expect(result).toBeCloseTo(11.67, 2);
  });

  /** A value sized from the height alone ran past a narrow box and showed as 2:59 P in the picker. */
  test('shrinks to fit a long value in a narrow box', () => {
    const result = boxFontSize(box('TIME', '2:59 PM'), 64, 42);

    expect(result).toBeCloseTo(9.59, 2);
  });

  /**
   * A long header shrank every word in the box. A phone that holds text at 8px drew the shrunk label taller than its
   * strip and cut off the top half of its letters. The header keeps its size, as the watch's header font does.
   */
  test('keeps its size under a long header', () => {
    const result = boxFontSize(box('NOTIFICATION 1 (NEEDS NOTIFICATI', '21'), 64, 42);

    expect(result).toBeCloseTo(11.67, 2);
  });
});

describe('headerFit', () => {
  const colours = { accent: '#fff', value: '#fff', icon: '#fff', sub: '#fff', background: '#000' };
  const box = (header: string) => ({ kind: 'box' as const, view: { header, fields: [{ label: 'NOW', value: '21', bar: null, note: [] }], named: 'NOW' }, colours, ground: '#000000', border: true, size: '2x2' as const, tall: true, style: 'big' as const, round: false });

  /** The watch ends a label wider than its panel with three dots, and the picture cut it off mid-letter instead. */
  test('ends a label wider than its strip with three dots', () => {
    const result = headerFit(box('TEMPERATURE TODAY'), 94, 12);

    expect(result).toEqual({ text: 'TEMPERATURE...', whole: true });
  });

  /** The watch gives the whole strip to a label that would leave less than 12 pixels of checker after it. */
  test('gives the whole strip to a label that leaves too little checker', () => {
    const result = headerFit(box('LIVING ROOM 2'), 94, 12);

    expect(result).toEqual({ text: 'LIVING ROOM 2', whole: true });
  });
});

describe('boxCaption', () => {
  const field = (value: string, note: string[] = [], bar: number | null = null) => ({ label: 'F', value, bar, note });
  const view = (header: string | null, fields: ReturnType<typeof field>[]) => ({ header, fields, named: 'APPLE INC.' });

  /** A plain Big panel draws its other two picks on its two caption lines, so neither may read as left off. */
  test('gives a plain Big panel a line for each other pick', () => {
    const result = boxCaption(view('PRICE', [field('$150'), field('-1.25'), field('APPLE')]), '2x2', false);

    expect(result).toEqual({ lines: ['-1.25', 'APPLE'], room: 2 });
  });

  /** A goal's OF line and its word fill both lines on the square watch, so a second pick drawn there would not be on the watch. */
  test('fills both lines with a goal and its word on the square watch', () => {
    const result = boxCaption(view('PRICE', [field('$150', ['OF 10', 'GOAL'], 0.5), field('-1.25')]), '2x2', false);

    expect(result).toEqual({ lines: ['OF 10', 'GOAL'], room: 0 });
  });

  /** The round watch leaves the goal's word out, so the second pick keeps the line under the OF line. */
  test('keeps a line for the second pick under a goal on the round watch', () => {
    const result = boxCaption(view('PRICE', [field('$150', ['OF 10', 'GOAL'], 0.5), field('-1.25'), field('APPLE')]), '2x2', true);

    expect(result).toEqual({ lines: ['OF 10', '-1.25'], room: 1 });
  });

  /** With the header off the watch writes the instance's name on the first line, which leaves the third pick none. */
  test('gives the first line to the name when the header is off', () => {
    const result = boxCaption(view(null, [field('$150'), field('-1.25'), field('APPLE')]), '2x4', false);

    expect(result).toEqual({ lines: ['APPLE INC.', '-1.25'], room: 1 });
  });

  /** At the top or bottom of the round watch a Wide panel draws its value alone, so a second pick drawn under it is not on the watch. */
  test('gives a Wide panel in a narrow round spot no line', () => {
    const result = boxCaption(view('PRICE', [field('$150'), field('-1.25')]), '1x4', true, true);

    expect(result).toEqual({ lines: [], room: 0 });
  });

  /** A Wide panel's bar takes the place of its one caption line, so its second pick never shows while the list said 2 of 2. */
  test('gives a Wide panel with a bar no line', () => {
    const result = boxCaption(view('PRICE', [field('41%', [], 0.41), field('-1.25')]), '1x4', false);

    expect(result).toEqual({ lines: [], room: 0 });
  });
});

describe('barPlace', () => {
  const goal = { label: 'TEMPERATURE', value: '32.5 F', unit: 'F', bar: 1, note: ['OF 10', 'GOAL'] };
  const box = (size: '1x2' | '1x4' | '2x2' | '2x4', round = false, inset?: ReturnType<typeof roundInset>) => ({ view: { header: 'BUCKEYE', fields: [goal, { ...goal, label: 'LOW', bar: null, note: [] }], named: 'BUCKEYE' }, size, style: 'big' as const, tall: size === '2x2' || size === '2x4', round, inset });

  /**
   * The square watch draws a Big panel's value, then its OF line and word, and the bar last along the bottom.
   * The picture put the bar between the value and the OF line, so the editor showed a goal the watch never draws.
   */
  test('puts a Big panel\'s goal bar along the bottom on the square watch', () => {
    const result = barPlace(box('2x2'));

    expect(result).toBe('foot');
  });

  /** A Wide panel's bar shares the value's row on the watch, so drawing it under the value pushed the value off a short box. */
  test('puts a Wide panel\'s bar beside its value', () => {
    const result = barPlace(box('1x4'));

    expect(result).toBe('beside');
  });

  /** A Big panel in a corner of the round watch has its bar out along the ring, under the header there. */
  test('puts a Big panel\'s bar on the ring in a corner of the round watch', () => {
    const result = barPlace(box('2x2', true, roundInset(GRID, { row: 0, col: 0, w: 2, h: 2 }, true, -1)));

    expect(result).toBe('ring');
  });
});

describe('boxColours', () => {
  /** The watch paints a Plugin panel's picks under Mono too, so a picture in the theme's ink would hide them. */
  test('keeps a Plugin panel\'s picked colours under Mono', () => {
    const result = boxColours({ accent: '#FF0000', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' }, THEME_MONO);

    expect([result.accent, result.value]).toEqual(['#FF0000', '#ffffff']);
  });

  /** The watch fills a Plugin panel with its picked background, so the drawn box has to take it rather than the theme's. */
  test('fills a Plugin panel with its picked background', () => {
    const result = boxColours({ accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: '#0000AA' }, THEME_MONO_INVERSE).background;

    expect(result).toBe('#0000AA');
  });

  /** A background left on the theme has to take the theme's, white under Black on White, or the box shows a fill the watch never paints. */
  test('fills a Plugin panel on the theme with the theme\'s background', () => {
    const result = boxColours({ accent: 'theme', value: 'theme', icon: 'theme', sub: 'theme', background: 'theme' }, THEME_MONO_INVERSE).background;

    expect(result).toBe('#ffffff');
  });
});
