/**
 * Specs for each change to Runtime's part.
 *
 * Each change is a plain function, so every rule a wearer meets on the Build page, the Look page, and the Setups
 * sheet can be pinned here with no page. The Setups sheet's rules are the settings plugin's, so what is Runtime's
 * own is a look change, what it keeps (a desktop change keeps the slots and both themes) and refuses, what a
 * fresh setup starts on (every slot on Default), how a pasted code reads, and the names its lines give. A change
 * keeps the setups it leaves alone, which is how an undo finds the setup it changed.
 */

import { describe, expect, test } from 'vitest';
import { applyChange } from './apply';
import type { RuntimeChange, RuntimeFace } from '../models/doc.models';
import { loadOpening, openFace } from '../testing/fixtures';

/** The app's own save with all five setups full: Day on Setup 1, Night on 2, Quiet Time on 3. */
function full(): RuntimeFace {
  return openFace(loadOpening('app-five-full'));
}

/** A wearer just in from the Clay page, with one setup and four empty. */
function fromClay(): RuntimeFace {
  return openFace(loadOpening('clay-3.0.0'));
}

/** The part after one change. */
function after(face: RuntimeFace, change: RuntimeChange): RuntimeFace {
  return applyChange(face, change).face;
}

describe('a look change', () => {
  /** The picks are shared by every desktop, so a desktop change that dropped them would lose the wearer's readouts. */
  test('to the desktop keeps the slots and both themes', () => {
    const result = after(full(), { type: 'desktop', setup: 0, desktop: 5 }).setups[0]?.look;

    expect(result).toEqual({ desktop: 5, theme: 4, desktopTheme: 2, slots: [8, 3, 22, 21] });
  });

  /** A slot pick that spilled into another slot would show a readout the wearer never asked for there. */
  test('to a slot changes only that slot', () => {
    const result = after(full(), { type: 'slot', setup: 0, slot: 2, pick: 13 }).setups[0]?.look.slots;

    expect(result).toEqual([8, 3, 13, 21]);
  });

  /** Swap With trades two picks, so both have to land. */
  test('that swaps two slots trades their picks', () => {
    const result = after(full(), { type: 'swap', setup: 0, from: 0, to: 3 }).setups[0]?.look.slots;

    expect(result).toEqual([21, 3, 22, 8]);
  });

  /** The watch refuses a pick past its list, so the page must not hold one either. */
  test.each<[string, RuntimeChange]>([
    ['a desktop past the six', { type: 'desktop', setup: 0, desktop: 6 }],
    ['a VS Code theme past the seven', { type: 'theme', setup: 0, theme: 7 }],
    ['a Desktop Theme past the four', { type: 'desktopTheme', setup: 0, desktopTheme: 4 }],
    ['a readout past the list', { type: 'slot', setup: 0, slot: 0, pick: 24 }],
    ['a fifth slot', { type: 'slot', setup: 0, slot: 4, pick: 1 }],
    ['a sixth setup', { type: 'theme', setup: 5, theme: 1 }],
  ])('refuses %s', (_name, change) => {
    const face = full();

    const result = after(face, change);

    expect(result).toBe(face);
  });

  /** An empty setup has no look to change, so an edit must not make up one from nothing. */
  test('to an empty setup is refused', () => {
    const face = fromClay();

    const result = after(face, { type: 'slot', setup: 1, slot: 0, pick: 4 });

    expect(result).toBe(face);
  });

  /** A pick that changes nothing must take no undo step, or Undo would seem to do nothing. */
  test('that picks what a slot already holds hands the same part back', () => {
    const face = full();

    const result = after(face, { type: 'slot', setup: 0, slot: 0, pick: 8 });

    expect(result).toBe(face);
  });

  /** An undo opens the first setup whose object changed, so a change that copied the rest would open the wrong one. */
  test('keeps every other setup as the same object', () => {
    const face = full();

    const result = after(face, { type: 'theme', setup: 3, theme: 2 }).setups.filter((setup, index) => setup !== face.setups[index]);

    expect(result).toHaveLength(1);
  });
});

describe('a setup change', () => {
  /** Every setting stays Default until the wearer sets it, so a fresh setup copies nothing from anywhere. */
  test('that starts a setup over puts it on its desktop with both themes on their first and every slot on Default', () => {
    const result = after(fromClay(), { type: 'start', setup: 2, starter: 'norton' }).setups[2];

    expect(result).toEqual({ name: '', look: { desktop: 3, theme: 0, desktopTheme: 0, slots: [0, 0, 0, 0] } });
  });

  /** A copy has to be its own look, or editing one setup would edit the other. */
  test('that copies another setup gives it its own copy of the look', () => {
    const face = after(full(), { type: 'copySetup', setup: 3, from: 0 });

    const result = after(face, { type: 'slot', setup: 3, slot: 0, pick: 1 }).setups[0]?.look.slots;

    expect(result).toEqual([8, 3, 22, 21]);
  });

  /** A pasted code is read as the watch reads it, so a setup imported here is the one the wrist will wear. */
  test('that imports a code replaces the setup with its look', () => {
    const result = after(fromClay(), { type: 'importSetup', setup: 1, code: ' 1,0,3,0,5,23,0 ' }).setups[1];

    expect(result).toEqual({ name: '', look: { desktop: 1, theme: 0, desktopTheme: 3, slots: [0, 5, 23, 0] } });
  });

  /** A code the watch would refuse must not empty or change the setup it was pasted into. */
  test('that imports a code the watch refuses is refused', () => {
    const face = full();

    const result = after(face, { type: 'importSetup', setup: 3, code: '1,0,3,0,5,40,0' });

    expect(result).toBe(face);
  });
});

describe('the line a change shows', () => {
  /** The toast names what changed, so a wearer who tapped the wrong thing can tell before they reach for Undo. */
  test.each<[string, RuntimeChange, string]>([
    ['Start Fresh', { type: 'start', setup: 1, starter: 'norton' }, 'Started from DOS Classic'],
    ['Copy from a named setup', { type: 'copySetup', setup: 3, from: 1 }, 'Copied from Bedside'],
    ['Copy from an unnamed setup', { type: 'copySetup', setup: 1, from: 0 }, 'Copied from Desktop 2000 Dark'],
    ['Clear', { type: 'clearSetup', setup: 1 }, 'Cleared the setup'],
    ['Import', { type: 'importSetup', setup: 1, code: '1,0,3,0,5,23,0' }, 'Took the setup'],
    ['Nothing in a slot', { type: 'slot', setup: 0, slot: 0, pick: 21, removed: 'Wind' }, 'Removed Wind'],
    ['a reading over another', { type: 'slot', setup: 0, slot: 0, pick: 9, swapped: 'UV Index' }, 'Swapped in UV Index'],
  ])('after %s names what changed', (_name, change, line) => {
    const result = applyChange(full(), change).note;

    expect(result).toBe(line);
  });

  /** A readout picked into a slot on Nothing shows on the page's own watch, so a line for it would only repeat what the wearer sees. */
  test('stays out of a plain readout pick', () => {
    const result = applyChange(full(), { type: 'slot', setup: 0, slot: 0, pick: 9 }).note;

    expect(result).toBeUndefined();
  });
});
