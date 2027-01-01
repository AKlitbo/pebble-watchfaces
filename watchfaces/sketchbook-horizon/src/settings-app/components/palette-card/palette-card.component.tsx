/**
 * A palette's card: the open scene in the palette by day and by night side by side, with the palette's name
 * under them, lit while picked. A tap on the picked one does nothing, so it adds no undo step.
 */

import { usePicture } from '../../../../paf/plugins/settings/app/pictures/source';
import './palette-card.component.scss';

interface Props {
  name: string;
  /** The day picture by the name the page asks for it, or null while there is none to show. */
  day: string | null;
  /** The night picture, the same way. */
  night: string | null;
  /** Whether the pictures are a round watch's, drawn as circles. */
  round: boolean;
  picked: boolean;
  onPick: () => void;
}

/** One of the pair, holding its shape while the picture is on its way so the grid never jumps. */
function Shot({ picture, round }: { picture: string | null; round: boolean }) {
  const address = usePicture(picture || undefined);

  return <span class={'palette-card-shot' + (round ? ' is-round' : '')}>{address && <img class="palette-card-img" src={address} alt="" />}</span>;
}

/**
 * The card.
 *
 * @param props The name, the two pictures and their shape, whether it is picked, and what picking it does.
 * @return The card.
 */
export function PaletteCard({ name, day, night, round, picked, onPick }: Props) {
  return (
    <button type="button" class="palette-card" data-part="picture-card" aria-pressed={picked} onClick={() => !picked && onPick()}>
      <span class="palette-card-pair">
        <Shot picture={day} round={round} />
        <Shot picture={night} round={round} />
      </span>
      <span class="palette-card-name" data-part="picture-card-name">
        {name}
      </span>
    </button>
  );
}
