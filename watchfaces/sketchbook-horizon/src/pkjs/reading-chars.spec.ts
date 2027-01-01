/**
 * Specs for the characters the phone fits a complication's text to.
 *
 * The phone drops every character outside this set, so it has to be what the spot fonts really hold. A font cut
 * tighter than the set draws a reading's character as a box on the watch, and nothing else notices.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { SPOT_CHARS, SPOT_FONTS } from './reading-chars';

/** One font resource in the appinfo. */
interface FontResource {
  name: string;
  characterRegex?: string;
}

/** The appinfo's fonts, by name. */
function fonts(): Map<string, FontResource> {
  const appinfo = JSON.parse(readFileSync(new URL('../../pebble.appinfo.json', import.meta.url), 'utf8'));
  const media = appinfo.resources.media as FontResource[];

  return new Map(media.map((resource) => [resource.name, resource]));
}

describe('SPOT_CHARS', () => {
  /** A spot font cut to other characters than the phone sends would draw boxes in a complication's reading. */
  test.each(SPOT_FONTS)('is what %s holds', (name) => {
    const font = fonts().get(name);

    const result = font?.characterRegex;

    expect(result).toBe(SPOT_CHARS);
  });
});
