/**
 * The checks both faces run on their starter layouts.
 *
 * The starters are hand written wire strings, so nothing else guarantees they are actually placeable. Each one
 * has to survive the parser untouched, lay out without overlaps, and only name panels its watch can show.
 */

import { describe, expect, test } from 'vitest';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import type { BuilderFace } from '../clay/builder/ts/layout/builder';
import { sizeKey } from '../clay/builder/ts/layout/grid';
import { panelsFor } from '../clay/builder/ts/layout/watch';
import { serializeLayout } from '../clay/builder/ts/layout/wire';
import { layoutModules } from './page-keys';

/** A face's starters and the rules its builder places panels by. */
export type PresetFace = Pick<BuilderFace, 'starters' | 'parse' | 'canPlace'> & {
  /** The settings page, for the panels it lists. */
  config: ClayConfigItem[];
  /** The starters for the Pebble Time 2, by id. */
  square: Record<string, string>;
  /** The starters for the Pebble Round 2, by the same ids. */
  round: Record<string, string>;
};

/**
 * Adds the checks to a face's own spec.
 *
 * @param face The face's starters and rules.
 */
export function checkPresets(face: PresetFace): void {
  const sets: Array<[string, Record<string, string>, string]> = [['square', face.square, 'emery'], ['round', face.round, 'gabbro']];

  describe.each(sets)('the %s presets', (_, presets, platform) => {
    /** The buttons are the same on both watches, so a set short of one would break the builder on a tap. */
    test('cover every button', () => {
      const result = Object.keys(presets).sort();

      expect(result).toEqual(face.starters.map((starter) => starter.id).sort());
    });

    /** A preset the parser has to fix up would load differently than its author intended. */
    test.each(Object.keys(presets))('"%s" parses back without corrections', (presetId) => {
      const blocks = face.parse(presets[presetId]);

      const result = serializeLayout(blocks);

      expect(result.split(';').sort()).toEqual(presets[presetId].split(';').sort());
    });

    /** An overlapping preset would stack two panels on the same cells with one tap. */
    test.each(Object.keys(presets))('"%s" places every block without overlap', (presetId) => {
      const blocks = face.parse(presets[presetId]);

      const result = blocks.filter((block, index) => {
        const others = blocks.filter((candidate, otherIndex) => otherIndex !== index);

        return !face.canPlace(others, block.row, block.col, block.w, block.h);
      });

      expect(result).toEqual([]);
    });

    /** The watch drops a panel it can't show or can't draw at that size, which leaves a hole in a starter layout. */
    test.each(Object.keys(presets))('"%s" only has panels its watch can show', (presetId) => {
      const panels = panelsFor(layoutModules(face.config), platform);

      const result = face.parse(presets[presetId]).filter((block) => {
        const panel = panels.find((candidate) => candidate.value === block.module);

        return !panel || !(panel.sizes || []).includes(sizeKey(block.w, block.h));
      });

      expect(result).toEqual([]);
    });
  });
}
