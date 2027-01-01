/**
 * Specs for the Look page's logic.
 *
 * Every pick on the Look page lands in the open setup, which need not be the Day setup, so worth pinning is
 * that the cards light the open setup's picks, that a card's change reaches the open setup and no other, and
 * that the badge names the open setup as the Setups pill does. The Desktop Theme numbers are not in picker order,
 * so the order the cards show in and the card each one asks for are pinned too, and so is what the Battery row
 * says on each desktop, which comes from the watch's own battery fields. The app opens on this page.
 */

import { describe, expect, test } from 'vitest';
import config from '../../../pkjs/config';
import { readPage } from '../../../../paf/plugins/settings/app/rows/page';
import { startState } from '../../face';
import { applyChange } from '../../services/apply';
import type { RuntimeFace } from '../../models/doc.models';
import { loadOpening, openFace } from '../../testing/fixtures';
import { badgeOf, batteryHelp, desktopCards, desktopChange, styleRows, themeCards, themeChange, withoutStyleRows } from './look.ts';
import { DATA_PICTURES } from './look-pictures';

/**
 * The app's own save with all five setups full. Setup 1 is the Day setup on Desktop 2000 in Dark, Setup 2 is
 * DOS Norton Commander in Terminal, Setup 3 is VS Code in Mono, and Setup 5 is NetBeans IDE in Amber.
 */
function full(): RuntimeFace {
  return openFace(loadOpening('app-five-full'));
}

/** A setup's look, which every spec here opens on a full one. */
function lookOf(face: RuntimeFace, open: number) {
  const setup = face.setups[open];

  if (!setup) {
    throw new Error('setup ' + open + ' is empty');
  }

  return setup.look;
}

describe('badgeOf', () => {
  /** The pill names the open setup, so a badge that called it something else would read as another setup. */
  test('names the open setup the way the Setups pill does', () => {
    const result = badgeOf(full(), 1);

    expect(result).toBe('On Bedside');
  });

  /** An empty setup has no desktop, so the badge counts it from one as the pill does. */
  test('counts an empty setup from one', () => {
    const result = badgeOf(openFace(loadOpening('clay-3.0.0')), 2);

    expect(result).toBe('On Setup 3');
  });
});

describe('desktopCards', () => {
  /** The lit card is the open setup's desktop, so lighting the Day setup's would show the wrong pick while another setup is open. */
  test('lights the open setup’s desktop rather than the Day setup’s', () => {
    const result = desktopCards(lookOf(full(), 2), DATA_PICTURES)
      .filter((card) => card.picked)
      .map((card) => card.name);

    expect(result).toEqual(['VSCode IDE']);
  });

  /** A card shows what the watch would draw on that pick, so VS Code wears the setup's theme and the rest its Desktop Theme. */
  test('shows each desktop in the look the open setup would give it', () => {
    const result = desktopCards(lookOf(full(), 1), DATA_PICTURES).map((card) => card.picture);

    expect(result).toEqual([
      'cards/vscode-dark.png',
      'cards/win95-terminal.png',
      'cards/win2000-terminal.png',
      'cards/dos-terminal.png',
      'cards/dos-ide-terminal.png',
      'cards/netbeans-terminal.png',
    ]);
  });
});

describe('themeCards', () => {
  /** VS Code has its own seven themes, so its cards pick the setup's theme and light Mono here. */
  test('lights the open setup’s VS Code theme on VS Code', () => {
    const result = themeCards(lookOf(full(), 2), DATA_PICTURES).cards.map((card) => card.name + ' ' + card.picked);

    expect(result).toEqual(['Dark false', 'Light false', 'Terminal false', 'Cyberpunk false', "Synthwave '84 false", 'Mono true', 'Amber false']);
  });

  /** The Desktop Theme numbers put Terminal before Dark, so cards in number order would break the order the pickers have always shown. */
  test('lists the Desktop Themes Classic, Dark, Terminal, Amber with the open setup’s lit', () => {
    const result = themeCards(lookOf(full(), 1), DATA_PICTURES).cards.map((card) => card.name + ' ' + card.picked);

    expect(result).toEqual(['Classic false', 'Dark false', 'Terminal true', 'Amber false']);
  });
});

describe('a card’s change', () => {
  /** A Desktop card on Setup 4 that also moved the Day setup would change the watch the wearer is not editing. */
  test('from a Desktop card lands on the open setup only', () => {
    const face = full();

    const result = applyChange(face, desktopChange(3, 0)).face;

    expect(result.setups.map((setup, index) => (index === 3 ? setup?.look.desktop : setup === face.setups[index]))).toEqual([true, true, true, 0, true]);
  });

  /** A Desktop Theme card on the NetBeans setup must set that setup's theme and leave the Day setup's Dark alone. */
  test('from a look card lands on the open setup only', () => {
    const face = full();

    const result = applyChange(face, themeChange(4, 'desktopTheme', 1)).face;

    expect(result.setups.map((setup, index) => (index === 4 ? setup?.look.desktopTheme : setup === face.setups[index]))).toEqual([true, true, true, true, 1]);
  });
});

describe('DATA_PICTURES', () => {
  /** The Desktop Theme numbers are the watch's, so Terminal is 1 and Dark is 2 whatever order the cards show. */
  test('reads a Desktop Theme by the watch’s number', () => {
    const result = [DATA_PICTURES.look(4, 1), DATA_PICTURES.look(4, 2)];

    expect(result).toEqual(['cards/dos-ide-terminal.png', 'cards/dos-ide-dark.png']);
  });
});

describe('styleRows', () => {
  /**
   * Battery and Show Connection Icon are each one setting for the whole face, so both have to reach the Look page
   * from the folded page, Show Connection Icon out of the framework's Bluetooth section.
   */
  test('finds Battery and Show Connection Icon on the folded page', () => {
    const result = styleRows(readPage(config, 'emery'), 0).map((row) => row.key);

    expect(result).toEqual(['BATTERY_DISPLAY', 'CONNECTION_BLUETOOTH_ICON']);
  });

  /**
   * DOS Turbo C++ IDE draws no battery icon and always writes the percentage, so all three choices draw the same
   * there and a row for it would promise a change the watch never makes.
   */
  test('leaves Battery out on DOS Turbo C++ IDE', () => {
    const result = styleRows(readPage(config, 'emery'), 4).map((row) => row.key);

    expect(result).toEqual(['CONNECTION_BLUETOOTH_ICON']);
  });

  /** Each desktop's line has to say what the setting changes there, or a wearer picks a choice that does nothing. */
  test.each<[string, number | null, string | null]>([
    ['VSCode IDE', 0, 'How the battery shows on every setup. On VSCode IDE that is its icon, its percentage, or both.'],
    ['DOS Norton Commander', 3, 'How the battery shows on every setup. On DOS Norton Commander it shows or hides the gauge, since the percentage has a line of its own and always shows.'],
    ['an empty setup', null, 'How the battery shows on every setup: its icon, its percentage, or both.'],
  ])('says what Battery does on %s', (_name, desktop, line) => {
    const result = batteryHelp(desktop);

    expect(result).toBe(line);
  });

  /** A Style row left on the Settings page as well would draw the same setting twice. */
  test('takes Battery and Show Connection Icon off the Settings page’s sections', () => {
    const keys = withoutStyleRows(readPage(config, 'emery').sections).flatMap((section) => section.rows.map((row) => row.key));

    const result = [keys.includes('BATTERY_DISPLAY'), keys.includes('CONNECTION_BLUETOOTH_ICON'), keys.includes('CONNECTION_VIBE_CONNECT')];

    expect(result).toEqual([false, false, true]);
  });
});

describe('the first open', () => {
  /** A wearer picks the desktop and its look before the slots, so the app has to open on Look, and opening it must take no undo step. */
  test('lands on Look with nothing to undo', () => {
    const state = startState({ settings: {}, face: full() }, null);

    const result = [state.page, state.history.past.length];

    expect(result).toEqual(['look', 0]);
  });
});
