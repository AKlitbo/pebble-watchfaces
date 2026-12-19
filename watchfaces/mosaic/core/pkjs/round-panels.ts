/**
 * Gives the layout builder the round watch's panel pictures, as a feature each face hands its own pictures.
 *
 * The pictures can come to a few hundred KB, so they only go on the page when it opens for a Pebble Round 2. Any other
 * watch gets the page without them, and the builder draws its square grid, over a picture of the bare face for a face
 * that has one.
 */
import type { Feature } from '../../paf/ts/pkjs/feature';
import type { ClayConfigItem } from '../../paf/ts/clay/types';
import type { RoundPanels } from './clay/builder/ts/layout/round';

/**
 * Puts the pictures on the layout builder's row, wherever in the page it sits.
 *
 * @param config The settings page. Changed in place.
 * @param pictures The face's packed pictures, from its round-panels.g.js.
 * @param platform The watch the page opens for, such as gabbro.
 * @return The same page.
 */
export function withRoundPanels(config: ClayConfigItem[], pictures: RoundPanels, platform: string | undefined): ClayConfigItem[] {
  const { square, ...round } = pictures;
  const added = platform === 'gabbro' ? { roundPanels: round } : { squareFace: square };

  config.forEach((item) => {
    if (item.type === 'layoutBuilder') {
      Object.assign(item, added);
    }

    if (Array.isArray(item.items)) {
      withRoundPanels(item.items as ClayConfigItem[], pictures, platform);
    }
  });

  return config;
}

/**
 * The feature a face lists in startPebbleApp.
 *
 * @param pictures The face's packed pictures, from its round-panels.g.js.
 * @return The feature.
 */
export function roundPanels(pictures: RoundPanels): Feature {
  return () => ({
    page: (config) => {
      const watch = typeof Pebble.getActiveWatchInfo === 'function' ? Pebble.getActiveWatchInfo() : null;

      return withRoundPanels(config, pictures, watch ? watch.platform : undefined);
    },
  });
}
