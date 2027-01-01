/**
 * A panel's colours as one row: a small square for each channel, then what they follow while none is picked.
 * A tap opens the colour picker, which has a tab for each channel.
 */

import { colourName } from '../../../../../../paf/plugins/settings/app/colour/swatch-strip/swatch-strip.component.tsx';
import type { StripSwatch } from '../../../../../../paf/plugins/settings/app/colour/swatch-strip/swatch-strip.component.tsx';
import './colours-row.component.scss';

interface Props {
  /** The panel the colours belong to, read out with the row. */
  owner: string;
  swatches: StripSwatch<string>[];
  /** What an unset channel follows, such as Theme, unless its swatch names its own. */
  unset: string;
  onOpen: () => void;
}

/**
 * The row. Each square shows what its channel paints now, with a dashed edge while it is left unset. The
 * words say Theme while every channel is unset and Custom once one is picked, and a screen reader hears each
 * channel's colour by name.
 *
 * @param props Whose colours they are, the channels, what an unset one follows, and what a tap does.
 * @return The row.
 */
export function ColoursRow({ owner, swatches, unset, onOpen }: Props) {
  const picked = swatches.some((swatch) => swatch.css !== null);
  const spoken = swatches.map((swatch) => swatch.label + ' ' + (swatch.css ? colourName(swatch.css) : (swatch.unset || unset) + ', ' + colourName(swatch.shown)));

  return (
    <button type="button" class="colours-row" aria-label={owner + ' colours: ' + spoken.join('; ')} onClick={onOpen}>
      <span class="colours-row-squares" aria-hidden="true">
        {swatches.map((swatch) => (
          <span key={swatch.key} class={'colours-row-square' + (swatch.css ? '' : ' is-unset')} style={{ backgroundColor: swatch.css || swatch.shown }} />
        ))}
      </span>
      <span class="colours-row-name" aria-hidden="true">
        Colours
      </span>
      <span class={'colours-row-state' + (picked ? ' is-picked' : '')} aria-hidden="true">
        {picked ? 'Custom' : unset}
      </span>
    </button>
  );
}
