/**
 * A panel's four colour swatches in a row, each opening the colour picker on its channel, as the plugin editor
 * draws them.
 */

import { entryByCss } from '../../model/colours';
import './swatch-strip.scss';

/** One channel's swatch. */
export interface StripSwatch<K extends string> {
  key: K;
  label: string;
  /** The colour picked for the channel, or null for one left unset. */
  css: string | null;
  /** What the channel paints now, which an unset one shows under its hatch. */
  shown: string;
  /** What this channel follows while unset, when it is not what the strip's others follow. */
  unset?: string;
}

interface Props<K extends string> {
  /** The panel the swatches belong to, read out with each. */
  owner: string;
  /** What a screen reader calls the row, such as whose colours they are. */
  label: string;
  swatches: StripSwatch<K>[];
  /** What an unset channel follows, such as Theme or Defaults, unless its swatch names its own. */
  unset: string;
  onPick: (key: K) => void;
}

/**
 * What a screen reader says for a colour.
 *
 * @param css The colour's css hex.
 * @return Its Pebble name, such as Malachite, or the hex for one outside the 64.
 */
export function colourName(css: string): string {
  return entryByCss(css)?.name || css;
}

/**
 * The row of swatches. An unset channel shows the colour it paints now, hatched, and names what it follows.
 *
 * @param props Whose swatches they are, the row's name, the swatches, what an unset one follows, and what a tap does.
 * @return The row.
 */
export function SwatchStrip<K extends string>({ owner, label, swatches, unset, onPick }: Props<K>) {
  return (
    <span class="swatch-strip" role="group" aria-label={label}>
      {swatches.map((swatch) => {
        const follows = swatch.unset || unset;

        return (
          <button key={swatch.key} type="button" class="swatch-strip-swatch" aria-label={owner + ' ' + swatch.label + ', ' + (swatch.css ? colourName(swatch.css) : follows + ', ' + colourName(swatch.shown))} onClick={() => onPick(swatch.key)}>
            <span class={'swatch-strip-colour' + (swatch.css ? '' : ' is-unset')} style={{ backgroundColor: swatch.css || swatch.shown }}>
              {!swatch.css && <span class="swatch-strip-unset">{follows}</span>}
            </span>
            <span class="swatch-strip-label">{swatch.label}</span>
          </button>
        );
      })}
    </span>
  );
}
