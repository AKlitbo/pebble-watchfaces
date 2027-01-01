/**
 * Specs for the Look page's cards.
 *
 * A card reads its sizes, pictures, and colours straight off the panel. What its sizes do not carry comes from
 * themeRows: a size that never draws a header, where a header switch would do nothing, and a picture named for
 * something other than the panel, which the card has to caption or the wearer reads it as the wrong panel.
 */

import { describe, expect, test } from 'vitest';
import { captionAt, headerlessAt } from './look-cards';
import { panelsFor } from '../../models/watch-panels';
import { face } from '../../../../../../watchfaces/gridlock/src/settings-app/face';

/** A panel the watch offers, by its name. */
function offeredPanel(platform: string, label: string) {
  const found = panelsFor(face.data.modules, platform).find((module) => module.label === label);

  if (!found) {
    throw new Error(label + ' is not offered on ' + platform);
  }

  return found;
}

describe('headerlessAt', () => {
  /** The Digital Clock's bar never draws a header but its 2x2 block does, so only the bar can drop the switch. */
  test('reads the header one size at a time', () => {
    const clock = offeredPanel('emery', 'Digital Clock');

    const result = [headerlessAt(clock, '1x4'), headerlessAt(clock, '2x2')];

    expect(result).toEqual([true, false]);
  });

  /** Now Playing's art fills the panel on the square watch, so a header switch there would do nothing. */
  test('leaves out the switch where the panel never has a header', () => {
    const result = headerlessAt(offeredPanel('emery', 'Now Playing'), '2x4');

    expect(result).toBe(true);
  });

  /** The round watch gives the big Now Playing a header, so the wearer has to be able to switch it off. */
  test('keeps the switch on the round watch where the panel gains a header', () => {
    const result = headerlessAt(offeredPanel('gabbro', 'Now Playing'), '2x4');

    expect(result).toBe(false);
  });
});

describe('captionAt', () => {
  /** The Digital Clock's 2x2 is the Time + Date picture, so it needs the caption. A group head's own rows come first and need none. */
  test.each([
    ['Digital Clock', '2x2', 'Time + Date'],
    ['Digital Clock', '1x4', null],
    ['Day Progress', '1x2', null],
  ])('captions %s at %s as %s', (label, size, expected) => {
    const result = captionAt(offeredPanel('emery', label), size);

    expect(result).toBe(expected);
  });
});
