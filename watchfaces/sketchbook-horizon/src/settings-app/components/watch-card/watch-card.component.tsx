/**
 * The open setup in the wide layout's watch column: its scene in its day palette, the way the watch shows it, with
 * the setup's scene and palette named under it. A phone never shows it, since both tabs cover home.
 */

import { Section } from '../../../../paf/plugins/settings/app/components/section/section.component.tsx';
import { useFace, useShell } from '../../../../paf/plugins/settings/app/context.tsx';
import { usePicture } from '../../../../paf/plugins/settings/app/pictures/source';
import type { HorizonState } from '../../face';
import type { HorizonChange, HorizonFace } from '../../models/doc.models';
import { lookName } from '../../models/horizon-look';
import { scenePicture } from '../../models/pictures';
import './watch-card.component.scss';

/**
 * The card.
 *
 * @return The open setup's scene as a picture, with its scene and palette named, or the card alone for an empty
 * setup.
 */
export function WatchCard() {
  const { platform, state } = useShell<HorizonFace, HorizonChange, HorizonState, never>();
  const { face } = useFace<HorizonFace, HorizonChange>();
  const setup = face.setups[state.open];
  const look = setup ? setup.look : null;
  const address = usePicture((look && scenePicture(look.scene, look.palette, false, platform)) || undefined);

  return (
    <Section id="watch" title="Your Watch">
      <span class={'watch-card-shot' + (platform === 'gabbro' ? ' is-round' : '')}>{address && <img class="watch-card-img" src={address} alt="" />}</span>
      {look && <p class="watch-card-names">{lookName(look)}</p>}
    </Section>
  );
}
