// @vitest-environment jsdom
/**
 * Specs for the themeBuilder Clay component, driven end to end.
 *
 * The pieces carry their own unit specs, but the user flows only exist once
 * everything is wired together inside the assembled component: the
 * APPEARANCE_CUSTOM_COLORS wire string as ~3 and in the two older formats it
 * migrates, the editor sheet with its header/border toggles, the colour picker's
 * stage then apply flow, and the bulk sweeps. These specs mount the generated
 * theme-component.g.js the way Clay does and drive it the way a user would.
 *
 * The wire goldens double as the contract with the C decoder in
 * custom_colors.c. If one of these breaks, the watch reads the string wrong.
 */

import { describe, test, expect, beforeEach } from 'vitest';
// the pieces are shared but the assembled component is generated into each face. every face in
// the family builds the same theme component from these sources, so gridlock's copy stands in
import component from '../../../../gridlock/src/pkjs/clay/theme-component.g.js';
import { mount } from '../../../../paf/ts/clay/builder/ts/testing/harness';
import { moduleOptionsFixture } from './ts/testing/fixtures';

/** Mounts the theme builder with the shared module fixture and no thumbnails. */
function mountTheme() {
  const mounted = mount(component, { moduleOptions: moduleOptionsFixture, moduleThumbnails: {} });

  mounted.ctx.initialize();
  return mounted;
}

/** Mounts, opens the editor sheet, and returns the mount plus the rendered rows. */
function openEditor() {
  const mounted = mountTheme();

  mounted.root.querySelector<HTMLElement>('.tb-edit-btn').click();
  return { ...mounted, rows: document.querySelectorAll<HTMLElement>('.tb-row') };
}

/** Finds a button by its visible label among the sheet's bar buttons. */
function barButton(label: string): HTMLElement | null {
  const buttons = document.querySelectorAll<HTMLElement>('.tb-bar-btn');

  for (const button of buttons) {
    if (button.textContent === label) {
      return button;
    }
  }

  return null;
}

beforeEach(() => {
  document.body.innerHTML = '';
  document.documentElement.style.overflow = '';
});

describe('APPEARANCE_CUSTOM_COLORS wire string', () => {
  /** An empty table must stay the "0" marker the watch treats as nothing set. */
  test('nothing set serializes to "0"', () => {
    const { ctx } = mountTheme();

    const result = ctx.get();

    expect(result).toBe('0');
  });

  /** A user upgrading from the oldest release would lose their colours if this migration breaks. */
  test('migrates a legacy 5 char record to the ~3 format', () => {
    const { ctx } = mountTheme();

    ctx.set('.....AB.CH');
    const result = ctx.get();

    expect(result).toBe('~3BAB.C|BP.');
  });

  /** A user upgrading from the positional ~ format would lose their colours if this migration breaks. */
  test('migrates a ~ positional record to the ~3 format', () => {
    const { ctx } = mountTheme();

    ctx.set('~......AB.CP.');
    const result = ctx.get();

    expect(result).toBe('~3BAB.C|BP.');
  });

  /** The current format must read back exactly or every save would mutate the settings. */
  test('a ~3 string round trips unchanged', () => {
    const { ctx } = mountTheme();

    ctx.set('~3BAB.C|BP.');
    const result = ctx.get();

    expect(result).toBe('~3BAB.C|BP.');
  });

  /** Garbage from a bad paste must fall back to defaults instead of half applied colours. */
  test('junk input serializes back to "0"', () => {
    const { ctx } = mountTheme();

    ctx.set('garbage!');
    const result = ctx.get();

    expect(result).toBe('0');
  });
});

describe('editor sheet', () => {
  /** A themeHidden module getting its own row would show duplicate swatches that fight each other. */
  test('lists one row per visible module and hides the themeHidden ones', () => {
    const { rows } = openEditor();

    const names = Array.from(document.querySelectorAll<HTMLElement>('.tb-row-nm')).map((el) => el.textContent);

    expect(rows.length).toBe(6);
    expect(names).toContain('Hourly/Daily Forecast');
    expect(names).not.toContain('Forecast (4-Day)');
  });

  /** Offering H on a headerless panel would write a flag the watch can never show. */
  test('an always headerless size row offers only the border toggle', () => {
    const { rows } = openEditor();

    const clockSizeRows = rows[0].querySelectorAll<HTMLElement>('.sz');
    const barToggles = clockSizeRows[0].querySelectorAll<HTMLElement>('.tb-toggle');
    const blockToggles = clockSizeRows[1].querySelectorAll<HTMLElement>('.tb-toggle');

    expect(barToggles.length).toBe(1);
    expect(barToggles[0].title).toBe('Border 1x4');
    expect(blockToggles.length).toBe(2);
  });

  /** A panel under two swatches with toggles under both would show one flag in two places that disagree after a tap. */
  test('a shot only size row offers no toggles', () => {
    const options = [
      ...moduleOptionsFixture,
      {
        label: 'Phone',
        value: 75,
        sizes: ['1x2'],
        themeRows: [{ size: '1x2', thumb: 'Phone' }, { size: '1x2', thumb: 'Pair', shotOnly: true }],
      },
      { label: 'Pair', value: 76, sizes: ['1x2'], themeHidden: true },
    ];
    const mounted = mount(component, { moduleOptions: options, moduleThumbnails: {} });

    mounted.ctx.initialize();
    mounted.root.querySelector<HTMLElement>('.tb-edit-btn').click();
    const rows = document.querySelectorAll<HTMLElement>('.tb-row');
    const phoneSizeRows = rows[rows.length - 1].querySelectorAll<HTMLElement>('.sz');

    const result = Array.from(phoneSizeRows).map((row) => row.querySelectorAll('.tb-toggle').length);

    expect(result).toEqual([2, 0]);
  });

  /** A header toggle writing the wrong bit would hide the wrong panel's header on the watch. */
  test('toggling one header flag serializes that module and size alone', () => {
    const { ctx } = openEditor();

    document.querySelector<HTMLElement>('.tb-toggle[title="Header 1x2"]').click();
    const result = ctx.get();

    expect(result).toBe('~3|CB.');
  });

  /** A broken Reset would leave colours the user cannot clear without a reinstall. */
  test('Reset clears every colour and flag', () => {
    const { ctx, root } = mountTheme();

    ctx.set('~3Cw...|CB.');
    root.querySelector<HTMLElement>('.tb-edit-btn').click();

    barButton('Reset').click();
    const result = ctx.get();

    expect(result).toBe('0');
  });

  /** Reset wipes every panel's colours, headers, and borders at once, so Undo is the way back from a mis-tap. */
  test('Undo after Reset puts every colour and flag back', () => {
    const { ctx, root } = mountTheme();

    ctx.set('~3Cw...|CB.');
    root.querySelector<HTMLElement>('.tb-edit-btn').click();
    barButton('Reset').click();

    barButton('Undo').click();
    const result = ctx.get();

    expect(result).toBe('~3Cw...|CB.');
    expect(barButton('Reset')).not.toBeNull();
  });

  /** Undo after Reset steps back over the Reset alone, so an edit made after it has to turn it off. */
  test('an edit after Reset turns Undo back into Reset', () => {
    const { ctx, root } = mountTheme();

    ctx.set('~3Cw...|CB.');
    root.querySelector<HTMLElement>('.tb-edit-btn').click();
    barButton('Reset').click();

    document.querySelector<HTMLElement>('.tb-toggle[title="Header 1x2"]').click();

    expect(barButton('Undo')).toBeNull();
    expect(barButton('Reset')).not.toBeNull();
  });

  /**
   * A layout string pasted into the colour box would decode as junk colours through the oldest
   * format, which takes any untagged text. Applying it would wipe every panel, so the popup stays
   * open and says why.
   */
  test('Import refuses text with no colours in it and leaves the panels alone', () => {
    const { ctx, root } = mountTheme();

    ctx.set('~3Cw...|CB.');
    root.querySelector<HTMLElement>('.tb-edit-btn').click();
    barButton('Import / Export').click();
    document.querySelector<HTMLTextAreaElement>('.tb-io-textarea').value = '2,0,0,2,1;3,0,2,2,1';

    document.querySelector<HTMLElement>('.tb-pick .tb-io-btn.primary').click();
    const result = ctx.get();

    expect(result).toBe('~3Cw...|CB.');
    expect(document.querySelector<HTMLElement>('.tb-io-note')).not.toBeNull();
  });

  /** Done must both close the sheet and tell Clay the value changed, or the save button never lights. */
  test('Done closes the sheet and triggers change', () => {
    const { ctx } = openEditor();

    barButton('Done').click();

    expect(document.querySelector<HTMLElement>('.tb-sheet')).toBeNull();
    expect(ctx.trigger).toHaveBeenCalledWith('change');
  });
});

describe('bulk bar', () => {
  /** A bulk sweep missing one size row leaves that panel out of step with the sweep label. */
  test('Hide All Borders then Show round trips back to "0"', () => {
    const { ctx } = openEditor();

    barButton('Hide All Borders').click();
    const afterOff = ctx.get();

    barButton('Show All Borders').click();
    const afterOn = ctx.get();

    expect(afterOff).toContain('|');
    expect(afterOff).not.toBe('0');
    expect(afterOn).toBe('0');
  });

  /** The every panel picker is the one tap way to a single colour, so a panel it skips stays the old colour. */
  test('Colour All Panels writes the picked accent into every row and repaints the swatches', () => {
    const { ctx } = openEditor();

    barButton('Colour All Panels').click();
    document.querySelector<HTMLElement>('.tb-cell[title="Red"]').click();
    document.querySelector<HTMLElement>('.tb-pick .tb-io-btn.primary').click();
    const result = ctx.get();

    const firstSwatch = document.querySelector<HTMLElement>('.tb-row .tb-swatch');

    expect(result).toBe('~3Bw...Cw...Dw...Gw...Zw...xw...|');
    expect(firstSwatch.style.background).toBe('rgb(255, 0, 0)');
  });

  /** Apply writing the untouched channels as mono would wipe every colour already chosen per panel. */
  test('Colour All Panels keeps a colour already set on a channel it did not touch', () => {
    const { ctx, rows } = openEditor();

    rows[1].querySelectorAll<HTMLElement>('.tb-swatch')[2].click();
    document.querySelector<HTMLElement>('.tb-cell[title="Red"]').click();
    document.querySelector<HTMLElement>('.tb-pick .tb-io-btn.primary').click();
    barButton('Colour All Panels').click();
    document.querySelectorAll<HTMLElement>('.tb-nav-btn')[1].click();
    document.querySelector<HTMLElement>('.tb-cell[title="White"]').click();
    document.querySelector<HTMLElement>('.tb-pick .tb-io-btn.primary').click();
    const result = ctx.get();

    expect(result).toBe('~3B._..C._w.D._..G._..Z._..x._..|');
  });

  /** Vibrant across the board means each panel's own colour, and plain for a panel that has none. */
  test('Colour All Panels Vibrant gives each row its own signature colour', () => {
    const { ctx } = openEditor();

    barButton('Colour All Panels').click();
    document.querySelectorAll<HTMLElement>('.tb-mv-opt')[1].click();
    document.querySelector<HTMLElement>('.tb-pick .tb-io-btn.primary').click();
    const result = ctx.get();

    expect(result).toBe('~3CM...|');
  });
});

describe('colour picker', () => {
  /** If Apply stops committing, no colour choice ever reaches the watch. */
  test('picking a palette colour and applying commits the channel', () => {
    const { ctx, rows } = openEditor();

    rows[1].querySelectorAll<HTMLElement>('.tb-swatch')[0].click();
    document.querySelector<HTMLElement>('.tb-cell[title="Red"]').click();
    document.querySelector<HTMLElement>('.tb-pick .tb-io-btn.primary').click();
    const result = ctx.get();

    expect(result).toBe('~3Cw...|');
    expect(document.querySelector<HTMLElement>('.tb-pick')).toBeNull();
  });

  /** The Vibrant shortcut committing the wrong byte would paint a different colour than the watch's own table. */
  test('the Vibrant toggle stages the module signature colour', () => {
    const { ctx, rows } = openEditor();

    rows[1].querySelectorAll<HTMLElement>('.tb-swatch')[0].click();
    const options = document.querySelectorAll<HTMLElement>('.tb-mv-opt');

    options[1].click();
    document.querySelector<HTMLElement>('.tb-pick .tb-io-btn.primary').click();
    const result = ctx.get();

    expect(result).toBe('~3CM...|');
  });

  /** Tap outside is cancel. Committing staged colours there would apply edits the user walked away from. */
  test('tapping outside the picker discards the staged colour', () => {
    const { ctx, rows } = openEditor();

    rows[1].querySelectorAll<HTMLElement>('.tb-swatch')[0].click();
    document.querySelector<HTMLElement>('.tb-cell[title="Red"]').click();
    document.querySelector<HTMLElement>('.tb-pick-overlay').click();
    const result = ctx.get();

    expect(result).toBe('0');
    expect(document.querySelector<HTMLElement>('.tb-pick')).toBeNull();
  });
});
