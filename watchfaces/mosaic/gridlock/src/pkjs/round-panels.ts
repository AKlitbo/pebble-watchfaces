/**
 * Gives the layout builder the round watch's panel pictures, as a feature of this face.
 *
 * The pictures are about 360 KB, so they only go on the page when it opens for a Pebble Round 2. Any other
 * watch gets the page without them, and the builder draws its square grid.
 */
import type { Feature } from '../../../paf/ts/pkjs/feature';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import roundPictures from './clay/round-panels.g';

/**
 * Puts the pictures on the layout builder's row, wherever in the page it sits.
 *
 * @param config The settings page. Changed in place.
 * @param platform The watch the page opens for, such as gabbro.
 * @return The same page.
 */
export function withRoundPanels(config: ClayConfigItem[], platform: string | undefined): ClayConfigItem[] {
  if (platform !== 'gabbro') {
    return config;
  }

  config.forEach((item) => {
    if (item.type === 'layoutBuilder') {
      Object.assign(item, { roundPanels: roundPictures });
    }

    if (Array.isArray(item.items)) {
      withRoundPanels(item.items as ClayConfigItem[], platform);
    }
  });

  return config;
}

const roundPanels: Feature = () => ({
  page: (config) => {
    const watch = typeof Pebble.getActiveWatchInfo === 'function' ? Pebble.getActiveWatchInfo() : null;

    return withRoundPanels(config, watch ? watch.platform : undefined);
  },
});

export default roundPanels;
