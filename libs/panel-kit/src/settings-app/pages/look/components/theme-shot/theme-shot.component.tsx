/**
 * A small picture of the open layout in one theme, for a theme chip on the Look page. It draws the same panel
 * pictures as the watch on Build, at a scale that fits a chip, and nothing on it can be pressed. An empty layout
 * draws the face's Default starter instead.
 */

import { useMemo } from 'preact/hooks';
import { scaled } from '../../../../models/watch-shape';
import { THEME_MONO_INVERSE } from '../../../../models/panel-colours';
import { useStore } from '../../../../services/store/store.context';
import type { Placed } from '../../../../services/store/doc';
import type { FaceSetup } from '../../../../models/face.models';
import { usePicture } from '../../../../../../paf/plugins/settings/app/pictures/source';
import { PanelPicture } from '../../../../components/panel-picture/panel-picture.component.tsx';
import { headerBar, placedPicture } from '../../../../components/panel-picture/panel-picture.ts';
import { barePicture } from '../../../build/components/watch-preview/watch-preview.ts';
import './theme-shot.component.scss';

/** How wide the picture is in page pixels, which fits three chips across a phone. */
const SHOT_WIDTH = 64;

/** The face's Default starter as placed panels, for the chips of an empty layout. */
function starterBlocks(face: FaceSetup): Placed[] {
  const preset = face.presets.default;

  return preset === undefined ? [] : face.parse(preset).map((block, index) => ({ ...block, id: 'starter-' + index }));
}

/**
 * The open layout drawn in a theme.
 *
 * @param props The theme to draw it in.
 * @return The picture.
 */
export function ThemeShot({ theme }: { theme: number }) {
  const store = useStore();
  const { face, doc, state, shape } = store;
  const open = state.open;
  const bare = usePicture(barePicture(face, shape));
  const scale = SHOT_WIDTH / shape.width;
  // the pictures read the theme off the layout, so the open layout takes this chip's theme for them
  const themed = { ...store, doc: { ...doc, layouts: doc.layouts.map((layout, index) => (index === open ? { ...layout, theme } : layout)) } };
  const own = doc.layouts[open].blocks;
  // an empty layout would leave every chip the same blank screen, so the chips draw the Default starter to
  // still show each theme's colours
  const blocks = useMemo(() => (own.length > 0 ? own : starterBlocks(face)), [own, face]);
  const bar = headerBar(face, blocks);

  return (
    <span
      class={'theme-shot' + (theme === THEME_MONO_INVERSE ? ' is-light' : '') + (shape.round ? ' is-round' : '')}
      style={{ width: shape.width * scale, height: shape.height * scale, backgroundImage: bare ? `url(${bare})` : undefined, '--watch-scale': scale }}
      aria-hidden="true"
    >
      {blocks.map((block) => {
        const box = scaled(shape.rect(block.row, block.col, block.w, block.h), scale);

        return (
          <span key={block.id} class="theme-shot-panel" style={box}>
            <PanelPicture picture={placedPicture(themed, block, open, bar)} width={box.width} height={box.height} />
          </span>
        );
      })}
      {shape.round && bare && <span class="theme-shot-rim" style={{ backgroundImage: `url(${bare})` }} />}
    </span>
  );
}
