/**
 * The Shuffle card after the palettes: two screens of the open scene, as a palette card has, each split down the
 * middle between two palettes by day, so the four read as a patchwork. Shuffle sits under it, lit while the setup
 * shuffles. A tap on the lit card does nothing, so it adds no undo step.
 */

import { usePicture } from '../../../../paf/plugins/settings/app/pictures/source';
import './shuffle-card.component.scss';

interface Props {
  /** The patchwork's pictures by the names the page asks for them, null for one there is none of. */
  pictures: (string | null)[];
  /** Whether the pictures are a round watch's, drawn as a circle. */
  round: boolean;
  picked: boolean;
  onPick: () => void;
}

/** One patch, holding its shape while the picture is on its way so the grid never jumps. */
function Patch({ picture }: { picture: string | null }) {
  const address = usePicture(picture || undefined);

  return <span class="shuffle-card-patch">{address && <img class="shuffle-card-img" src={address} alt="" />}</span>;
}

/**
 * The card.
 *
 * @param props The patchwork's pictures and their shape, whether it is picked, and what picking it does.
 * @return The card.
 */
export function ShuffleCard({ pictures, round, picked, onPick }: Props) {
  return (
    <button type="button" class="shuffle-card" data-part="picture-card" aria-pressed={picked} onClick={() => !picked && onPick()}>
      <span class="shuffle-card-pair">
        {[0, 2].map((first) => (
          <span key={first} class={'shuffle-card-shot' + (round ? ' is-round' : '')}>
            <Patch picture={pictures[first] ?? null} />
            <Patch picture={pictures[first + 1] ?? null} />
          </span>
        ))}
      </span>
      <span class="shuffle-card-name" data-part="picture-card-name">
        Shuffle
      </span>
    </button>
  );
}
