/**
 * Specs for the Look tab's cards.
 *
 * The scene cards show each scene in the open setup's palette, and the palette cards each palette on its scene, so a
 * card always previews what a tap would put in the setup. The palette's names come from the Night Palette row, since
 * the palette's own row is a picker the page keeps no rows for, so the two rows have to offer the same palettes. A
 * setup on Shuffle lights the Shuffle card and no palette, or the wearer could not tell which one the watch wears.
 */

import { describe, expect, test } from 'vitest';
import config from '../../../pkjs/config';
import { allItems } from '../../../../paf/ts/clay/rows';
import { readPage } from '../../../../paf/plugins/settings/app/rows/page';
import { KEPT_TYPES } from '../../app.sections';
import { PALETTE_FILES, SCENE_FOLDERS } from '../../models/pictures';
import { DEFAULT_LOOK } from '../../models/horizon-look';
import { SpotPick } from '../../models/spots';
import { NIGHT_PALETTE_KEY, paletteCards, sceneCards, shuffleCard, watchSpots } from './look';

const PAGE = readPage(config, 'emery', KEPT_TYPES);

/** The options of a row on the Clay page by its key. */
function optionsOf(key: string): unknown {
  return allItems(config).find((item) => item.messageKey === key)?.options;
}

describe('the cards', () => {
  /** A palette only one of the two rows offers would be a night palette with no card, or a card the night cannot pick. */
  test('take the same palettes the palette picker offers', () => {
    const result = optionsOf(NIGHT_PALETTE_KEY);

    expect(result).toEqual(optionsOf('APPEARANCE_THEME'));
  });

  /** A scene or a palette with no folder or file behind it draws an empty card. */
  test('have a picture for every scene and palette the page offers', () => {
    const result = [sceneCards(PAGE.sections, DEFAULT_LOOK, 'emery').length, paletteCards(PAGE.sections, DEFAULT_LOOK, 'emery').length];

    expect(result).toEqual([SCENE_FOLDERS.length, PALETTE_FILES.length]);
  });

  /** Each scene shows in the setup's palette, so a setup on Cyberpunk shows every scene in Cyberpunk. */
  test('show each scene in the open setup’s palette by day', () => {
    const result = sceneCards(PAGE.sections, { ...DEFAULT_LOOK, scene: 4, palette: 6 }, 'emery').find((card) => card.value === 9);

    expect(result).toEqual({ value: 9, name: 'Table Mountain', picture: 'table-mountain/emery_cyberpunk.png', night: null, picked: false });
  });

  /** Each palette shows by day and by night on the setup's scene, the round shots on the round watch. */
  test('show each palette by day and night on the open setup’s scene', () => {
    const result = paletteCards(PAGE.sections, { ...DEFAULT_LOOK, scene: 4, palette: 6 }, 'gabbro').find((card) => card.picked);

    expect(result).toEqual({ value: 6, name: 'Cyberpunk', picture: 'fuji/gabbro_cyberpunk.png', night: 'fuji/gabbro_cyberpunk_night.png', picked: true });
  });

  /** A setup on Shuffle keeps its palette, but the watch wears every palette in turn, so only the Shuffle card lights. */
  test('light the Shuffle card and no palette for a setup on Shuffle', () => {
    const look = { ...DEFAULT_LOOK, palette: 3, shuffle: true };

    const result = [paletteCards(PAGE.sections, look, 'emery').some((card) => card.picked), shuffleCard(look, 'emery').picked];

    expect(result).toEqual([false, true]);
  });
});

describe('watchSpots', () => {
  /** The Pebble Round 2 shows the temperature for Heart Rate, and its pick offers no Heart Rate to show. */
  test('shows a first spot on Heart Rate as Temperature on the Pebble Round 2', () => {
    const result = watchSpots([SpotPick.HeartRate, SpotPick.HeartRate, SpotPick.Steps], 'gabbro');

    expect(result).toEqual([SpotPick.Temperature, SpotPick.HeartRate, SpotPick.Steps]);
  });

  /** The Pebble Time 2 reads a heart rate, so its spots show as they are saved. */
  test('leaves the Pebble Time 2’s spots as they are', () => {
    const result = watchSpots([SpotPick.HeartRate, SpotPick.Nothing, SpotPick.Steps], 'emery');

    expect(result).toEqual([SpotPick.HeartRate, SpotPick.Nothing, SpotPick.Steps]);
  });
});
